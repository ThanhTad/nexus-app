// helpers/voice-channel-users.ts

export type VoiceChannelUsers = Map<string, Map<string, string>>;
// channelId -> (socketId -> userId)

/**
 * Lấy danh sách user trong channel
 */
export function getUsersInChannel(
  voiceChannelUsers: VoiceChannelUsers,
  channelId: string,
): { socketId: string; userId: string }[] {
  const users = voiceChannelUsers.get(channelId);
  if (!users) return [];

  return Array.from(users, ([socketId, userId]) => ({
    socketId,
    userId,
  }));
}

/**
 * Thêm user vào channel
 */
export function addUserToChannel(
  voiceChannelUsers: VoiceChannelUsers,
  channelId: string,
  socketId: string,
  userId: string,
) {
  let users = voiceChannelUsers.get(channelId);
  if (!users) {
    users = new Map();
    voiceChannelUsers.set(channelId, users);
  }

  // Nếu cần đảm bảo 1 user chỉ có 1 socket trong channel
  for (const [sid, uid] of users.entries()) {
    if (uid === userId) {
      users.delete(sid); // xóa socket cũ
    }
  }

  users.set(socketId, userId);
}

/**
 * Xóa user khỏi channel
 */
export function removeUserFromChannel(
  voiceChannelUsers: VoiceChannelUsers,
  channelId: string,
  socketId: string,
) {
  const users = voiceChannelUsers.get(channelId);
  if (!users) return;

  users.delete(socketId);
  if (users.size === 0) {
    voiceChannelUsers.delete(channelId);
  }
}

/**
 * Xóa user khỏi tất cả channel (khi disconnect)
 */
export function removeUserFromAllChannels(
  voiceChannelUsers: VoiceChannelUsers,
  socketId: string,
): { channelId: string; userId: string }[] {
  const removed: { channelId: string; userId: string }[] = [];

  voiceChannelUsers.forEach((users, channelId) => {
    if (users.has(socketId)) {
      const userId = users.get(socketId)!;
      users.delete(socketId);
      removed.push({ channelId, userId });
      if (users.size === 0) {
        voiceChannelUsers.delete(channelId);
      }
    }
  });

  return removed;
}
