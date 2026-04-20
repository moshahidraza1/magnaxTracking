import jwt from 'jsonwebtoken';
import prisma from '../config/prisma.js';
import env from '../config/env.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';

function extractUserToken(req) {
  const authorizationHeader = req.headers.authorization || '';
  const [scheme, headerToken] = authorizationHeader.split(' ');

  if (scheme === 'Bearer' && headerToken) {
    return headerToken;
  }

  const queryToken = req.query.Bearer || req.query.bearer || req.query.token;
  if (typeof queryToken === 'string' && queryToken.trim().length > 0) {
    return queryToken.trim();
  }

  return null;
}

function sanitizeTokenValue(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  return trimmed;
}

function extractDeviceToken(req) {
  const headerToken = sanitizeTokenValue(req.headers['x-device-token']);
  if (headerToken) {
    return headerToken;
  }

  const queryToken =
    sanitizeTokenValue(req.query.deviceToken) ||
    sanitizeTokenValue(req.query.device_token) ||
    sanitizeTokenValue(req.query.token);

  return queryToken;
}

const authenticateUser = asyncHandler(async (req, res, next) => {
  const token = extractUserToken(req);
  if (!token) {
    throw new HttpError(401, 'Missing or invalid authorization token');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (error) {
    throw new HttpError(401, 'Invalid or expired authorization token');
  }

  const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
  if (!user) {
    throw new HttpError(401, 'User not found');
  }

  req.user = {
    userId: user.id,
    role: user.role,
    explicitConsentSigned: user.explicitConsentSigned,
  };
  next();
});

function authorizeRoles(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(new HttpError(403, 'You are not authorized to access this resource'));
    }
    return next();
  };
}

const authenticateDevice = asyncHandler(async (req, res, next) => {
  const token = extractDeviceToken(req);
  const deviceId = req.params.device_id;

  if (!token) {
    throw new HttpError(401, 'Missing device token');
  }

  const device = await prisma.device.findUnique({
    where: { deviceId },
    include: { student: { include: { parent: true } } },
  });

  if (!device) {
    throw new HttpError(404, 'Device not found');
  }

  if (device.deviceToken !== token) {
    throw new HttpError(403, 'Invalid device token');
  }

  req.device = device;
  req.parentConsentSigned = device.student.parent.explicitConsentSigned;
  next();
});

const verifyParentStudentOwnership = asyncHandler(async (req, res, next) => {
  const studentId = req.params.student_id;
  const student = await prisma.student.findUnique({ where: { id: studentId } });

  if (!student) {
    throw new HttpError(404, 'Student not found');
  }

  if (req.user.role === 'PARENT' && student.parentId !== req.user.userId) {
    throw new HttpError(403, 'Parent access denied for this student');
  }

  req.student = student;
  next();
});

export { authenticateUser, authorizeRoles, authenticateDevice, verifyParentStudentOwnership };
