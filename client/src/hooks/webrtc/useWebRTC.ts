// src/hooks/webrtc/useWebRTC.ts
import { useCallback, useEffect } from "react";
import { useSocket } from "@/components/providers/socket-provider";
import { useWebRTCStore } from "./store";
import { useMediaStream } from "./useMediaStream";
import { usePeerConnection } from "./usePeerConnection";
import { useSignaling } from "./useSignaling";
import { useAudioMonitorHook } from "./useAudioMonitor";
import { audioManager } from "@/lib/audio-manager";
import { SOCKET_EVENTS } from "@/lib/constants";

export const useWebRTC = () => {
  const { socket } = useSocket();
  const store = useWebRTCStore();

  const media = useMediaStream(socket);
  const pc = usePeerConnection(socket);
  
  // Tích hợp signaling và audio monitor
  useSignaling(socket, pc.createPeer, pc.cleanupPeer, pc.peersRef);
  useAudioMonitorHook(socket);

  // Sync state thay đổi cho peer connection
  useEffect(() => {
    pc.syncDeafenedState(store.isDeafened);
  }, [store.isDeafened, pc]);

  const joinVoiceChannel = useCallback(async (channelId: string) => {
    if (useWebRTCStore.getState().activeChannelId === channelId) return;
    if (!socket) return;

    await audioManager.initialize();
    audioManager.play("join");

    await media.startAudio();

    store.setActiveChannelId(channelId);
    socket.emit(SOCKET_EVENTS.joinVoiceChannel, { voiceChannelId: channelId });
    socket.emit(SOCKET_EVENTS.userStateChange, {
      voiceChannelId: channelId,
      isMuted: useWebRTCStore.getState().isMuted,
      isDeafened: useWebRTCStore.getState().isDeafened,
    });
  }, [socket, store, media]);

  const leaveVoiceChannel = useCallback(() => {
    if (!store.activeChannelId) return;
    
    if (socket) {
      audioManager.play("leave");
      socket.emit(SOCKET_EVENTS.leaveVoiceChannel, { voiceChannelId: store.activeChannelId });
    }

    pc.closeAll();
    media.stopAllMedia();
    store.resetStore();

  }, [socket, store, pc, media]);

  // Đóng gói hành động thiết bị để gửi track qua PC
  const toggleCamera = useCallback(() => {
    media.toggleCamera(
      (track, stream) => pc.addTrackToAll(track, stream, "camera"),
      () => pc.removeTrackFromAll("camera")
    );
  }, [media, pc]);

  const toggleScreen = useCallback(() => {
    media.toggleScreen(
      (track, stream) => pc.addTrackToAll(track, stream, "screen"),
      () => pc.removeTrackFromAll("screen")
    );
  }, [media, pc]);

  return {
    ...store, // Cung cấp toàn bộ state
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMute: media.toggleMute,
    toggleDeafen: media.toggleDeafen,
    toggleCamera,
    toggleScreen,
    clearError: store.clearError
  };
};
