import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateUser, authorizeRoles } from '../middlewares/auth.js';
import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/httpError.js';

const router = express.Router();

router.get(
  '/:parent_id/students',
  authenticateUser,
  authorizeRoles('PARENT', 'ADMIN'),
  asyncHandler(async (req, res) => {
    if (req.user.role === 'PARENT' && req.user.userId !== req.params.parent_id) {
      throw new HttpError(403, 'Access denied for requested parent profile');
    }

    const students = await prisma.student.findMany({
      where: { parentId: req.params.parent_id },
      include: {
        devices: true,
        school: true,
      },
    });

    return res.json({ success: true, data: students });
  })
);

export default router;
