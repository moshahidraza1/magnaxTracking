import { Queue } from 'bullmq';
import redis from '../config/redis.js';

const telemetryQueueName = 'telemetry-queue';
let telemetryQueue;

function getTelemetryQueue() {
  if (!telemetryQueue) {
    telemetryQueue = new Queue(telemetryQueueName, {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 500 },
        removeOnComplete: 500,
        removeOnFail: 1000,
      },
    });
  }
  return telemetryQueue;
}

async function enqueueTelemetry(payload) {
  const queue = getTelemetryQueue();
  return queue.add('telemetry', payload);
}

export { getTelemetryQueue, enqueueTelemetry, telemetryQueueName };
