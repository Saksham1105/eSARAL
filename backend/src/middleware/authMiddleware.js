import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Hospital } from '../models/Hospital.js';

export function signToken(userOrId, tokenVersion = 0, role = 'USER') {
  const userId = typeof userOrId === 'object' && userOrId?._id ? userOrId._id : userOrId;
  const ver =
    typeof userOrId === 'object' && userOrId?.tokenVersion !== undefined
      ? userOrId.tokenVersion
      : tokenVersion;
  const userRole =
    typeof userOrId === 'object' && userOrId?.role ? userOrId.role : role;
  return jwt.sign({ userId, role: userRole, tokenVersion: ver, type: 'auth' }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

export function signGuestToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      guestSessionId: user.guestSessionId,
      role: user.role || 'USER',
      isGuest: true,
      type: 'guest',
    },
    env.jwtSecret,
    { expiresIn: '24h' }
  );
}

export async function createIsolatedGuestUser(role = 'USER') {
  const guestSessionId = crypto.randomUUID();
  const safeRole = ['USER', 'HOSPITAL', 'SUPER_ADMIN'].includes(role) ? role : 'USER';
  const nameMap = {
    USER: 'Guest Patient',
    HOSPITAL: 'Demo Guest Hospital',
    SUPER_ADMIN: 'Demo Guest Admin',
  };
  const guest = await User.create({
    name: nameMap[safeRole],
    email: `guest-${safeRole.toLowerCase()}-${guestSessionId}@guest.esaral.local`,
    password: crypto.randomBytes(24).toString('hex'),
    sex: 'prefer_not_to_say',
    preferredLanguage: 'en',
    role: safeRole,
    isGuest: true,
    guestRole: safeRole,
    guestSessionId,
  });
  return guest;
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const hasBearer = authHeader.startsWith('Bearer ');
    const bearerToken = hasBearer ? authHeader.slice(7).trim() : null;

    if (hasBearer) {
      if (!bearerToken) {
        return res.status(401).json({ message: 'Authentication token is missing.' });
      }
      try {
        const decoded = jwt.verify(bearerToken, env.jwtSecret);
        if (decoded.type && decoded.type !== 'auth') {
          return res.status(401).json({ message: 'Invalid authentication token type.' });
        }
        const user = await User.findById(decoded.userId);
        if (!user || (decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
          return res.status(401).json({ message: 'Session expired or invalid. Please sign in again.' });
        }
        if (user.accountStatus === 'SUSPENDED') {
          return res.status(403).json({
            message: 'Your account has been suspended by the platform administrator.',
          });
        }
        req.user = user;
        return next();
      } catch {
        return res.status(401).json({ message: 'Session expired or invalid. Please sign in again.' });
      }
    }

    const guestHeader = req.headers['x-guest-token'];
    const guestToken = typeof guestHeader === 'string' ? guestHeader.trim() : '';

    if (guestToken) {
      try {
        const decoded = jwt.verify(guestToken, env.jwtSecret);
        if (decoded.type === 'guest' && decoded.guestSessionId) {
          const guest = await User.findOne({
            _id: decoded.userId,
            isGuest: true,
            guestSessionId: decoded.guestSessionId,
          });
          if (guest) {
            req.user = guest;
            req.guestToken = guestToken;
            return next();
          }
        }
      } catch {
        // Expired or invalid guest token -> issue fresh isolated USER guest session
      }
    }

    const freshGuest = await createIsolatedGuestUser('USER');
    const freshToken = signGuestToken(freshGuest);
    res.setHeader('X-Guest-Token', freshToken);
    req.user = freshGuest;
    req.guestToken = freshToken;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied. You do not have permission for this resource.',
      });
    }
    return next();
  };
}

export function requireNonGuest(req, res, next) {
  if (req.user?.isGuest) {
    return res.status(403).json({
      message: 'This action is restricted in Guest Demo Mode. Please sign in with an authorized account.',
    });
  }
  return next();
}

export async function requireApprovedHospital(req, res, next) {
  try {
    if (!req.user || req.user.role !== 'HOSPITAL') {
      return res.status(403).json({ message: 'Hospital access required.' });
    }
    const hospital = await Hospital.findOne({ userId: req.user._id });
    if (!hospital) {
      return res.status(404).json({ message: 'Hospital profile not found.' });
    }
    if (hospital.verificationStatus !== 'APPROVED') {
      return res.status(403).json({
        message: `Hospital account is currently ${hospital.verificationStatus}. Approval by Super Admin is required.`,
        verificationStatus: hospital.verificationStatus,
        rejectionReason: hospital.rejectionReason || '',
        suspensionReason: hospital.suspensionReason || '',
      });
    }
    req.hospital = hospital;
    return next();
  } catch (err) {
    return next(err);
  }
}
