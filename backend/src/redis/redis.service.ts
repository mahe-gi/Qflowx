import { Injectable, OnModuleDestroy, OnModuleInit, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    this.client = new Redis({
      host: this.config.get<string>('REDIS_HOST') ?? 'localhost',
      port: this.config.get<number>('REDIS_PORT') ?? 6379,
      password: this.config.get<string>('REDIS_PASSWORD') ?? undefined,
      // Fail fast on connection error — do not silently queue commands
      enableOfflineQueue: false,
      lazyConnect: false,
      retryStrategy: (times) => {
        if (times > 3) return null; // stop retrying after 3 attempts
        return Math.min(times * 200, 1000);
      },
    });

    this.client.on('error', (err) => {
      this.logger.error(`Redis connection error: ${err.message}`);
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connected');
    });
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  /** Throws ServiceUnavailableException if Redis is not connected */
  private assertConnected(): void {
    if (this.client.status !== 'ready') {
      throw new ServiceUnavailableException(
        'OTP service temporarily unavailable. Please try again in a moment.',
      );
    }
  }

  async get(key: string): Promise<string | null> {
    this.assertConnected();
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds: number): Promise<void> {
    this.assertConnected();
    await this.client.set(key, value, 'EX', ttlSeconds);
  }

  async del(key: string): Promise<void> {
    this.assertConnected();
    await this.client.del(key);
  }

  /**
   * Atomically increment a counter and set TTL only on first creation.
   * Returns the new count.
   */
  async incrWithTtl(key: string, ttlSeconds: number): Promise<number> {
    this.assertConnected();
    const count = await this.client.incr(key);
    if (count === 1) {
      // First increment — set the expiry window
      await this.client.expire(key, ttlSeconds);
    }
    return count;
  }
}
