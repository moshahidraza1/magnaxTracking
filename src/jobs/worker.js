import { Worker } from 'bullmq';
import { fileURLToPath } from 'node:url';
import redis from '../config/redis.js';
import { telemetryQueueName } from './queue.js';
import { processTelemetryPayload } from './telemetry.processor.js';

function startTelemetryWorker() {
  const worker = new Worker(
    telemetryQueueName,
    async (job) => {
      await processTelemetryPayload(job.data);
    },
    { connection: redis }
  );

  worker.on('failed', (job, error) => {
    console.error('Telemetry job failed:', job?.id, error.message);
  });

  worker.on('completed', (job) => {
    console.log('Telemetry job completed:', job.id);
  });

  return worker;
}

const isMainModule = process.argv[1] === fileURLToPath(import.meta.url);

if (isMainModule) {
  startTelemetryWorker();
  console.log('Telemetry worker started');
}

export { startTelemetryWorker };
