// src/types/socket.ts

import type { Profile } from '@prisma/client';
import type { Socket } from 'socket.io';

/**
 * Interface cho một Socket đã được xác thực, chứa thông tin người dùng.
 * Các thuộc tính có thể được thêm vào bởi các Guard hoặc Pipe.
 */
export interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
    profile?: Profile; // Sẽ được thêm bởi WsProfilePipe
    voiceChannelId?: string; // Dùng cho SignalingGateway
  };
}

/**
 * Interface cho dữ liệu cache của người dùng trong Redis.
 */
export interface UserCacheData {
  profileId: string;
  memberships: {
    serverId: string;
    memberId: string;
  }[];
}
