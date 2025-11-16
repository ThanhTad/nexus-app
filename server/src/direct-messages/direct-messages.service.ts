import { Injectable } from '@nestjs/common';
import { Profile } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class DirectMessagesService {
  constructor(private prisma: PrismaService) {}

  // direct-messages.service.ts
  async findMessagesWithCursor(
    conversationId: string,
    profile: Profile,
    batchSize: number,
    cursor?: string,
  ) {
    const messages = await this.prisma.directMessage.findMany({
      take: batchSize,
      // Dùng spread operator để thêm cursor và skip một cách gọn gàng khi cần
      ...(cursor && {
        skip: 1,
        cursor: { id: cursor },
      }),
      where: {
        conversationId: conversationId,
        // GỘP BƯỚC KIỂM TRA QUYỀN VÀO ĐÂY
        // Chỉ tìm tin nhắn trong cuộc trò chuyện mà người dùng là thành viên
        conversation: {
          OR: [{ profileOneId: profile.id }, { profileTwoId: profile.id }],
        },
      },
      include: { profile: true },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    // Nếu query không trả về kết quả (do không có tin nhắn hoặc không có quyền),
    // `messages` sẽ là một mảng rỗng, logic bên dưới vẫn xử lý đúng.
    // Không cần throw ForbiddenException nữa.

    const nextCursor =
      messages.length === batchSize ? messages[messages.length - 1].id : null;

    return { items: messages, nextCursor };
  }
}
