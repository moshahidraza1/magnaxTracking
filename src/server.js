import http from 'node:http';
import { Server } from 'socket.io';
import app from './app.js';
import env from './config/env.js';
import { setSocketInstance } from './config/socket.js';
import { startTelemetryWorker } from './jobs/worker.js';

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
  },
});

setSocketInstance(io);

io.on('connection', (socket) => {
  socket.on('student:join', (studentId) => {
    socket.join(`student:${studentId}`);
  });

  socket.on('student:leave', (studentId) => {
    socket.leave(`student:${studentId}`);
  });
});

if (env.enableWorker) {
  startTelemetryWorker();
}

server.listen(env.port, () => {
  console.log(`Magnax Tracking API listening on port ${env.port}`);
});
