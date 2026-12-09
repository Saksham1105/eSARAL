import path from 'path';
import { User } from '../models/User.js';
import { Hospital } from '../models/Hospital.js';
import { MedicalReport } from '../models/MedicalReport.js';
import { Chat } from '../models/Chat.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { ConsentRecord } from '../models/ConsentRecord.js';
import {
  signToken,
  signGuestToken,
  createIsolatedGuestUser,
} from '../middleware/authMiddleware.js';
import {
  cleanupTempFile,
  validateUploadedFileSignature,
} from '../middleware/uploadMiddleware.js';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  hospitalRegisterSchema,
} from '../validators/schemas.js';
import { recordAudit } from '../utils/audit.js';

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid registration data.',
      });
    }

    const { name, email, password, age, sex, preferredLanguage } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password,
      age: age ?? null,
      sex: sex || 'prefer_not_to_say',
      preferredLanguage: preferredLanguage || 'en',
      role: 'USER',
      accountStatus: 'ACTIVE',
    });

    const token = signToken(user);
    await recordAudit({
      req,
      user,
      action: 'USER_REGISTER',
      targetType: 'user',
      targetId: user._id,
      summary: 'Patient account registered',
    });

    res.status(201).json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid login credentials.',
      });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.role !== 'USER') {
      return res.status(403).json({
        message: 'Please use the Hospital or Admin login portal for this account.',
      });
    }
    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({
        message: 'Your account has been suspended. Please contact platform administration.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function registerHospital(req, res, next) {
  const filePath = req.file?.path;
  try {
    const parsed = hospitalRegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid hospital registration data.',
      });
    }

    const {
      hospitalName,
      email,
      password,
      address,
      contactNumber,
      registrationNumber,
      documentNote,
    } = parsed.data;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const verificationDocuments = [];
    if (req.file) {
      const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
      if (!validateUploadedFileSignature(filePath, ext)) {
        return res.status(400).json({
          message: 'Verification document content does not match its declared PDF, PNG, or JPG format.',
        });
      }
      verificationDocuments.push({
        fileName: req.file.originalname,
        fileType: ext,
        fileSize: req.file.size,
        documentNote: documentNote || 'Submitted during registration',
      });
    } else if (documentNote) {
      verificationDocuments.push({
        fileName: 'registration-reference.txt',
        fileType: 'note',
        fileSize: documentNote.length,
        documentNote,
      });
    }

    const user = await User.create({
      name: hospitalName,
      email,
      password,
      role: 'HOSPITAL',
      accountStatus: 'ACTIVE',
      privacyConsentAccepted: true,
      privacyConsentAt: new Date(),
    });

    const hospital = await Hospital.create({
      userId: user._id,
      hospitalName,
      officialEmail: email,
      address,
      contactNumber,
      registrationNumber,
      verificationDocuments,
      verificationStatus: 'PENDING',
      approvalHistory: [
        {
          status: 'PENDING',
          reason: 'Application submitted for Super Admin review',
          reviewedAt: new Date(),
        },
      ],
    });

    user.hospitalId = hospital._id;
    await user.save();

    await recordAudit({
      req,
      user,
      action: 'HOSPITAL_REGISTER',
      targetType: 'hospital',
      targetId: hospital._id,
      summary: `Hospital registered: ${hospitalName} (PENDING)`,
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: user.toSafeJSON(),
      hospital,
    });
  } catch (err) {
    next(err);
  } finally {
    cleanupTempFile(filePath);
  }
}

export async function loginHospital(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid login credentials.',
      });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.role !== 'HOSPITAL') {
      return res.status(403).json({
        message: 'This portal is restricted to Hospital accounts.',
      });
    }
    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ message: 'This hospital user account is suspended.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const hospital = await Hospital.findOne({ userId: user._id });
    const token = signToken(user);

    res.json({
      token,
      user: user.toSafeJSON(),
      hospital,
    });
  } catch (err) {
    next(err);
  }
}

