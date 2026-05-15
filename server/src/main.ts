// server/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import * as bodyParser from 'body-parser';
import { RedisIoAdapter } from './adapters/redis-io.adapter';
import { RedisClientType } from 'redis';
import { REDIS_PUB_CLIENT, REDIS_SUB_CLIENT } from './redis/redis.constants';
import { PrismaClientExceptionFilter } from './prisma/prisma-client-exception.filter';

async function bootstrap() {
  // Tạo một logger riêng cho quá trình bootstrap
  const logger = new Logger('Bootstrap');

  // Tạo ứng dụng NestJS với tùy chọn rawBody được bật
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  // --- BẮT ĐẦU CẤU HÌNH REDIS ADAPTER ---
  // 1. Lấy các Redis client đã được RedisModule khởi tạo
  const pubClient = app.get<RedisClientType>(REDIS_PUB_CLIENT);
  const subClient = app.get<RedisClientType>(REDIS_SUB_CLIENT);

  // 2. Tạo instance của RedisIoAdapter
  const redisIoAdapter = new RedisIoAdapter(app);

  // 3. Truyền các client vào adapter để nó tạo adapter của Socket.IO
  redisIoAdapter.createAdapter(pubClient, subClient);

  // 4. Sử dụng adapter đã được cấu hình
  app.useWebSocketAdapter(redisIoAdapter);

  // Kích hoạt CORS nếu cần (rất có thể bạn sẽ cần)
  app.enableCors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3001', // Thay bằng port của frontend
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // Tự động loại bỏ các thuộc tính không được định nghĩa trong DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.useGlobalFilters(new PrismaClientExceptionFilter());

  app.useWebSocketAdapter(redisIoAdapter);

  app.setGlobalPrefix('api');

  app.use('/api/webhooks/clerk', bodyParser.raw({ type: '*/*' }));

  // Lấy port từ biến môi trường, mặc định là 3000
  const port = process.env.PORT || 3000;

  app.enableShutdownHooks();
  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
}

// Bắt lỗi trong quá trình bootstrap để đảm bảo ứng dụng thoát một cách an toàn
bootstrap().catch((err) => {
  console.error('❌ Error during application bootstrap', err);
  process.exit(1);
});
