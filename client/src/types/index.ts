// =================================================================
//                 TYPE DEFINITIONS FOR FRONTEND
// =================================================================
// File này định nghĩa các cấu trúc dữ liệu mà frontend mong đợi
// nhận được từ API. Nó giúp frontend độc lập hoàn toàn với
// cơ sở dữ liệu và ORM của backend.
// =================================================================
import type { Server as HttpServer } from "http";
import { Socket } from "net";
import { NextApiResponse } from "next";
import { Server as SocketIOServer } from "socket.io";

// -----------------------------------------------------------------
// ENUMS
// -----------------------------------------------------------------
// Các giá trị cố định phải khớp với schema.prisma của backend.

/**
 * Vai trò của một thành viên trong Server.
 */
export enum MemberRole {
  ADMIN = "ADMIN",
  MODERATOR = "MODERATOR",
  GUEST = "GUEST",
}

/**
 * Loại của một Kênh trong Server.
 */
export enum ChannelType {
  TEXT = "TEXT",
  AUDIO = "AUDIO",
  VIDEO = "VIDEO",
}

// -----------------------------------------------------------------
// MODEL INTERFACES
// -----------------------------------------------------------------
// Các interface này mô tả cấu trúc của các đối tượng dữ liệu
// cơ bản, tương ứng với các model trong Prisma.

/**
 * Đại diện cho hồ sơ của một người dùng trong ứng dụng.
 */
