import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Hospital } from '../models/Hospital.js';
import { MedicalReport } from '../models/MedicalReport.js';
import { AuditLog } from '../models/AuditLog.js';
import { adminHospitalActionSchema } from '../validators/schemas.js';
import { recordAudit } from '../utils/audit.js';

// Per-guest isolated in-memory simulation store for Guest Admin
const guestAdminStore = new Map();

function getGuestAdminState(guestId) {
  const key = String(guestId);
  if (!guestAdminStore.has(key)) {
    guestAdminStore.set(key, {
      hospitals: [
        {
          _id: 'demo-hosp-1',
          hospitalName: 'Sunrise Multi-Speciality Clinic (Demo)',
          officialEmail: 'sunrise@demo-hospital.local',
          address: '42 Medical Park Road, Jaipur',
          contactNumber: '+91-141-555-0101',
          registrationNumber: 'RJ-MED-90412',
          verificationStatus: 'PENDING',
          rejectionReason: '',
          suspensionReason: '',
          verificationDocuments: [{ fileName: 'clinic-license-demo.pdf', fileType: 'pdf', documentNote: 'Sample registration certificate' }],
          approvalHistory: [{ status: 'PENDING', reason: 'Submitted for demo review', reviewedAt: new Date().toISOString() }],
          createdAt: new Date().toISOString(),
        },
        {
          _id: 'demo-hosp-2',
          hospitalName: 'Apex Diagnostic & Care Centre (Demo)',
          officialEmail: 'contact@apex-demo.local',
          address: '18 Ring Road, Udaipur',
          contactNumber: '+91-294-555-0188',
          registrationNumber: 'RJ-MED-88210',
          verificationStatus: 'APPROVED',
          rejectionReason: '',
          suspensionReason: '',
          verificationDocuments: [{ fileName: 'nabl-demo-cert.pdf', fileType: 'pdf', documentNote: 'Sample accreditation' }],
          approvalHistory: [{ status: 'APPROVED', reason: 'Verified in demo sandbox', reviewedAt: new Date().toISOString() }],
          createdAt: new Date().toISOString(),
        },
      ],
      users: [
        { _id: 'demo-u1', name: 'Demo Patient A', email: 'patient.a@demo.local', accountStatus: 'ACTIVE', createdAt: new Date().toISOString() },
        { _id: 'demo-u2', name: 'Demo Patient B', email: 'patient.b@demo.local', accountStatus: 'ACTIVE', createdAt: new Date().toISOString() },
      ],
      auditLogs: [
        { _id: 'demo-log-1', actorRole: 'SUPER_ADMIN', action: 'DEMO_SANDBOX_INIT', summary: 'Isolated Guest Admin sandbox initialized (no real records accessible)', createdAt: new Date().toISOString(), isGuest: true },
      ],
      totalReportsProcessed: 14,
    });
  }
  return guestAdminStore.get(key);
}

