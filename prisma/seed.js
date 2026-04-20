import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { DeviceStatus, UserRole } from '@prisma/client';
import prisma from '../src/config/prisma.js';

async function main() {
  const parentPassword = await bcrypt.hash('parent123', 10);
  const adminPassword = await bcrypt.hash('admin123', 10);

  const parent = await prisma.user.upsert({
    where: { email: 'parent@example.com' },
    update: {},
    create: {
      email: 'parent@example.com',
      passwordHash: parentPassword,
      role: UserRole.PARENT,
      explicitConsentSigned: true,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      explicitConsentSigned: true,
    },
  });

  let school = await prisma.school.findFirst({ where: { adminId: admin.id } });
  if (!school) {
    school = await prisma.school.create({
      data: {
        name: 'Magnax Public School',
        adminId: admin.id,
      },
    });
  }

  let student = await prisma.student.findFirst({
    where: { parentId: parent.id, schoolId: school.id, fullName: 'Sample Student' },
  });
  if (!student) {
    student = await prisma.student.create({
      data: {
        fullName: 'Sample Student',
        parentId: parent.id,
        schoolId: school.id,
      },
    });
  }

  const deviceToken = process.env.DEVICE_SHARED_TOKEN || 'demo-device-token';

  await prisma.device.upsert({
    where: { deviceId: 'device-001' },
    update: {},
    create: {
      deviceId: 'device-001',
      macAddress: 'AA:BB:CC:DD:EE:01',
      studentId: student.id,
      currentBattery: 95,
      status: DeviceStatus.ACTIVE,
      deviceToken,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
