// server/src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import * as bodyParser from 'body-parser';

async function bootstrap() {
  // Tạo một logger riêng cho quá trình bootstrap
  const logger = new Logger('Bootstrap');

  // Tạo ứng dụng NestJS với tùy chọn rawBody được bật
  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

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
    }),
  );

  app.setGlobalPrefix('api');

  app.use('/api/webhooks/clerk', bodyParser.raw({ type: '*/*' }));

  // Lấy port từ biến môi trường, mặc định là 3000
  const port = process.env.PORT || 3000;

  await app.listen(port);

  logger.log(`🚀 Application is running on: http://localhost:${port}`);
}

// Bắt lỗi trong quá trình bootstrap để đảm bảo ứng dụng thoát một cách an toàn
bootstrap().catch((err) => {
  console.error('❌ Error during application bootstrap', err);
  process.exit(1);
});
