import { Prisma } from '@prisma/client';
import prisma from '../config/prisma.js';
import redis from '../config/redis.js';
import { getSocketInstance } from '../config/socket.js';
import { setLatestLocation } from '../services/location.service.js';
import { createAlert } from '../services/alerts.service.js';
import { pointInPolygon } from '../utils/geo.js';

async function evaluateGeofence(studentId, latitude, longitude) {
  const geofences = await prisma.geoFence.findMany({ where: { studentId } });

  const events = [];
  for (const geofence of geofences) {
    let inside = false;
    try {
      const point = await prisma.$queryRaw`
        SELECT ST_Contains(
          ${Prisma.raw('"polygonGeom"')},
          ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)
        ) AS inside
        FROM "GeoFence"
        WHERE id = ${geofence.id}
        LIMIT 1;
      `;
      inside = Boolean(point?.[0]?.inside);
    } catch (error) {
      const polygon = Array.isArray(geofence.polygonData) ? geofence.polygonData : [];
      inside = pointInPolygon(latitude, longitude, polygon);
    }

    const key = `student:${studentId}:geofence:${geofence.id}:inside`;
    let wasInside = false;
    try {
      const previousValue = await redis.get(key);
      wasInside = previousValue === 'true';
      await redis.set(key, String(inside), 'EX', 24 * 60 * 60);
    } catch (error) {
      void error;
    }

    events.push({ geofence, inside, wasInside });
  }

  return events;
}

async function processTelemetryPayload(payload) {
  const {
    deviceId,
    studentId,
    latitude,
    longitude,
    batteryPercentage,
    timestamp,
    sos,
  } = payload;

  const parsedTimestamp = new Date(timestamp);

  await prisma.locationLog.create({
    data: {
      deviceId,
      studentId,
      latitude,
      longitude,
      timestamp: parsedTimestamp,
      batteryPercentage,
    },
  });

  await prisma.device.update({
    where: { id: deviceId },
    data: { currentBattery: batteryPercentage },
  });

  const latestPayload = {
    studentId,
    latitude: Number(latitude),
    longitude: Number(longitude),
    batteryPercentage,
    timestamp: parsedTimestamp,
  };
  await setLatestLocation(studentId, latestPayload);

  const io = getSocketInstance();
  io.to(`student:${studentId}`).emit('location:update', latestPayload);

  const geofenceEvents = await evaluateGeofence(studentId, Number(latitude), Number(longitude));
  for (const event of geofenceEvents) {
    if (event.wasInside && !event.inside) {
      await createAlert({
        studentId,
        type: 'EXIT',
        message: `Student exited geofence: ${event.geofence.zoneName}`,
        meta: { geofenceId: event.geofence.id },
      });
    } else if (!event.wasInside && event.inside) {
      await createAlert({
        studentId,
        type: 'ENTRY',
        message: `Student entered geofence: ${event.geofence.zoneName}`,
        meta: { geofenceId: event.geofence.id },
      });
    }
  }

  if (sos) {
    await createAlert({
      studentId,
      type: 'SOS',
      message: 'SOS signal received from device telemetry payload',
      meta: { deviceId },
    });
  }

  if (batteryPercentage <= 15) {
    await createAlert({
      studentId,
      type: 'LOW_BATTERY',
      message: 'Device battery is low',
      meta: { batteryPercentage },
    });
  }
}

export { processTelemetryPayload };
