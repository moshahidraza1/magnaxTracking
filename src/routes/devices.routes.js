import express from 'express';
import prisma from '../config/prisma.js';
import validate from '../middlewares/validate.js';
import asyncHandler from '../utils/asyncHandler.js';
import HttpError from '../utils/httpError.js';
import { authenticateDevice, authenticateUser, authorizeRoles } from '../middlewares/auth.js';
import { enqueueTelemetry } from '../jobs/queue.js';
import { processTelemetryPayload } from '../jobs/telemetry.processor.js';
import { createAlert } from '../services/alerts.service.js';
import { rfidSchema, telemetrySchema, trackingSchema } from '../validators/devices.validator.js';

const router = express.Router();

router.post(
  '/:device_id/telemetry',
  authenticateDevice,
  validate(telemetrySchema),
  asyncHandler(async (req, res) => {
    const { device } = req;
    const { latitude, longitude, battery_percentage, timestamp, sos = false } = req.body;

    if (!req.parentConsentSigned) {
      return res.status(202).json({
        success: true,
        message: 'Data accepted but not persisted because explicit consent is not signed',
      });
    }

    if (device.status === 'PAUSED') {
      return res.status(202).json({
        success: true,
        message: 'Tracking is paused for this device',
      });
    }

    const payload = {
      deviceId: device.id,
      studentId: device.studentId,
      latitude,
      longitude,
      batteryPercentage: battery_percentage,
      timestamp,
      sos,
    };

    try {
      await enqueueTelemetry(payload);
      return res.status(200).json({ success: true, message: 'Telemetry queued for processing' });
    } catch (error) {
      await processTelemetryPayload(payload);
      return res.status(200).json({
        success: true,
        message: 'Telemetry processed directly because queue is unavailable',
      });
    }
  })
);

router.post(
  '/:device_id/sos',
  authenticateDevice,
  asyncHandler(async (req, res) => {
    const { device } = req;

    if (!req.parentConsentSigned) {
      throw new HttpError(403, 'Cannot process SOS because parent consent is missing');
    }

    await createAlert({
      studentId: device.studentId,
      type: 'SOS',
      message: 'Immediate SOS alert received from device',
      meta: { deviceId: device.id },
    });

    return res.status(200).json({ success: true, message: 'SOS processed immediately' });
  })
);

router.post(
  '/:device_id/rfid',
  authenticateDevice,
  validate(rfidSchema),
  asyncHandler(async (req, res) => {
    const { device } = req;
    const { gate_id, direction, timestamp } = req.body;

    await prisma.rfidLog.create({
      data: {
        deviceId: device.id,
        studentId: device.studentId,
        gateId: gate_id,
        direction,
        scannedAt: timestamp,
      },
    });

    await createAlert({
      studentId: device.studentId,
      type: 'RFID',
      message: `RFID ${direction} event at gate ${gate_id}`,
      meta: { gateId: gate_id, direction },
    });

    return res.status(200).json({ success: true, message: 'RFID event recorded' });
  })
);

router.patch(
  '/:device_id/tracking',
  authenticateUser,
  authorizeRoles('PARENT', 'ADMIN'),
  validate(trackingSchema),
  asyncHandler(async (req, res) => {
    const device = await prisma.device.findUnique({
      where: { deviceId: req.params.device_id },
      include: { student: true },
    });

    if (!device) {
      throw new HttpError(404, 'Device not found');
    }

    if (req.user.role === 'PARENT' && req.user.userId !== device.student.parentId) {
      throw new HttpError(403, 'You cannot control tracking for this device');
    }

    const updated = await prisma.device.update({
      where: { deviceId: req.params.device_id },
      data: { status: req.body.enabled ? 'ACTIVE' : 'PAUSED' },
    });

    return res.json({
      success: true,
      data: {
        deviceId: updated.deviceId,
        status: updated.status,
      },
    });
  })
);

export default router;
