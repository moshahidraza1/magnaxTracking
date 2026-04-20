import express from 'express';
import authRoutes from './auth.routes.js';
import devicesRoutes from './devices.routes.js';
import parentsRoutes from './parents.routes.js';
import studentsRoutes from './students.routes.js';
import schoolsRoutes from './schools.routes.js';

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, message: 'Service is healthy' });
});

router.use('/auth', authRoutes);
router.use('/devices', devicesRoutes);
router.use('/parents', parentsRoutes);
router.use('/students', studentsRoutes);
router.use('/schools', schoolsRoutes);

export default router;