export interface Profile {
  id: string;
  userId: string;
  name: string;
  imageUrl: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Đại diện cho một Server (cộng đồng).
 */
export interface Server {
  id: string;
  name: string;
  imageUrl: string;
  inviteCode: string;
  profileId: string; // ID của người sở hữu (creator's profileId)
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Đại diện cho một Kênh trong Server.
 */
export interface Channel {
  id: string;
  name: string;
  type: ChannelType;
  profileId: string; // ID của người tạo kênh (creator's profileId)
  serverId: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Đại diện cho tư cách thành viên của một Profile trong một Server.
 * Đây là bảng trung gian liên kết Profile và Server.
 */
export interface Member {
  id: string;
  role: MemberRole;
  profileId: string;
  serverId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Message {
  id: string;
  content: string;
  fileUrl: string | null;
  memberId: string;
  channelId: string;
  deleted: boolean;
  isEdited: boolean;
  replyToId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Conversation {
  id: string;

  profileOneId: string;
  profileOne: Profile;

  profileTwoId: string;
  profileTwo: Profile;

  directMessages: DirectMessage[];

  lastMessageAt: string; // ISO date string

  // FE tiện dùng thêm trường này (ai là đối phương trong DM)
  otherProfile?: Profile;
}

export interface DirectMessage {
  id: string;
  content: string;
  fileUrl?: string | null;

  profileId: string;
  profile: Profile;

  conversationId: string;

  deleted: boolean;
  isEdited: boolean;
  replyToId: string | null;
  replyTo?: (DirectMessage & { profile: Profile }) | null;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
}

export type ConversationWithProfiles = Conversation & {
  profileOne: Profile;
  profileTwo: Profile;
  directMessages: DirectMessage[]; // Tin nhắn cuối cùng
  otherProfile: Profile; // Trường ảo đã thêm ở backend
};

// -----------------------------------------------------------------
// COMBINED / NESTED TYPES
// -----------------------------------------------------------------
// Các type này mô tả cấu trúc dữ liệu phức tạp hơn khi API trả về
// dữ liệu từ nhiều bảng liên quan (ví dụ: một Server với danh sách
// thành viên và profile của họ).

/**
 * Đại diện cho một Server với thông tin đầy đủ về các thành viên
 * và hồ sơ của từng thành viên.
 * Thường được sử dụng khi cần hiển thị danh sách thành viên của một server.
 */

export type ServerWithMembersWithProfiles = Server & {
  members: MemberWithProfile[];
};

// 3. Types cho Dữ liệu của Ứng dụng (Sử dụng trong Components)
// =================================================================

/**
 * Type đầy đủ nhất cho một Server.
 * Bao gồm thông tin của Server, danh sách các Channels của nó,
 * và danh sách các Members (kèm theo thông tin Profile của mỗi member).
 * Đây là cấu trúc dữ liệu chính khi bạn vào xem chi tiết một server.
 */
export type FullServer = Server & {
  members: (Member & { profile: Profile })[];
  channels: Channel[];
};

/**
 * Type cho một Member đầy đủ, bao gồm thông tin Profile.
 * Hữu ích khi bạn cần hiển thị danh sách thành viên.
 */
export type MemberWithProfile = Member & {
  profile: Profile;
};

/**

 * Type cho một Channel đầy đủ, có thể bao gồm server và profile người tạo.
 * Hữu ích khi bạn vào xem chi tiết một kênh.
 */
export type ChannelWithDetails = Channel & {
  server: Server;
  profile: Profile;
};

export type MessageWithMemberWithProfile = Message & {
  member: Member & {
    profile: Profile;
  };
  replyTo?: (Message & { member: Member & { profile: Profile } }) | null;
};

// Định nghĩa cấu trúc dữ liệu mà API phân trang trả về
// Nó là một kiểu generic, có thể chứa bất kỳ loại item nào
export type PaginatedResponse<T> = {
  items: T[];
  nextCursor: string | null;
};

// 4. Types cho State Management (Zustand Stores)
// =================================================================

/**
 * Định nghĩa các loại modal có thể được mở trong ứng dụng.
 * Giúp quản lý trạng thái modal một cách an toàn và tập trung.
 */
export type ModalType =
  | "createServer"
  | "invite"
  | "editServer"
  | "members"
  | "createChannel"
  | "leaveServer"
  | "deleteServer"
  | "deleteChannel"
  | "editChannel"
  | "messageFile"
  | "deleteMessage"
  | "deleteAccount"
  | "newConversation";

/**
 * Định nghĩa các kiểu dữ liệu cơ bản có thể được dùng làm
 * giá trị cho một tham số query trong URL.
 */
export type QueryValue = string | number | boolean | null | undefined;

/**
 * Định nghĩa kiểu cho một object query.
 * Các key là string, và các value phải thuộc kiểu QueryValue.
 */
export type QueryParams = Record<string, QueryValue>;

/**
 * Dữ liệu có thể được truyền vào khi mở một modal.
 * Ví dụ: khi mở modal "editChannel", bạn cần truyền thông tin của server và channel đó.
 */
export interface ModalData {
  server?: Server | FullServer | ServerWithMembersWithProfiles;
  currentMember?: MemberWithProfile;
  channel?: Channel;
  channelType?: ChannelType;
  apiUrl?: string;
  query?: QueryParams;
  onConfirm?: () => void;
}

/**
 * Cấu trúc của Modal Store trong Zustand.
 */
export interface ModalStore {
  type: ModalType | null;
  data: ModalData;
  isOpen: boolean;
  onOpen: (type: ModalType, data?: ModalData) => void;
  onClose: () => void;
}

export type NextApiResponseServerIo = NextApiResponse & {
  socket: Socket & {
    server: HttpServer & {
      io?: SocketIOServer;
    };
  };
};

export interface PaginatedMessagesResponse {
  items: MessageWithMemberWithProfile[];
  nextCursor: string | null;
}

export interface JoinVoiceChannelPayload {
  voiceChannelId: string;
}

export interface UserJoinedPayload {
  socketId: string;
  userId: string;
}

export interface UserLeftPayload {
  socketId: string;
}

export interface WebrtcOfferPayload {
  targetSocketId: string;
  offer: RTCSessionDescriptionInit;
}

export interface WebrtcAnswerPayload {
  targetSocketId: string;
  answer: RTCSessionDescriptionInit;
}

export interface WebrtcIceCandidatePayload {
  targetSocketId: string;
  candidate: RTCIceCandidateInit;
}

export interface IncomingOfferEvent {
  senderSocketId: string;
  offer: RTCSessionDescriptionInit;
}

export interface IncomingAnswerEvent {
  senderSocketId: string;
  answer: RTCSessionDescriptionInit;
}

export interface IncomingIceCandidateEvent {
  senderSocketId: string;
  candidate: RTCIceCandidateInit;
}
