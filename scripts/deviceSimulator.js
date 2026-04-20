import 'dotenv/config';
import { randomUUID } from 'node:crypto';

const API_BASE_URL = process.env.SIMULATOR_API_BASE_URL || 'http://localhost:4000/api/v1';
const DEVICE_ID = process.env.SIMULATOR_DEVICE_ID || 'device-001';
const DEVICE_TOKEN = process.env.SIMULATOR_DEVICE_TOKEN || process.env.DEVICE_SHARED_TOKEN;
const INTERVAL_MS = Number(process.env.SIMULATOR_INTERVAL_MS || 30000);

const route = [
  { latitude: 28.6129, longitude: 77.2295 },
  { latitude: 28.6135, longitude: 77.2304 },
  { latitude: 28.6141, longitude: 77.2312 },
  { latitude: 28.615, longitude: 77.232 },
  { latitude: 28.6162, longitude: 77.2331 },
  { latitude: 28.617, longitude: 77.234 },
];

let pointer = 0;
let battery = 100;

async function sendTelemetry() {
  const point = route[pointer % route.length];
  pointer += 1;
  battery = Math.max(5, battery - 1);

  const payload = {
    latitude: point.latitude,
    longitude: point.longitude,
    battery_percentage: battery,
    timestamp: new Date().toISOString(),
  };

  const response = await fetch(`${API_BASE_URL}/devices/${DEVICE_ID}/telemetry`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-device-token': DEVICE_TOKEN,
      'x-request-id': randomUUID(),
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  console.log(`[Telemetry] ${response.status}`, data.message || data);
}

async function triggerSos() {
  const response = await fetch(`${API_BASE_URL}/devices/${DEVICE_ID}/sos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-device-token': DEVICE_TOKEN,
    },
  });
  console.log('[SOS]', response.status, await response.json());
}

async function triggerRfid(direction = 'ENTRY') {
  const response = await fetch(`${API_BASE_URL}/devices/${DEVICE_ID}/rfid`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-device-token': DEVICE_TOKEN,
    },
    body: JSON.stringify({
      gate_id: 'gate-a1',
      direction,
      timestamp: new Date().toISOString(),
    }),
  });
  console.log('[RFID]', response.status, await response.json());
}

async function boot() {
  if (!DEVICE_TOKEN) {
    throw new Error('Missing SIMULATOR_DEVICE_TOKEN or DEVICE_SHARED_TOKEN in environment');
  }

  console.log('Starting virtual wristband simulator');
  await sendTelemetry();
  setInterval(sendTelemetry, INTERVAL_MS);

  process.on('SIGUSR1', async () => {
    await triggerSos();
  });

  process.on('SIGUSR2', async () => {
    await triggerRfid('ENTRY');
  });
}

boot().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
