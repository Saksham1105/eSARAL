import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Hospital } from '../models/Hospital.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { ConsentRecord } from '../models/ConsentRecord.js';

export async function seedDemoAccounts({ quiet = false } = {}) {
  if (env.nodeEnv === 'production') {
    if (!quiet) console.log('Skipping demo account seeding in production environment.');
    return;
  }

  // 1. Seed Demo Patient Account (USER)
  let patientUser = await User.findOne({ email: 'patient@esaral.demo' });
  if (!patientUser) {
    patientUser = await User.create({
      name: 'Demo Patient',
      email: 'patient@esaral.demo',
      password: 'Patient@123',
      age: 32,
      sex: 'male',
      preferredLanguage: 'en',
      role: 'USER',
      accountStatus: 'ACTIVE',
      privacyConsentAccepted: true,
      privacyConsentAt: new Date(),
    });
    if (!quiet) console.log('Seeded demo patient: patient@esaral.demo');
  }

  // 2. Seed Demo Hospital Account (HOSPITAL, APPROVED in dev/demo)
  let hospitalUser = await User.findOne({ email: 'hospital@esaral.demo' });
  if (!hospitalUser) {
    hospitalUser = await User.create({
      name: 'eSaral Demo General Hospital',
      email: 'hospital@esaral.demo',
      password: 'Hospital@123',
      role: 'HOSPITAL',
      accountStatus: 'ACTIVE',
      privacyConsentAccepted: true,
      privacyConsentAt: new Date(),
    });
  }

  let demoHospital = await Hospital.findOne({ userId: hospitalUser._id });
  if (!demoHospital) {
    demoHospital = await Hospital.create({
      userId: hospitalUser._id,
      hospitalName: 'eSaral Demo General Hospital',
      officialEmail: 'hospital@esaral.demo',
      address: '100 Healthcare Avenue, Jaipur, Rajasthan',
      contactNumber: '+91-141-555-0199',
      registrationNumber: 'DEMO-MED-2026-001',
      verificationDocuments: [
        {
          fileName: 'demo-hospital-registration.pdf',
          fileType: 'pdf',
          fileSize: 1024,
          documentNote: 'Demo environment verification placeholder',
        },
      ],
      verificationStatus: 'APPROVED',
      reviewedAt: new Date(),
      approvalHistory: [
        {
          status: 'APPROVED',
          reason: 'Auto-approved for development/demo testing',
          reviewedAt: new Date(),
        },
      ],
    });
    hospitalUser.hospitalId = demoHospital._id;
    await hospitalUser.save();
    if (!quiet) console.log('Seeded demo hospital: hospital@esaral.demo');
  }

  // Ensure demo hospital has sample authorized patient profiles (idempotent)
  const existingPatient = await PatientProfile.findOne({
    hospitalId: demoHospital._id,
    patientCode: 'PAT-DEMO-001',
  });
  if (!existingPatient) {
    const p1 = await PatientProfile.create({
      hospitalId: demoHospital._id,
      patientCode: 'PAT-DEMO-001',
      name: 'Rohan Verma (Demo)',
      email: 'rohan.demo@example.com',
      phone: '+91-98765-00001',
      age: 34,
      sex: 'male',
      notes: 'Demo patient profile for hospital workflow testing.',
    });
    await ConsentRecord.create({
      hospitalId: demoHospital._id,
      patientProfileId: p1._id,
      status: 'GRANTED',
      purpose: 'Demo laboratory report upload and clinical review.',
      recordedBy: hospitalUser._id,
    });
  }

  // 3. Seed Super Admin Account (SUPER_ADMIN) — password read strictly from env
  if (env.seedAdminPassword) {
    let adminUser = await User.findOne({ email: 'admin@esaral.demo' });
    if (!adminUser) {
      adminUser = await User.create({
        name: 'eSaral Platform Owner',
        email: 'admin@esaral.demo',
        password: env.seedAdminPassword,
        role: 'SUPER_ADMIN',
        accountStatus: 'ACTIVE',
        privacyConsentAccepted: true,
        privacyConsentAt: new Date(),
      });
      if (!quiet) console.log('Seeded Super Admin: admin@esaral.demo');
    }
  } else if (!quiet) {
    console.warn('SEED_ADMIN_PASSWORD not set; skipping Super Admin creation.');
  }
}

// Allow direct CLI execution: npm run seed
const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  connectDB()
    .then(() => seedDemoAccounts({ quiet: false }))
    .then(() => disconnectDB())
    .then(() => {
      console.log('Seed completed.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}