export async function loginAdmin(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid login credentials.',
      });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.role !== 'SUPER_ADMIN') {
      return res.status(403).json({
        message: 'Access denied. Super Admin privileges required.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    await recordAudit({
      req,
      user,
      action: 'ADMIN_LOGIN',
      targetType: 'user',
      targetId: user._id,
      summary: 'Super Admin signed in',
    });

    res.json({
      token,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    next(err);
  }
}

export async function startGuestSession(req, res, next) {
  try {
    const requestedRole = String(req.body?.role || 'USER').toUpperCase();
    if (!['USER', 'HOSPITAL', 'SUPER_ADMIN'].includes(requestedRole)) {
      return res.status(400).json({ message: 'Invalid guest role requested.' });
    }

    const guestUser = await createIsolatedGuestUser(requestedRole);
    let hospital = null;

    if (requestedRole === 'HOSPITAL') {
      hospital = await Hospital.create({
        userId: guestUser._id,
        hospitalName: 'Demo Guest Hospital',
        officialEmail: guestUser.email,
        address: 'Demo Isolation Sandbox',
        contactNumber: '+91-000-000-0000',
        registrationNumber: `GUEST-HOSP-${String(guestUser._id).slice(-6).toUpperCase()}`,
        verificationStatus: 'APPROVED',
        reviewedAt: new Date(),
        approvalHistory: [
          {
            status: 'APPROVED',
            reason: 'Isolated Demo Guest Hospital session',
            reviewedAt: new Date(),
          },
        ],
      });
      guestUser.hospitalId = hospital._id;
      await guestUser.save();

      // Seed 2 isolated demo patients for this guest hospital only
      const p1 = await PatientProfile.create({
        hospitalId: hospital._id,
        patientCode: 'DEMO-P01',
        name: 'Ananya Mehta (Demo)',
        age: 29,
        sex: 'female',
        notes: 'Isolated demo patient record.',
      });
      const p2 = await PatientProfile.create({
        hospitalId: hospital._id,
        patientCode: 'DEMO-P02',
        name: 'Vikram Rao (Demo)',
        age: 46,
        sex: 'male',
        notes: 'Isolated demo patient record.',
      });
      await ConsentRecord.create([
        {
          hospitalId: hospital._id,
          patientProfileId: p1._id,
          status: 'GRANTED',
          purpose: 'Demo guest exploration',
          recordedBy: guestUser._id,
        },
        {
          hospitalId: hospital._id,
          patientProfileId: p2._id,
          status: 'GRANTED',
          purpose: 'Demo guest exploration',
          recordedBy: guestUser._id,
        },
      ]);
    }

    const guestToken = signGuestToken(guestUser);
    res.setHeader('X-Guest-Token', guestToken);
    res.status(201).json({
      guestToken,
      user: guestUser.toSafeJSON(),
      ...(hospital ? { hospital } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.user && !req.user.isGuest) {
      req.user.tokenVersion = (req.user.tokenVersion || 0) + 1;
      await req.user.save();
    }
    res.json({ message: 'Signed out and session invalidated successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    let hospital = null;
    if (req.user.role === 'HOSPITAL') {
      hospital = await Hospital.findOne({ userId: req.user._id });
    }
    res.json({
      user: req.user.toSafeJSON(),
      ...(hospital ? { hospital } : {}),
      ...(req.guestToken ? { guestToken: req.guestToken } : {}),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.errors[0]?.message || 'Invalid profile update data.',
      });
    }

    const updates = parsed.data;
    if (updates.name !== undefined) req.user.name = updates.name;
    if (updates.age !== undefined) req.user.age = updates.age;
    if (updates.sex !== undefined) req.user.sex = updates.sex;
    if (updates.preferredLanguage !== undefined) {
      req.user.preferredLanguage = updates.preferredLanguage;
    }

    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function acceptPrivacyConsent(req, res, next) {
  try {
    req.user.privacyConsentAccepted = true;
    req.user.privacyConsentAt = new Date();
    await req.user.save();
    res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function getPrivacyData(req, res, next) {
  try {
    const reports = await MedicalReport.find({ userId: req.user._id })
      .sort({ uploadedAt: -1 })
      .select(
        'originalFileName fileType fileSize processingStatus uploadedAt summaryStats analysis.aiProvider analysis.aiGenerated patientContext'
      );

    const chats = await Chat.find({ userId: req.user._id }).select('reportId messages updatedAt');
    const chatCountByReport = new Map();
    let totalChatMessages = 0;
    for (const c of chats) {
      const count = c.messages?.length || 0;
      totalChatMessages += count;
      chatCountByReport.set(String(c.reportId), count);
    }

    res.json({
      profile: req.user.toSafeJSON(),
      summary: {
        totalReports: reports.length,
        totalChatSessions: chats.length,
        totalChatMessages,
      },
      reports: reports.map((r) => ({
        id: r._id,
        originalFileName: r.originalFileName,
        fileType: r.fileType,
        fileSize: r.fileSize,
        processingStatus: r.processingStatus,
        uploadedAt: r.uploadedAt,
        hasAnalysis: Boolean(r.analysis?.overallSummary),
        aiGenerated: Boolean(r.analysis?.aiGenerated),
        chatMessageCount: chatCountByReport.get(String(r._id)) || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteAccount(req, res, next) {
  try {
    const userId = req.user._id;
    await Chat.deleteMany({ userId });
    await MedicalReport.deleteMany({ userId });

    if (req.user.role === 'HOSPITAL') {
      const hosp = await Hospital.findOne({ userId });
      if (hosp) {
        await ConsentRecord.deleteMany({ hospitalId: hosp._id });
        await PatientProfile.deleteMany({ hospitalId: hosp._id });
        await MedicalReport.deleteMany({ hospitalId: hosp._id });
        await Hospital.findByIdAndDelete(hosp._id);
      }
    }

    await recordAudit({
      req,
      user: req.user,
      action: 'ACCOUNT_DELETE',
      targetType: 'user',
      targetId: userId,
      summary: 'User account and associated data permanently deleted',
    });

    await User.findByIdAndDelete(userId);
    res.json({
      message:
        'Account and all associated medical reports, analyses, and chat history permanently deleted.',
    });
  } catch (err) {
    next(err);
  }
}
