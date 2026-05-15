// src/hooks/webrtc/types.ts

export type WebRTCErrorType =
  | "DEVICE_PERMISSION_DENIED"
  | "CONNECTION_FAILED"
  | "SIGNALING_ERROR"
  | null;

export interface VoiceChannelMember {
  socketId: string;
  userId: string;
}

export interface RemoteUserState {
  isMuted: boolean;
  isDeafened: boolean;
}

export interface VoiceState {
  userId: string;
  socketId: string;
}
