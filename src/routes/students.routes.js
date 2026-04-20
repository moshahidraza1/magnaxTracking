import express from 'express';
import prisma from '../config/prisma.js';
import { authenticateUser, authorizeRoles, verifyParentStudentOwnership } from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getLatestLocation } from '../services/location.service.js';
import { toWktPolygon } from '../utils/geo.js';
import { geofenceSchema, historyQuerySchema } from '../validators/students.validator.js';

const router = express.Router();

router.get(
  '/:student_id/location/latest',
  authenticateUser,
  authorizeRoles('PARENT', 'ADMIN', 'SCHOOL'),
  verifyParentStudentOwnership,
  asyncHandler(async (req, res) => {
    const latest = await getLatestLocation(req.params.student_id);
    return res.json({ success: true, data: latest });
  })
);

router.get(
  '/:student_id/location/history',
  authenticateUser,
  authorizeRoles('PARENT', 'ADMIN', 'SCHOOL'),
  verifyParentStudentOwnership,
  validate(historyQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const logs = await prisma.locationLog.findMany({
      where: {
        studentId: req.params.student_id,
        timestamp: {
          gte: req.query.start_time,
          lte: req.query.end_time,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    const history = logs.map((item) => ({
      id: item.id,
      deviceId: item.deviceId,
      studentId: item.studentId,
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      batteryPercentage: item.batteryPercentage,
      timestamp: item.timestamp.toISOString(),
      createdAt: item.createdAt.toISOString(),
    }));

    return res.json({ success: true, data: history });
  })
);

router.post(
  '/:student_id/geofences',
  authenticateUser,
  authorizeRoles('PARENT', 'ADMIN'),
  verifyParentStudentOwnership,
  validate(geofenceSchema),
  asyncHandler(async (req, res) => {
    const { zone_name, coordinates } = req.body;

    const geofence = await prisma.geoFence.create({
      data: {
        studentId: req.params.student_id,
        zoneName: zone_name,
        polygonData: coordinates,
      },
    });

    try {
      const polygonWkt = toWktPolygon(coordinates);
      await prisma.$executeRaw`
        UPDATE "GeoFence"
        SET "polygonGeom" = ST_SetSRID(ST_GeomFromText(${polygonWkt}), 4326)
        WHERE id = ${geofence.id};
      `;
    } catch (error) {
      void error;
    }

    return res.status(201).json({ success: true, data: geofence });
  })
);

export default router;
