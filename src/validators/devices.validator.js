import { z } from 'zod';

const telemetrySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  battery_percentage: z.coerce.number().min(0).max(100),
  timestamp: z.coerce.date(),
  sos: z.boolean().optional(),
});

const rfidSchema = z.object({
  gate_id: z.string().min(1),
  direction: z.enum(['ENTRY', 'EXIT']),
  timestamp: z.coerce.date(),
});

const trackingSchema = z.object({
  enabled: z.boolean(),
});

export { telemetrySchema, rfidSchema, trackingSchema };
