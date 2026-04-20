import { z } from 'zod';

const historyQuerySchema = z.object({
  start_time: z.coerce.date(),
  end_time: z.coerce.date(),
});

const geofenceSchema = z.object({
  zone_name: z.string().min(2),
  coordinates: z
    .array(
      z.object({
        latitude: z.coerce.number().min(-90).max(90),
        longitude: z.coerce.number().min(-180).max(180),
      })
    )
    .min(3),
});

export { historyQuerySchema, geofenceSchema };
