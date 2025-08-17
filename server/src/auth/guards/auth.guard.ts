// server/src/auth/guards/auth.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyToken } from '@clerk/backend';
import { Request } from 'express';
import { ClerkClaims } from 'src/types/clerk';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly logger = new Logger(AuthGuard.name);

  constructor(private configService: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    // Lấy secret key, nếu không có thì ném lỗi hệ thống
    const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
    if (!secretKey) {
      this.logger.error('CLERK_SECRET_KEY is not configured.');
      throw new InternalServerErrorException('Server configuration error.');
    }

    try {
      const token = this.extractTokenFromHeader(request);
      if (!token) {
        throw new UnauthorizedException('Token not found.');
      }

      const claims = (await verifyToken(token, { secretKey })) as ClerkClaims;

      // Gắn payload đã xác thực vào request
      request.auth = claims;
      return true;
    } catch (error) {
      // Bắt tất cả các lỗi, bao gồm cả lỗi từ extractTokenFromHeader và verifyToken
      const message =
        error instanceof Error
          ? error.message
          : typeof error === 'string'
            ? error
            : JSON.stringify(error);

      this.logger.warn(`Authentication failed: ${message}`);
      // Ném ra UnauthorizedException để client biết yêu cầu không hợp lệ
      throw new UnauthorizedException(message || 'Authentication failed.');
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authHeader = request.headers.authorization;
    if (!authHeader) return undefined;

    const [type, token] = authHeader.split(' ');
    return type === 'Bearer' ? token : undefined;
  }
}
