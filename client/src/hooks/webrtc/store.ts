// src/hooks/webrtc/store.ts
import { create } from "zustand";
import { RemoteUserState, VoiceChannelMember, VoiceState, WebRTCErrorType } from "./types";

interface WebRTCStore {
  // Streams
  localStream: MediaStream | null;
  localScreenStream: MediaStream | null;
  localCameraStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  remoteScreenStreams: Record<string, MediaStream>;
  remoteCameraStreams: Record<string, MediaStream>;

  // UI State
  isMuted: boolean;
  isDeafened: boolean;
  isCameraOn: boolean;
  isScreenSharing: boolean;
  selectedAudioDeviceId: string | null;
  selectedVideoDeviceId: string | null;
  
  // Channel Data
  activeChannelId: string | null;
  voiceChannelMembers: Record<string, VoiceChannelMember>;
  remoteUserStates: Record<string, RemoteUserState>;
  speakingUsers: Set<string>;
  channelUsers: Record<string, VoiceState[]>;
  
  // Error Management
  error: WebRTCErrorType;

  // Actions (Setters)
  setLocalStream: (stream: MediaStream | null) => void;
  setLocalScreenStream: (stream: MediaStream | null) => void;
  setLocalCameraStream: (stream: MediaStream | null) => void;
  
  addRemoteStream: (id: string, stream: MediaStream, type: "audio" | "camera" | "screen") => void;
  removeRemoteStream: (id: string) => void;

  setMuted: (isMuted: boolean) => void;
  setDeafened: (isDeafened: boolean) => void;
  setCameraOn: (isOn: boolean) => void;
  setScreenSharing: (isSharing: boolean) => void;
  setSelectedAudioDeviceId: (deviceId: string | null) => void;
  setSelectedVideoDeviceId: (deviceId: string | null) => void;

  setActiveChannelId: (id: string | null) => void;
  setVoiceChannelMembers: (members: Record<string, VoiceChannelMember> | ((prev: Record<string, VoiceChannelMember>) => Record<string, VoiceChannelMember>)) => void;
  setRemoteUserStates: (states: Record<string, RemoteUserState> | ((prev: Record<string, RemoteUserState>) => Record<string, RemoteUserState>)) => void;
  setSpeakingUsers: (users: Set<string>) => void;
  setChannelUsers: (users: Record<string, VoiceState[]> | ((prev: Record<string, VoiceState[]>) => Record<string, VoiceState[]>)) => void;
  
  setError: (error: WebRTCErrorType) => void;
  clearError: () => void;
  resetStore: () => void;
}

export const useWebRTCStore = create<WebRTCStore>((set) => ({
  localStream: null,
  localScreenStream: null,
  localCameraStream: null,
  remoteStreams: {},
  remoteScreenStreams: {},
  remoteCameraStreams: {},

  isMuted: false,
  isDeafened: false,
  isCameraOn: false,
  isScreenSharing: false,
  selectedAudioDeviceId: null,
  selectedVideoDeviceId: null,

  activeChannelId: null,
  voiceChannelMembers: {},
  remoteUserStates: {},
  speakingUsers: new Set(),
  channelUsers: {},
  
  error: null,

  setLocalStream: (stream) => set({ localStream: stream }),
  setLocalScreenStream: (stream) => set({ localScreenStream: stream, isScreenSharing: !!stream }),
  setLocalCameraStream: (stream) => set({ localCameraStream: stream, isCameraOn: !!stream }),
  
  addRemoteStream: (id, stream, type) => set((state) => {
    if (type === "audio") return { remoteStreams: { ...state.remoteStreams, [id]: stream } };
    if (type === "camera") return { remoteCameraStreams: { ...state.remoteCameraStreams, [id]: stream } };
    return { remoteScreenStreams: { ...state.remoteScreenStreams, [id]: stream } };
  }),
  
  removeRemoteStream: (id) => set((state) => {
    const newAudio = { ...state.remoteStreams };
    const newCam = { ...state.remoteCameraStreams };
    const newScreen = { ...state.remoteScreenStreams };
    delete newAudio[id];
    delete newCam[id];
    delete newScreen[id];
    return { remoteStreams: newAudio, remoteCameraStreams: newCam, remoteScreenStreams: newScreen };
  }),

  setMuted: (isMuted) => set({ isMuted }),
  setDeafened: (isDeafened) => set({ isDeafened }),
  setCameraOn: (isCameraOn) => set({ isCameraOn }),
  setScreenSharing: (isScreenSharing) => set({ isScreenSharing }),
  setSelectedAudioDeviceId: (selectedAudioDeviceId) => set({ selectedAudioDeviceId }),
  setSelectedVideoDeviceId: (selectedVideoDeviceId) => set({ selectedVideoDeviceId }),

  setActiveChannelId: (id) => set({ activeChannelId: id }),
  setVoiceChannelMembers: (updater) => set((state) => ({ voiceChannelMembers: typeof updater === "function" ? updater(state.voiceChannelMembers) : updater })),
  setRemoteUserStates: (updater) => set((state) => ({ remoteUserStates: typeof updater === "function" ? updater(state.remoteUserStates) : updater })),
  setSpeakingUsers: (speakingUsers) => set({ speakingUsers }),
  setChannelUsers: (updater) => set((state) => ({ channelUsers: typeof updater === "function" ? updater(state.channelUsers) : updater })),

  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  
  resetStore: () => set((state) => ({
    localStream: null, localScreenStream: null, localCameraStream: null,
    remoteStreams: {}, remoteScreenStreams: {}, remoteCameraStreams: {},
    isCameraOn: false, isScreenSharing: false,
    activeChannelId: null, voiceChannelMembers: {}, remoteUserStates: {},
    speakingUsers: new Set(), error: null,
    channelUsers: state.channelUsers,
  }))
}));
