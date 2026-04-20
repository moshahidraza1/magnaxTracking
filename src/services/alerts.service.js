import prisma from '../config/prisma.js';

async function createAlert({ studentId, type, message, meta }) {
  return prisma.alert.create({
    data: {
      studentId,
      type,
      message,
      meta,
    },
  });
}

export { createAlert };
