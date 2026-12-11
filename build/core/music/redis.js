"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.watchRedis = void 0;
const watchRedis = (client) => {
    const redis = client.manager.redis;
    if (!redis)
        return client.logger.warn('[REDIS] REDIS_HOST/REDIS_PORT not set, so player queues are kept in memory and lost on restart.');
    let lastError = null;
    redis.on('error', (error) => {
        if (error.message === lastError)
            return;
        lastError = error.message;
        client.logger.error(`[REDIS] ${error.message}. Retrying in the background; check REDIS_HOST, REDIS_PORT and REDIS_PASSWORD in .env.`);
    });
    redis.on('ready', () => {
        if (lastError)
            client.logger.success('[REDIS] Connected.');
        lastError = null;
    });
};
exports.watchRedis = watchRedis;
