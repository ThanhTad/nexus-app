import { ClerkClient, createClerkClient } from '@clerk/backend';
import {
  Injectable,
  InternalServerErrorException,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ClerkService implements OnModuleInit {
  private clerk!: ClerkClient;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
    if (!secretKey) {
      throw new InternalServerErrorException(
        'CLERK_SECRET_KEY is not defined in environment variables.',
      );
    }
    this.clerk = createClerkClient({ secretKey: secretKey });
  }

  getClient(): ClerkClient {
    if (!this.clerk) {
      throw new InternalServerErrorException(
        'Clerk client has not been initialized.',
      );
    }
    return this.clerk;
  }
}
