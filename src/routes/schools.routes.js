import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateUser, authorizeRoles } from '../middlewares/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

router.get(
  '/:school_id/insights',
  authenticateUser,
  authorizeRoles('ADMIN', 'SCHOOL'),
  asyncHandler(async (req, res) => {
    const schoolId = req.params.school_id;

    const students = await prisma.student.findMany({
      where: { schoolId },
      include: { devices: true },
    });

    const studentIds = students.map((student) => student.id);
    const activeDevices = students
      .flatMap((student) => student.devices)
      .filter((device) => device.status === 'ACTIVE').length;

    const arrivals = await prisma.rfidLog.findMany({
      where: {
        studentId: { in: studentIds },
        direction: 'ENTRY',
      },
      orderBy: { scannedAt: 'desc' },
      take: 500,
    });

    const averageArrivalTimestamp =
      arrivals.length > 0
        ? new Date(
            arrivals.reduce((sum, item) => sum + item.scannedAt.getTime(), 0) / arrivals.length
          )
        : null;

    return res.json({
      success: true,
      data: {
        totalStudents: students.length,
        totalDevices: students.flatMap((student) => student.devices).length,
        activeDevices,
        averageArrivalTime: averageArrivalTimestamp,
      },
    });
  })
);

router.get(
  '/:school_id/attendance',
  authenticateUser,
  authorizeRoles('ADMIN', 'SCHOOL'),
  asyncHandler(async (req, res) => {
    const schoolStudents = await prisma.student.findMany({
      where: { schoolId: req.params.school_id },
      select: { id: true, fullName: true },
    });
    const studentIds = schoolStudents.map((student) => student.id);

    const logs = await prisma.rfidLog.findMany({
      where: { studentId: { in: studentIds } },
      orderBy: { scannedAt: 'desc' },
      take: 1000,
    });

    return res.json({
      success: true,
      data: logs,
    });
  })
);

export default router;
