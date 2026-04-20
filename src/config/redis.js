import IORedis from 'ioredis';
import env from './env.js';

const redis = new IORedis(env.redisUrl, {
	maxRetriesPerRequest: null,
	lazyConnect: true,
	enableOfflineQueue: false,
	retryStrategy: () => null,
});

redis.on('error', () => {
});

export default redis;