export async function getAdminOverview(req, res, next) {
  try {
    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const pending = state.hospitals.filter((h) => h.verificationStatus === 'PENDING').length;
      const approved = state.hospitals.filter((h) => h.verificationStatus === 'APPROVED').length;
      const rejected = state.hospitals.filter((h) => h.verificationStatus === 'REJECTED').length;
      const suspended = state.hospitals.filter((h) => h.verificationStatus === 'SUSPENDED').length;
      return res.json({
        isDemoGuest: true,
        stats: {
          totalUsers: state.users.length,
          totalHospitals: state.hospitals.length,
          pendingHospitals: pending,
          approvedHospitals: approved,
          rejectedHospitals: rejected,
          suspendedHospitals: suspended,
          totalReportsProcessed: state.totalReportsProcessed,
        },
        recentActivity: state.auditLogs.slice(0, 15),
      });
    }

    const [
      totalUsers,
      totalHospitals,
      pendingHospitals,
      approvedHospitals,
      rejectedHospitals,
      suspendedHospitals,
      totalReportsProcessed,
      recentActivity,
    ] = await Promise.all([
      User.countDocuments({ role: 'USER', isGuest: false }),
      Hospital.countDocuments(),
      Hospital.countDocuments({ verificationStatus: 'PENDING' }),
      Hospital.countDocuments({ verificationStatus: 'APPROVED' }),
      Hospital.countDocuments({ verificationStatus: 'REJECTED' }),
      Hospital.countDocuments({ verificationStatus: 'SUSPENDED' }),
      MedicalReport.countDocuments(),
      AuditLog.find({ isGuest: false }).sort({ createdAt: -1 }).limit(15),
    ]);

    res.json({
      isDemoGuest: false,
      stats: {
        totalUsers,
        totalHospitals,
        pendingHospitals,
        approvedHospitals,
        rejectedHospitals,
        suspendedHospitals,
        totalReportsProcessed,
      },
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
}

export async function listHospitals(req, res, next) {
  try {
    const statusFilter = req.query.status ? String(req.query.status).toUpperCase() : '';

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const list = statusFilter
        ? state.hospitals.filter((h) => h.verificationStatus === statusFilter)
        : state.hospitals;
      return res.json({ hospitals: list, isDemoGuest: true });
    }

    const query = statusFilter ? { verificationStatus: statusFilter } : {};
    const hospitals = await Hospital.find(query).sort({ createdAt: -1 });
    res.json({ hospitals, isDemoGuest: false });
  } catch (err) {
    next(err);
  }
}

export async function approveHospital(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = adminHospitalActionSchema.safeParse(req.body || {});
    const reason = parsed.success ? parsed.data.reason || 'Approved by Super Admin' : 'Approved by Super Admin';

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const hosp = state.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Demo hospital not found.' });
      hosp.verificationStatus = 'APPROVED';
      hosp.rejectionReason = '';
      hosp.suspensionReason = '';
      hosp.approvalHistory.unshift({ status: 'APPROVED', reason, reviewedAt: new Date().toISOString() });
      state.auditLogs.unshift({
        _id: `demo-log-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        action: 'DEMO_HOSPITAL_APPROVE',
        summary: `Simulated approval of ${hosp.hospitalName}`,
        createdAt: new Date().toISOString(),
        isGuest: true,
      });
      return res.json({ hospital: hosp, isDemoGuest: true });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid hospital ID.' });
    }
    const hospital = await Hospital.findById(id);
    if (!hospital) return res.status(404).json({ message: 'Hospital not found.' });

    hospital.verificationStatus = 'APPROVED';
    hospital.rejectionReason = '';
    hospital.suspensionReason = '';
    hospital.reviewedBy = req.user._id;
    hospital.reviewedAt = new Date();
    hospital.approvalHistory.unshift({
      status: 'APPROVED',
      reason,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    });
    await hospital.save();

    await recordAudit({
      req,
      action: 'HOSPITAL_APPROVE',
      targetType: 'hospital',
      targetId: hospital._id,
      summary: `Approved hospital: ${hospital.hospitalName}`,
    });

    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function rejectHospital(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = adminHospitalActionSchema.safeParse(req.body || {});
    const reason = parsed.success ? (parsed.data.reason || '').trim() : '';
    if (!reason) {
      return res.status(400).json({ message: 'Please provide a rejection reason.' });
    }

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const hosp = state.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Demo hospital not found.' });
      hosp.verificationStatus = 'REJECTED';
      hosp.rejectionReason = reason;
      hosp.approvalHistory.unshift({ status: 'REJECTED', reason, reviewedAt: new Date().toISOString() });
      state.auditLogs.unshift({
        _id: `demo-log-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        action: 'DEMO_HOSPITAL_REJECT',
        summary: `Simulated rejection of ${hosp.hospitalName}`,
        createdAt: new Date().toISOString(),
        isGuest: true,
      });
      return res.json({ hospital: hosp, isDemoGuest: true });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid hospital ID.' });
    }
    const hospital = await Hospital.findById(id);
    if (!hospital) return res.status(404).json({ message: 'Hospital not found.' });

    hospital.verificationStatus = 'REJECTED';
    hospital.rejectionReason = reason;
    hospital.reviewedBy = req.user._id;
    hospital.reviewedAt = new Date();
    hospital.approvalHistory.unshift({
      status: 'REJECTED',
      reason,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    });
    await hospital.save();

    await recordAudit({
      req,
      action: 'HOSPITAL_REJECT',
      targetType: 'hospital',
      targetId: hospital._id,
      summary: `Rejected hospital: ${hospital.hospitalName}`,
    });

    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function suspendHospital(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = adminHospitalActionSchema.safeParse(req.body || {});
    const reason = parsed.success ? parsed.data.reason || 'Suspended by Super Admin' : 'Suspended by Super Admin';

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const hosp = state.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Demo hospital not found.' });
      hosp.verificationStatus = 'SUSPENDED';
      hosp.suspensionReason = reason;
      hosp.approvalHistory.unshift({ status: 'SUSPENDED', reason, reviewedAt: new Date().toISOString() });
      state.auditLogs.unshift({
        _id: `demo-log-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        action: 'DEMO_HOSPITAL_SUSPEND',
        summary: `Simulated suspension of ${hosp.hospitalName}`,
        createdAt: new Date().toISOString(),
        isGuest: true,
      });
      return res.json({ hospital: hosp, isDemoGuest: true });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid hospital ID.' });
    }
    const hospital = await Hospital.findById(id);
    if (!hospital) return res.status(404).json({ message: 'Hospital not found.' });

    hospital.verificationStatus = 'SUSPENDED';
    hospital.suspensionReason = reason;
    hospital.reviewedBy = req.user._id;
    hospital.reviewedAt = new Date();
    hospital.approvalHistory.unshift({
      status: 'SUSPENDED',
      reason,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    });
    await hospital.save();

    await recordAudit({
      req,
      action: 'HOSPITAL_SUSPEND',
      targetType: 'hospital',
      targetId: hospital._id,
      summary: `Suspended hospital: ${hospital.hospitalName}`,
    });

    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function reactivateHospital(req, res, next) {
  try {
    const { id } = req.params;
    const parsed = adminHospitalActionSchema.safeParse(req.body || {});
    const reason = parsed.success ? parsed.data.reason || 'Reactivated by Super Admin' : 'Reactivated by Super Admin';

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const hosp = state.hospitals.find((h) => h._id === id);
      if (!hosp) return res.status(404).json({ message: 'Demo hospital not found.' });
      hosp.verificationStatus = 'APPROVED';
      hosp.suspensionReason = '';
      hosp.approvalHistory.unshift({ status: 'APPROVED', reason, reviewedAt: new Date().toISOString() });
      state.auditLogs.unshift({
        _id: `demo-log-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        action: 'DEMO_HOSPITAL_REACTIVATE',
        summary: `Simulated reactivation of ${hosp.hospitalName}`,
        createdAt: new Date().toISOString(),
        isGuest: true,
      });
      return res.json({ hospital: hosp, isDemoGuest: true });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid hospital ID.' });
    }
    const hospital = await Hospital.findById(id);
    if (!hospital) return res.status(404).json({ message: 'Hospital not found.' });

    hospital.verificationStatus = 'APPROVED';
    hospital.suspensionReason = '';
    hospital.reviewedBy = req.user._id;
    hospital.reviewedAt = new Date();
    hospital.approvalHistory.unshift({
      status: 'APPROVED',
      reason,
      reviewedBy: req.user._id,
      reviewedAt: new Date(),
    });
    await hospital.save();

    await recordAudit({
      req,
      action: 'HOSPITAL_REACTIVATE',
      targetType: 'hospital',
      targetId: hospital._id,
      summary: `Reactivated hospital: ${hospital.hospitalName}`,
    });

    res.json({ hospital });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const filtered = q
        ? state.users.filter(
            (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
          )
        : state.users;
      return res.json({ users: filtered, isDemoGuest: true });
    }

    const query = { role: 'USER', isGuest: false };
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .select('name email accountStatus createdAt updatedAt privacyConsentAccepted');

    res.json({
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        accountStatus: u.accountStatus || 'ACTIVE',
        privacyConsentAccepted: Boolean(u.privacyConsentAccepted),
        createdAt: u.createdAt,
      })),
      isDemoGuest: false,
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req, res, next) {
  try {
    const { id, action } = req.params;
    const nextStatus = action === 'suspend' ? 'SUSPENDED' : 'ACTIVE';

    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      const u = state.users.find((x) => x._id === id);
      if (!u) return res.status(404).json({ message: 'Demo user not found.' });
      u.accountStatus = nextStatus;
      state.auditLogs.unshift({
        _id: `demo-log-${Date.now()}`,
        actorRole: 'SUPER_ADMIN',
        action: `DEMO_USER_${nextStatus}`,
        summary: `Simulated ${action} for ${u.email}`,
        createdAt: new Date().toISOString(),
        isGuest: true,
      });
      return res.json({ user: u, isDemoGuest: true });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }
    const target = await User.findOne({ _id: id, role: 'USER', isGuest: false });
    if (!target) return res.status(404).json({ message: 'User not found.' });

    target.accountStatus = nextStatus;
    if (nextStatus === 'SUSPENDED') {
      target.tokenVersion = (target.tokenVersion || 0) + 1;
    }
    await target.save();

    await recordAudit({
      req,
      action: nextStatus === 'SUSPENDED' ? 'USER_SUSPEND' : 'USER_REACTIVATE',
      targetType: 'user',
      targetId: target._id,
      summary: `${nextStatus === 'SUSPENDED' ? 'Suspended' : 'Reactivated'} user ${target.email}`,
    });

    res.json({
      user: {
        id: target._id,
        name: target.name,
        email: target.email,
        accountStatus: target.accountStatus,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminAuditLogs(req, res, next) {
  try {
    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      return res.json({ logs: state.auditLogs, isDemoGuest: true });
    }
    const logs = await AuditLog.find({ isGuest: false }).sort({ createdAt: -1 }).limit(100);
    res.json({ logs, isDemoGuest: false });
  } catch (err) {
    next(err);
  }
}

export async function getAdminReportsMetadata(req, res, next) {
  try {
    if (req.user.isGuest) {
      const state = getGuestAdminState(req.user._id);
      return res.json({
        isDemoGuest: true,
        summary: {
          totalReports: state.totalReportsProcessed,
          completedReports: state.totalReportsProcessed,
          hospitalUploaded: 9,
          patientUploaded: 5,
        },
        reports: [
          {
            _id: 'demo-rep-1',
            originalFileName: 'sample_cbc_panel.pdf',
            fileType: 'pdf',
            processingStatus: 'completed',
            uploadedByRole: 'HOSPITAL',
            summaryStats: { totalTests: 10, normalCount: 8, borderlineCount: 1, abnormalCount: 1 },
            uploadedAt: new Date().toISOString(),
          },
          {
            _id: 'demo-rep-2',
            originalFileName: 'sample_lipid_profile.png',
            fileType: 'png',
            processingStatus: 'completed',
            uploadedByRole: 'USER',
            summaryStats: { totalTests: 5, normalCount: 4, borderlineCount: 0, abnormalCount: 1 },
            uploadedAt: new Date().toISOString(),
          },
        ],
      });
    }

    // Metadata only: never expose extractedText, testResults, analysis, or patientContext
    const reports = await MedicalReport.find()
      .sort({ uploadedAt: -1 })
      .limit(100)
      .select('originalFileName fileType fileSize processingStatus uploadedByRole summaryStats uploadedAt');

    const [totalReports, completedReports, hospitalUploaded, patientUploaded] = await Promise.all([
      MedicalReport.countDocuments(),
      MedicalReport.countDocuments({ processingStatus: 'completed' }),
      MedicalReport.countDocuments({ uploadedByRole: 'HOSPITAL' }),
      MedicalReport.countDocuments({ uploadedByRole: 'USER' }),
    ]);

    res.json({
      isDemoGuest: false,
      summary: {
        totalReports,
        completedReports,
        hospitalUploaded,
        patientUploaded,
      },
      reports,
    });
  } catch (err) {
    next(err);
  }
}
