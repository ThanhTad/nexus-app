import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import type { RedisClientType } from 'redis';
import { Observable } from 'rxjs';
import { REDIS_CLIENT } from 'src/redis/redis.constants';
import { AuthenticatedSocket } from 'src/types/socket';

@Injectable()
export class WsThrottlerGuard implements CanActivate {
  private readonly logger = new Logger(WsThrottlerGuard.name);

  private readonly LIMIT = 5;
  private readonly WINDOW_SECONDS = 3;

  constructor(@Inject(REDIS_CLIENT) private redisClient: RedisClientType) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const client = context.switchToWs().getClient<AuthenticatedSocket>();
    const userId = client.data.userId;

    if (!userId) return false;

    const key = `rate_limit:ws:chat:${userId}`;

    try {
      const currentCount = await this.redisClient.incr(key);

      if (currentCount === 1) {
        await this.redisClient.expire(key, this.WINDOW_SECONDS);
      }

      if (currentCount > this.LIMIT) {
        this.logger.warn(`User ${userId} is spamming messages. Blocked.`);

        client.emit('messageError', {
          message: 'You are sending messages too fast. Please slow down.',
        });

        return false;
      }

      return true;
    } catch (error) {
      this.logger.error('Redis error in WsThrottlerGuard', error);
      return true;
    }
  }
}
