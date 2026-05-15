// src/hooks/webrtc/usePeerConnection.ts
import { useRef, useCallback } from "react";
import { Socket } from "socket.io-client";
import { useWebRTCStore } from "./store";
import { SOCKET_EVENTS } from "@/lib/constants";
import { audioMonitor } from "@/lib/audio-monitor";

const ICE_SERVERS: RTCConfiguration = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

export const usePeerConnection = (socket: Socket | null) => {
  const store = useWebRTCStore();
  const peersRef = useRef<Record<string, RTCPeerConnection>>({});
  const audioElementsRef = useRef<Record<string, HTMLAudioElement>>({});
  const screenSendersRef = useRef<Record<string, RTCRtpSender>>({});
  const cameraSendersRef = useRef<Record<string, RTCRtpSender>>({});

  const cleanupPeer = useCallback((socketId: string) => {
    const pc = peersRef.current[socketId];
    if (pc) pc.close();
    
    delete peersRef.current[socketId];
    delete screenSendersRef.current[socketId];
    delete cameraSendersRef.current[socketId];

    audioMonitor.removeStream(socketId);
    store.removeRemoteStream(socketId);
    
    store.setVoiceChannelMembers((prev) => {
      const copy = { ...prev };
      delete copy[socketId];
      return copy;
    });

    store.setRemoteUserStates((prev) => {
      const copy = { ...prev };
      delete copy[socketId];
      return copy;
    });

    const audioEl = audioElementsRef.current[socketId];
    if (audioEl) {
      audioEl.pause();
      audioEl.srcObject = null;
      audioEl.remove();
      delete audioElementsRef.current[socketId];
    }
  }, [store]);

  const createPeer = useCallback((targetSocketId: string) => {
    if (peersRef.current[targetSocketId]) return peersRef.current[targetSocketId];

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peersRef.current[targetSocketId] = pc;

    // Add existing local tracks
    const state = useWebRTCStore.getState();
    if (state.localStream) {
      state.localStream.getTracks().forEach(t => pc.addTrack(t, state.localStream!));
    }
    if (state.localScreenStream) {
      const track = state.localScreenStream.getVideoTracks()[0];
      if (track) screenSendersRef.current[targetSocketId] = pc.addTrack(track, state.localScreenStream);
    }
    if (state.localCameraStream) {
      const track = state.localCameraStream.getVideoTracks()[0];
      if (track) cameraSendersRef.current[targetSocketId] = pc.addTrack(track, state.localCameraStream);
    }

    pc.ontrack = (event) => {
      const remoteStream = event.streams[0];
      if (!remoteStream) return;

      if (event.track.kind === "video") {
        const label = event.track.label.toLowerCase();
        const settings = event.track.getSettings();
        const displaySurface =
          "displaySurface" in settings ? settings.displaySurface : undefined;
        const type =
          event.track.contentHint === "detail" ||
          displaySurface ||
          label.includes("screen") ||
          label.includes("display")
            ? "screen"
            : "camera";
        useWebRTCStore.getState().addRemoteStream(targetSocketId, remoteStream, type);
      } else if (event.track.kind === "audio") {
        useWebRTCStore.getState().addRemoteStream(targetSocketId, remoteStream, "audio");
        
        // Auto play audio via hidden HTMLAudioElement
        if (!audioElementsRef.current[targetSocketId]) {
          const audio = new Audio();
          audio.srcObject = remoteStream;
          audio.autoplay = true;
          // Apply current deafened state immediately
          audio.muted = useWebRTCStore.getState().isDeafened; 
          audio.play().catch(e => console.error("Auto-play blocked", e));
          audioElementsRef.current[targetSocketId] = audio;
        }
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket && useWebRTCStore.getState().activeChannelId) {
        socket.emit(SOCKET_EVENTS.webrtcIceCandidate, {
          targetSocketId,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") {
        store.setError("CONNECTION_FAILED");
        pc.restartIce();
      }
      if (pc.connectionState === "closed" || pc.connectionState === "disconnected") {
        cleanupPeer(targetSocketId);
      }
    };

    return pc;
  }, [socket, cleanupPeer, store]);

  // Sync deafened state to physical audio elements
  const syncDeafenedState = useCallback((isDeafened: boolean) => {
    Object.values(audioElementsRef.current).forEach(audio => {
      audio.muted = isDeafened;
    });
  }, []);

  const renegotiatePeer = useCallback(async (targetSocketId: string, pc: RTCPeerConnection) => {
    if (!socket || pc.signalingState !== "stable") return;

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      if (!pc.localDescription) return;

      socket.emit(SOCKET_EVENTS.webrtcOffer, {
        targetSocketId,
        offer: pc.localDescription.toJSON(),
      });
    } catch (error) {
      console.error("Failed to renegotiate peer connection", error);
      store.setError("SIGNALING_ERROR");
    }
  }, [socket, store]);

  // Broadcast track changes to existing peers dynamically
  const addTrackToAll = useCallback((track: MediaStreamTrack, stream: MediaStream, type: "camera" | "screen") => {
    if (type === "screen") {
      track.contentHint = "detail";
    }
    if (type === "camera") {
      track.contentHint = "motion";
    }

    Object.entries(peersRef.current).forEach(([id, pc]) => {
      const sender = pc.addTrack(track, stream);
      if (type === "camera") cameraSendersRef.current[id] = sender;
      else screenSendersRef.current[id] = sender;
      void renegotiatePeer(id, pc);
    });
  }, [renegotiatePeer]);

  const removeTrackFromAll = useCallback((type: "camera" | "screen") => {
    const sendersMap = type === "camera" ? cameraSendersRef.current : screenSendersRef.current;
    Object.entries(sendersMap).forEach(([id, sender]) => {
      const pc = peersRef.current[id];
      if (pc) {
        pc.removeTrack(sender);
        void renegotiatePeer(id, pc);
      }
    });
    if (type === "camera") cameraSendersRef.current = {};
    else screenSendersRef.current = {};
  }, [renegotiatePeer]);

  const closeAll = useCallback(() => {
    Object.keys(peersRef.current).forEach(id => cleanupPeer(id));
  }, [cleanupPeer]);

  return { createPeer, cleanupPeer, closeAll, syncDeafenedState, addTrackToAll, removeTrackFromAll, peersRef };
};
