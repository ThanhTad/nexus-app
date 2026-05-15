// src/hooks/webrtc/useAudioMonitor.ts
import { useEffect, useRef } from "react";
import { useWebRTCStore } from "./store";
import { audioMonitor } from "@/lib/audio-monitor";
import { Socket } from "socket.io-client";

export const useAudioMonitorHook = (socket: Socket | null) => {
  const store = useWebRTCStore();
  const speakingUsersRef = useRef<Set<string>>(new Set());

  // Đồng bộ Stream vào Monitor
  useEffect(() => {
    if (store.localStream && socket?.id) {
      if (!store.isMuted) audioMonitor.addStream(socket.id, store.localStream);
      else audioMonitor.removeStream(socket.id);
    }

    Object.entries(store.remoteStreams).forEach(([id, stream]) => {
      if (!store.remoteUserStates[id]?.isMuted) audioMonitor.addStream(id, stream);
      else audioMonitor.removeStream(id);
    });
  }, [store.localStream, store.remoteStreams, store.isMuted, store.remoteUserStates, socket?.id]);

  // Interval check (Chỉ update Zustand nếu có sự thay đổi)
  useEffect(() => {
    const interval = setInterval(() => {
      const newSpeaking = audioMonitor.getSpeakingUsers(speakingUsersRef.current);
      
      // So sánh Set (performance optimization)
      if (newSpeaking !== speakingUsersRef.current) {
        speakingUsersRef.current = newSpeaking;
        store.setSpeakingUsers(newSpeaking); // Trigger React render
      }
    }, 100);

    return () => clearInterval(interval);
  }, [store]);
};