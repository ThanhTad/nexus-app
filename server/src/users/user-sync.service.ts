import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserJSON } from '@clerk/backend';
import { ClerkWebhookEvent } from 'src/types/clerk';

@Injectable()
export class UserSyncService {
  private readonly logger = new Logger(UserSyncService.name);

  constructor(private prisma: PrismaService) {}

  async handleUserEvent(event: ClerkWebhookEvent) {
    try {
      switch (event.type) {
        case 'user.created':
          await this.handleUserCreated(event.data);
          break;

        case 'user.updated':
          await this.handleUserUpdated(event.data);
          break;

        case 'user.deleted':
          await this.handleUserDeleted(event.data);
          break;

        default:
          this.assertNever(event); // Nếu xuất hiện event mới mà chưa xử lý, TS sẽ báo lỗi compile-time
      }
    } catch (error) {
      this.logger.error(
        `Error handling event ${event.type}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private async handleUserCreated(data: UserJSON) {
    const primaryEmail = this.getPrimaryEmail(data);
    if (!primaryEmail) {
      this.logger.error(
        `User ${data.id} has no primary email. Skipping creation.`,
      );
      return;
    }

    this.logger.log(`Upserting profile for new user: ${data.id}`);

    await this.prisma.profile.upsert({
      where: { userId: data.id },
      update: {
        email: primaryEmail,
        name: this.getFullName(data) || 'New User',
        imageUrl: data.image_url,
      },
      create: {
        userId: data.id,
        email: primaryEmail,
        name: this.getFullName(data) || 'New User',
        imageUrl: data.image_url,
      },
    });
  }

  private async handleUserUpdated(data: UserJSON) {
    const primaryEmail = this.getPrimaryEmail(data);
    if (!primaryEmail) {
      this.logger.warn(
        `User ${data.id} update skipped: No primary email found.`,
      );
      return;
    }

    this.logger.log(`Updating profile for user: ${data.id}`);
    try {
      await this.prisma.profile.update({
        where: { userId: data.id },
        data: {
          email: primaryEmail,
          name: this.getFullName(data),
          imageUrl: data.image_url,
        },
      });
    } catch (error) {
      this.logger.error(
        `Failed to update profile for user ${data.id}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private async handleUserDeleted(data: { id?: string; deleted: boolean }) {
    if (!data.id || !data.deleted) return;

    this.logger.log(`Deleting profile for user: ${data.id}`);
    try {
      await this.prisma.profile.delete({ where: { userId: data.id } });
    } catch {
      this.logger.warn(`Profile for user ${data.id} not found for deletion.`);
    }
  }

  private getPrimaryEmail(data: UserJSON): string | undefined {
    return data.email_addresses.find(
      (e) => e.id === data.primary_email_address_id,
    )?.email_address;
  }

  private getFullName(data: UserJSON): string {
    return `${data.first_name || ''} ${data.last_name || ''}`.trim();
  }

  // Exhaustive type checking
  private assertNever(x: never): never {
    throw new Error(`Unhandled event type: ${JSON.stringify(x)}`);
  }
}
