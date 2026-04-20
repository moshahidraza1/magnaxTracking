import prisma from '../config/prisma.js';
import redis from '../config/redis.js';

function latestLocationRedisKey(studentId) {
  return `student:${studentId}:location:latest`;
}

async function setLatestLocation(studentId, payload) {
  try {
    await redis.set(latestLocationRedisKey(studentId), JSON.stringify(payload), 'EX', 60 * 60);
  } catch (error) {
    void error;
  }
}

async function getLatestLocation(studentId) {
  try {
    const cached = await redis.get(latestLocationRedisKey(studentId));
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (error) {
    void error;
  }

  const latest = await prisma.locationLog.findFirst({
    where: { studentId },
    orderBy: { timestamp: 'desc' },
  });

  if (!latest) {
    return null;
  }

  const payload = {
    studentId: latest.studentId,
    latitude: Number(latest.latitude),
    longitude: Number(latest.longitude),
    batteryPercentage: latest.batteryPercentage,
    timestamp: latest.timestamp,
  };
  await setLatestLocation(studentId, payload);
  return payload;
}

export { setLatestLocation, getLatestLocation };
