import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import PDFDocument from 'pdfkit';
import { MongoMemoryServer } from 'mongodb-memory-server';

import app from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { MedicalReport } from '../src/models/MedicalReport.js';
import { Chat } from '../src/models/Chat.js';
import { User } from '../src/models/User.js';
import { Hospital } from '../src/models/Hospital.js';
import { seedDemoAccounts } from '../src/scripts/seedDemoAccounts.js';
import { parseLabReportText } from '../src/services/analysis/labParser.js';
import { validateAndClassifyTests } from '../src/services/analysis/referenceValidator.js';

function createSampleLabPdfBuffer(lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(12);
    for (const line of lines) {
      doc.text(line);
    }
    doc.end();
  });
}

describe('eSaral Unit & Integration Tests', () => {
  let mongoServer;
  let userToken;
  let otherUserToken;
  let reportId1;
  let reportId2;

  before(async () => {
    process.env.NODE_ENV = 'test';
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('parses lab report text and normalizes test names without guessing', () => {
    const sampleText = [
      'Patient Name: Test User',
      'Hemoglobin   11.2   g/dL   13.0 - 17.0',
      'Vitamin D (25-OH): 18 ng/mL (30 - 100)',
      'Fasting Glucose   92   mg/dL   70 - 99',
      'Total Cholesterol   210   mg/dL   < 200',
    ].join('\n');

    const parsed = parseLabReportText(sampleText);
    assert.equal(parsed.length, 4);
    assert.equal(parsed[0].normalizedName, 'hemoglobin');
    assert.equal(parsed[0].measuredValue, 11.2);
    assert.equal(parsed[0].referenceRange.low, 13);
    assert.equal(parsed[0].referenceRange.high, 17);
    assert.equal(parsed[3].referenceRange.high, 200);
  });

  it('classifies normal, borderline, abnormal, and critical thresholds deterministically', () => {
    const { testResults, summaryStats, deterministicUrgency } = validateAndClassifyTests(
      [
        {
          testName: 'Hemoglobin',
          measuredValue: 6.5,
          unit: 'g/dL',
          referenceRange: { low: 13.0, high: 17.0, source: 'lab_report' },
        },
        {
          testName: 'Fasting Glucose',
          measuredValue: 95,
          unit: 'mg/dL',
          referenceRange: { low: 70, high: 99, source: 'lab_report' },
        },
        {
          testName: 'TSH',
          measuredValue: 4.5,
          unit: 'uIU/mL',
          referenceRange: { low: 0.4, high: 4.2, source: 'lab_report' },
        },
      ],
      { age: 30, sex: 'male' }
    );

    assert.equal(testResults[0].status, 'critical_low');
    assert.equal(testResults[1].status, 'normal');
    assert.equal(testResults[2].status, 'borderline_high');
    assert.equal(summaryStats.normalCount, 1);
    assert.equal(summaryStats.borderlineCount, 1);
    assert.equal(summaryStats.abnormalCount, 1);
    assert.equal(deterministicUrgency, 'urgent');
  });

  it('registers, logs in, and updates user profile', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
      age: 32,
      sex: 'male',
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    userToken = regRes.body.token;

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'Password123',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);

    const profRes = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ age: 33, preferredLanguage: 'hi' });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.user.age, 33);
    assert.equal(profRes.body.user.preferredLanguage, 'hi');

    const otherRes = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      email: 'other@example.com',
      password: 'Password123',
    });
    otherUserToken = otherRes.body.token;
  });

  it('allows guest access without token and rejects unsupported upload file types', async () => {
    const guestRes = await request(app).get('/api/reports');
    assert.equal(guestRes.status, 200);

    const badFile = await request(app)
      .post('/api/reports/upload')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('report', Buffer.from('not a medical report'), 'notes.txt');
    assert.equal(badFile.status, 400);
  });

  it('uploads two PDF reports, compares them, chats, downloads PDF, and enforces ownership', async () => {
    const pdf1 = await createSampleLabPdfBuffer([
      'eSaral Sample Lab Report 1',
      'Hemoglobin   11.5   g/dL   13.0 - 17.0',
      'Fasting Glucose   95   mg/dL   70 - 99',
    ]);

    const up1 = await request(app)
      .post('/api/reports/upload')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('report', pdf1, 'lab-jan.pdf');
    assert.equal(up1.status, 201);
    assert.equal(up1.body.report.processingStatus, 'completed');
    assert.equal(up1.body.report.testResults.length, 2);
    reportId1 = up1.body.report._id;

    const pdf2 = await createSampleLabPdfBuffer([
      'eSaral Sample Lab Report 2',
      'Hemoglobin   13.4   g/dL   13.0 - 17.0',
      'Fasting Glucose   90   mg/dL   70 - 99',
    ]);

    const up2 = await request(app)
      .post('/api/reports/upload')
      .set('Authorization', `Bearer ${userToken}`)
      .attach('report', pdf2, 'lab-mar.pdf');
    assert.equal(up2.status, 201);
    reportId2 = up2.body.report._id;

    // Dashboard
    const dash = await request(app)
      .get('/api/reports/dashboard')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(dash.status, 200);
    assert.equal(dash.body.stats.totalReports, 2);

    // Compare
    const cmp = await request(app)
      .get(`/api/reports/compare?reportIds=${reportId1},${reportId2}`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(cmp.status, 200);
    const hbTrend = cmp.body.comparisons.find((c) => c.normalizedName === 'hemoglobin');
    assert.ok(hbTrend);
    assert.equal(hbTrend.delta, 1.9);

    // Chat
    const chatRes = await request(app)
      .post(`/api/chat/${reportId1}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'What does my hemoglobin level mean?', language: 'en' });
    assert.equal(chatRes.status, 200);
    assert.ok(chatRes.body.reply.length > 10);

    // PDF download
    const pdfRes = await request(app)
      .get(`/api/reports/${reportId1}/pdf`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);

    // Ownership isolation
    const hijack = await request(app)
      .get(`/api/reports/${reportId1}`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(hijack.status, 404);

    // Delete
    const del = await request(app)
      .delete(`/api/reports/${reportId1}`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(del.status, 200);
  });

  it('isolates guest sessions and rejects spoofed file signatures', async () => {
    const guest1Profile = await request(app).get('/api/auth/profile');
    assert.equal(guest1Profile.status, 200);
    const guest1Token = guest1Profile.headers['x-guest-token'] || guest1Profile.body.guestToken;
    assert.ok(guest1Token);

    const guest2Profile = await request(app).get('/api/auth/profile');
    const guest2Token = guest2Profile.headers['x-guest-token'] || guest2Profile.body.guestToken;
    assert.ok(guest2Token);
    assert.notEqual(guest1Token, guest2Token);

    const pdfGuest1 = await createSampleLabPdfBuffer([
      'Guest 1 Report',
      'Hemoglobin   12.0   g/dL   13.0 - 17.0',
    ]);
    const g1Upload = await request(app)
      .post('/api/reports/upload')
      .set('X-Guest-Token', guest1Token)
      .attach('report', pdfGuest1, 'guest1.pdf');
    assert.equal(g1Upload.status, 201);
    const g1ReportId = g1Upload.body.report._id;

    // Guest 2 must not see Guest 1's report
    const g2List = await request(app).get('/api/reports').set('X-Guest-Token', guest2Token);
    assert.equal(g2List.status, 200);
    assert.equal(g2List.body.reports.length, 0);

    const g2Hijack = await request(app)
      .get(`/api/reports/${g1ReportId}/pdf`)
      .set('X-Guest-Token', guest2Token);
    assert.equal(g2Hijack.status, 404);

    // Spoofed PDF magic bytes must be rejected
    const spoofed = await request(app)
      .post('/api/reports/upload')
      .set('X-Guest-Token', guest1Token)
      .attach('report', Buffer.from('NOT_A_PDF_FILE'), 'fake.pdf');
    assert.equal(spoofed.status, 400);
  });

  it('encrypts sensitive fields at rest, blocks unauthorized downloads/chats, and supports privacy deletion & logout', async () => {
    // Unauthorized PDF download & chat by otherUserToken
    const pdfHijack = await request(app)
      .get(`/api/reports/${reportId2}/pdf`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(pdfHijack.status, 404);

    const chatHijack = await request(app)
      .post(`/api/chat/${reportId2}`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .send({ message: 'Show me this report', language: 'en' });
    assert.equal(chatHijack.status, 404);

    // Bilingual Hindi chat regression check
    const hiChat = await request(app)
      .post(`/api/chat/${reportId2}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ message: 'मेरी रिपोर्ट कैसी है?', language: 'hi' });
    assert.equal(hiChat.status, 200);
    assert.ok(hiChat.body.reply.length > 5);

    // Verify AES-256-GCM encryption in raw MongoDB documents
    const rawReport = await MedicalReport.collection.findOne({ _id: new (await import('mongoose')).default.Types.ObjectId(reportId2) });
    assert.ok(String(rawReport.extractedText).startsWith('enc:v1:'));
    const rawChat = await Chat.collection.findOne({ reportId: rawReport._id });
    assert.ok(String(rawChat.messages[0].content).startsWith('enc:v1:'));

    // Privacy data endpoint
    const pData = await request(app)
      .get('/api/auth/privacy-data')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(pData.status, 200);
    assert.equal(pData.body.summary.totalReports, 1);

    // Delete report analysis
    const delAnalysis = await request(app)
      .delete(`/api/reports/${reportId2}/analysis`)
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(delAnalysis.status, 200);
    assert.equal(delAnalysis.body.report.analysis.overallSummary, '');

    // Clear all chats
    const clearChats = await request(app)
      .delete('/api/chat/all')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(clearChats.status, 200);

    // Logout invalidates JWT
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(logoutRes.status, 200);

    const afterLogout = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(afterLogout.status, 401);

    // Complete account deletion for otherUserToken
    const delAcct = await request(app)
      .delete('/api/auth/account')
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(delAcct.status, 200);

    const afterDelAcct = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${otherUserToken}`);
    assert.equal(afterDelAcct.status, 401);
  });

  it('seeds demo accounts idempotently, enforces three-role RBAC, hospital approval lifecycle, consent revocation, and guest isolation', async () => {
    process.env.SEED_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123456';
    await seedDemoAccounts({ quiet: true });
    await seedDemoAccounts({ quiet: true }); // idempotency check
    const adminCount = await User.countDocuments({ email: 'admin@esaral.demo' });
    assert.equal(adminCount, 1);

    // Login all 3 seeded accounts
    const pLogin = await request(app).post('/api/auth/login').send({
      email: 'patient@esaral.demo',
      password: 'Patient@123',
    });
    assert.equal(pLogin.status, 200);
    const pToken = pLogin.body.token;

    const aLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@esaral.demo',
      password: process.env.SEED_ADMIN_PASSWORD,
    });
    assert.equal(aLogin.status, 200);
    const aToken = aLogin.body.token;

    // Patient cannot access admin or hospital APIs
    const pHitAdmin = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${pToken}`);
    assert.equal(pHitAdmin.status, 403);

    const pHitHosp = await request(app)
      .get('/api/hospital/overview')
      .set('Authorization', `Bearer ${pToken}`);
    assert.equal(pHitHosp.status, 403);

    // Register a new hospital (starts PENDING)
    const hReg = await request(app).post('/api/auth/hospital/register').send({
      hospitalName: 'CarePlus Clinic',
      email: 'careplus@hospital.test',
      password: 'Password123',
      address: '12 Main St, Jaipur',
      contactNumber: '+91-141-555-9999',
      registrationNumber: 'REG-CARE-01',
    });
    assert.equal(hReg.status, 201);
    assert.equal(hReg.body.hospital.verificationStatus, 'PENDING');
    const hToken = hReg.body.token;
    const hId = hReg.body.hospital._id;

    // Pending hospital blocked from protected hospital APIs
    const pendingAccess = await request(app)
      .get('/api/hospital/overview')
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(pendingAccess.status, 403);

    // Hospital cannot access patient-only /api/reports or admin APIs
    const hospHitPatient = await request(app)
      .get('/api/reports')
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(hospHitPatient.status, 403);

    const hospHitAdmin = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(hospHitAdmin.status, 403);

    // Super Admin approves CarePlus Clinic
    const approveRes = await request(app)
      .post(`/api/admin/hospitals/${hId}/approve`)
      .set('Authorization', `Bearer ${aToken}`)
      .send({ reason: 'Verified' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.hospital.verificationStatus, 'APPROVED');

    // Approved hospital can register a patient with consent and upload a report
    const patCreate = await request(app)
      .post('/api/hospital/patients')
      .set('Authorization', `Bearer ${hToken}`)
      .send({
        name: 'Meera Singh',
        age: 28,
        sex: 'female',
        consentGranted: true,
      });
    assert.equal(patCreate.status, 201);
    const patId = patCreate.body.patient._id;

    const hPdf = await createSampleLabPdfBuffer([
      'Hospital Lab Report',
      'Hemoglobin   11.0   g/dL   12.0 - 16.0',
    ]);
    const hUpload = await request(app)
      .post(`/api/hospital/patients/${patId}/reports/upload`)
      .set('Authorization', `Bearer ${hToken}`)
      .attach('report', hPdf, 'meera.pdf');
    assert.equal(hUpload.status, 201);
    const hReportId = hUpload.body.report._id;

    // Approved hospital can list its authorized reports with patient names
    const hReportsList = await request(app)
      .get('/api/hospital/reports')
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(hReportsList.status, 200);
    assert.equal(hReportsList.body.reports.length, 1);
    assert.equal(hReportsList.body.reports[0].patientName, 'Meera Singh');

    // Admin can view report metadata without private medical contents
    const aReportsMeta = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${aToken}`);
    assert.equal(aReportsMeta.status, 200);
    assert.ok(aReportsMeta.body.summary.totalReports >= 1);
    assert.equal(aReportsMeta.body.reports[0].extractedText, undefined);
    assert.equal(aReportsMeta.body.reports[0].testResults, undefined);

    // Cross-hospital isolation: demo hospital cannot access CarePlus patient
    const demoHLogin = await request(app).post('/api/auth/hospital/login').send({
      email: 'hospital@esaral.demo',
      password: 'Hospital@123',
    });
    assert.equal(demoHLogin.status, 200);
    const demoHToken = demoHLogin.body.token;

    const crossHosp = await request(app)
      .get(`/api/hospital/patients/${patId}`)
      .set('Authorization', `Bearer ${demoHToken}`);
    assert.equal(crossHosp.status, 404);

    // Consent revocation blocks hospital access to report & PDF
    const revokeRes = await request(app)
      .post(`/api/hospital/patients/${patId}/consent/revoke`)
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(revokeRes.status, 200);

    const blockedAfterRevoke = await request(app)
      .get(`/api/hospital/reports/${hReportId}`)
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(blockedAfterRevoke.status, 403);

    // Guest Admin operates only on simulated data (cannot see real CarePlus Clinic)
    const gAdmin = await request(app).post('/api/auth/guest').send({ role: 'SUPER_ADMIN' });
    assert.equal(gAdmin.status, 201);
    const gAdminHosp = await request(app)
      .get('/api/admin/hospitals')
      .set('X-Guest-Token', gAdmin.body.guestToken);
    assert.equal(gAdminHosp.status, 200);
    assert.ok(gAdminHosp.body.isDemoGuest);
    assert.equal(
      gAdminHosp.body.hospitals.some((x) => x.officialEmail === 'careplus@hospital.test'),
      false
    );

    // Super Admin suspends CarePlus Clinic -> blocked again
    const suspendRes = await request(app)
      .post(`/api/admin/hospitals/${hId}/suspend`)
      .set('Authorization', `Bearer ${aToken}`)
      .send({ reason: 'Audit check' });
    assert.equal(suspendRes.status, 200);

    const afterSuspend = await request(app)
      .get('/api/hospital/overview')
      .set('Authorization', `Bearer ${hToken}`);
    assert.equal(afterSuspend.status, 403);
  });
});
