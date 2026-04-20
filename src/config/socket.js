let io;

function setSocketInstance(instance) {
  io = instance;
}

function getSocketInstance() {
  if (!io) {
    throw new Error('Socket.io has not been initialized.');
  }
  return io;
}

export { setSocketInstance, getSocketInstance };
