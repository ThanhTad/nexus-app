// src/hooks/webrtc/useMediaStream.ts
import { useCallback, useEffect } from "react";
import { useWebRTCStore } from "./store";
import { Socket } from "socket.io-client";
import { SOCKET_EVENTS } from "@/lib/constants";

export const useMediaStream = (socket: Socket | null) => {
  const store = useWebRTCStore();

  const startAudio = useCallback(async () => {
    try {
      const state = useWebRTCStore.getState();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: state.selectedAudioDeviceId
          ? { deviceId: { exact: state.selectedAudioDeviceId } }
          : true,
        video: false,
      });
      stream.getAudioTracks().forEach((track) => {
        track.enabled = !state.isMuted;
      });
      store.setLocalStream(stream);
      return stream;
    } catch (err) {
      console.error("Audio permission denied", err);
      store.setError("DEVICE_PERMISSION_DENIED");
      return null;
    }
  }, [store]);

  const toggleMute = useCallback(() => {
    const newMuted = !store.isMuted;
    if (store.localStream) {
      store.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !newMuted;
      });
    }
    store.setMuted(newMuted);

    if (socket && store.activeChannelId) {
      socket.emit(SOCKET_EVENTS.userStateChange, {
        voiceChannelId: store.activeChannelId,
        isMuted: newMuted,
        isDeafened: store.isDeafened,
      });
    }
  }, [store, socket]);

  const toggleDeafen = useCallback(() => {
    const newDeafened = !store.isDeafened;
    const newMuted = newDeafened ? true : store.isMuted; // Deafen auto mutes

    // Cập nhật track âm thanh của chính mình
    if (store.localStream) {
      store.localStream.getAudioTracks().forEach(t => t.enabled = !newMuted);
    }

    store.setDeafened(newDeafened);
    store.setMuted(newMuted);

    if (socket && store.activeChannelId) {
      socket.emit(SOCKET_EVENTS.userStateChange, {
        voiceChannelId: store.activeChannelId,
        isMuted: newMuted,
        isDeafened: newDeafened,
      });
    }
  }, [store, socket]);

  const toggleCamera = useCallback(async (onTrackAdded?: (track: MediaStreamTrack, stream: MediaStream) => void, onTrackRemoved?: () => void) => {
    if (store.isCameraOn) {
      store.localCameraStream?.getTracks().forEach((t) => t.stop());
      store.setLocalCameraStream(null);
      if (onTrackRemoved) onTrackRemoved();
    } else {
      try {
        const state = useWebRTCStore.getState();
        const stream = await navigator.mediaDevices.getUserMedia({
          video: state.selectedVideoDeviceId
            ? { deviceId: { exact: state.selectedVideoDeviceId } }
            : true,
          audio: false,
        });
        store.setLocalCameraStream(stream);
        if (onTrackAdded) onTrackAdded(stream.getVideoTracks()[0], stream);
      } catch (err) {
        console.error("Camera error", err);
      }
    }
  }, [store]);

  const toggleScreen = useCallback(async (onTrackAdded?: (track: MediaStreamTrack, stream: MediaStream) => void, onTrackRemoved?: () => void) => {
    if (store.isScreenSharing) {
      store.localScreenStream?.getTracks().forEach((t) => t.stop());
      store.setLocalScreenStream(null);
      if (onTrackRemoved) onTrackRemoved();
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        store.setLocalScreenStream(stream);

        const track = stream.getVideoTracks()[0];
        track.onended = () => {
          store.setLocalScreenStream(null);
          if (onTrackRemoved) onTrackRemoved();
        };

        if (onTrackAdded) onTrackAdded(track, stream);
      } catch (err) {
        console.error("Screen share error", err);
      }
    }
  }, [store]);

  const stopAllMedia = useCallback(() => {
    const state = useWebRTCStore.getState();
    state.localStream?.getTracks().forEach(t => t.stop());
    state.localCameraStream?.getTracks().forEach(t => t.stop());
    state.localScreenStream?.getTracks().forEach(t => t.stop());

    state.setLocalStream(null);
    state.setLocalCameraStream(null);
    state.setLocalScreenStream(null);
  }, []);

  useEffect(() => {
    return () => {
      const state = useWebRTCStore.getState();
      state.localStream?.getTracks().forEach(t => t.stop());
      state.localCameraStream?.getTracks().forEach(t => t.stop());
      state.localScreenStream?.getTracks().forEach(t => t.stop());

      state.setLocalStream(null);
      state.setLocalCameraStream(null);
      state.setLocalScreenStream(null);
    };
  }, []);

  return { startAudio, toggleMute, toggleDeafen, toggleCamera, toggleScreen, stopAllMedia };
};
