// client/src/components/providers/webrtc-provider.tsx
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useParams } from "next/navigation";
import { useSocket } from "./socket-provider";
import {
  JoinVoiceChannelPayload,
  UserJoinedPayload,
  UserLeftPayload,
  WebrtcOfferPayload,
  WebrtcAnswerPayload,
  WebrtcIceCandidatePayload,
  IncomingOfferEvent,
  IncomingAnswerEvent,
  IncomingIceCandidateEvent,
} from "@/types";
import { audioManager } from "@/lib/audio-manager";
import { SOCKET_EVENTS } from "@/lib/constants";
import { audioMonitor } from "@/lib/audio-monitor";

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export type WebRTCErrorType =
  | "DEVICE_PERMISSION_DENIED"
  | "CONNECTION_FAILED"
  | "SIGNALING_ERROR"
  | null;

interface VoiceChannelMember {
  socketId: string;
  userId: string;
}

interface RemoteUserState {
  isMuted: boolean;
  isDeafened: boolean;
}

interface VoiceState {
  userId: string;
  socketId: string;
}

interface WebRTCContextType {
  joinVoiceChannel: (channelId: string) => Promise<void>;
  leaveVoiceChannel: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;

  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;

  voiceChannelMembers: Record<string, VoiceChannelMember>;
  activeChannelId: string | null;

  isMuted: boolean;
  isDeafened: boolean;

  error: WebRTCErrorType;
  clearError: () => void;

  localScreenStream: MediaStream | null;
  remoteScreenStreams: Record<string, MediaStream>;
  isScreenSharing: boolean;
  startScreenSharing: () => Promise<void>;
  stopScreenSharing: () => void;

  isCameraOn: boolean;
  toggleCamera: () => void;
  localCameraStream: MediaStream | null;
  remoteCameraStreams: Record<string, MediaStream>;

  remoteUserStates: Record<string, RemoteUserState>;
  speakingUsers: Set<string>;
  channelUsers: Record<string, VoiceState[]>;
}

const WebRTCContext = createContext<WebRTCContextType | null>(null);

export const useWebRTC = () => {
  const ctx = useContext(WebRTCContext);
  if (!ctx) throw new Error("useWebRTC must be used within WebRTCProvider");
  return ctx;
};

type PeerConnectionsMap = Record<string, RTCPeerConnection>;
type RemoteAudioMap = Record<string, HTMLAudioElement>;

export const WebRTCProvider = ({ children }: { children: React.ReactNode }) => {
  const { socket } = useSocket();
  const params = useParams();

  // --- STATE ---
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<
    Record<string, MediaStream>
  >({});
  const [voiceChannelMembers, setVoiceChannelMembers] = useState<
    Record<string, VoiceChannelMember>
  >({});

  const [isMuted, setIsMuted] = useState(false);
  const [isDeafened, setIsDeafened] = useState(false);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [error, setError] = useState<WebRTCErrorType>(null);

  // Screen Share & Camera
  const [localScreenStream, setLocalScreenStream] =
    useState<MediaStream | null>(null);
  const [remoteScreenStreams, setRemoteScreenStreams] = useState<
    Record<string, MediaStream>
  >({});
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [localCameraStream, setLocalCameraStream] =
    useState<MediaStream | null>(null);
  const [remoteCameraStreams, setRemoteCameraStreams] = useState<
    Record<string, MediaStream>
  >({});

  // Optimized States
  const [remoteUserStates, setRemoteUserStates] = useState<
    Record<string, RemoteUserState>
  >({});
  const [speakingUsers, setSpeakingUsers] = useState<Set<string>>(new Set());
  const [channelUsers, setChannelUsers] = useState<
    Record<string, VoiceState[]>
  >({});

  // --- REFS ---
  const peerConnectionsRef = useRef<PeerConnectionsMap>({});
  const remoteAudioElementsRef = useRef<RemoteAudioMap>({});
  const screenTrackSendersRef = useRef<Record<string, RTCRtpSender>>({});
  const mountedRef = useRef(true);

  const clearError = useCallback(() => setError(null), []);
  const isScreenSharing = !!localScreenStream;

  useEffect(() => {
    if (!socket || !params?.serverId) return;
    const serverId = params.serverId as string;

    const onServerVoiceStates = (data: Record<string, VoiceState[]>) => {
      setChannelUsers(data);
    };

    const onServerVoiceUpdate = (data: {
      type: "join" | "leave";
      userId: string;
      voiceChannelId: string;
      socketId: string;
    }) => {
      setChannelUsers((prev) => {
        const currentUsers = prev[data.voiceChannelId] || [];
        if (data.type === "join") {
          if (currentUsers.some((u) => u.userId === data.userId)) return prev;
          return {
            ...prev,
            [data.voiceChannelId]: [
              ...currentUsers,
              { userId: data.userId, socketId: data.socketId },
            ],
          };
        } else {
          return {
            ...prev,
            [data.voiceChannelId]: currentUsers.filter(
              (u) => u.userId !== data.userId
            ),
          };
        }
      });
    };

    socket.on(SOCKET_EVENTS.serverVoiceStates, onServerVoiceStates);
    socket.on("server-voice-update", onServerVoiceUpdate);

    socket.emit(SOCKET_EVENTS.getServerVoiceStates, { serverId });

    return () => {
      socket.off(SOCKET_EVENTS.serverVoiceStates, onServerVoiceStates);
      socket.off("server-voice-update", onServerVoiceUpdate);
      setChannelUsers({});
    };
  }, [socket, params?.serverId]);

  useEffect(() => {
    if (localStream && socket && socket.id) {
      if (!isMuted) {
        audioMonitor.addStream(socket.id, localStream);
      } else {
        audioMonitor.removeStream(socket.id);
      }
    }

    Object.entries(remoteStreams).forEach(([id, stream]) => {
      if (!remoteUserStates[id]?.isMuted) {
        audioMonitor.addStream(id, stream);
      } else {
        audioMonitor.removeStream(id);
      }
    });

    const interval = setInterval(() => {
      setSpeakingUsers((prev) => audioMonitor.getSpeakingUsers(prev));
    }, 100);

    return () => clearInterval(interval);
  }, [localStream, remoteStreams, socket, isMuted, remoteUserStates]);

  const cleanupPeer = useCallback((socketId: string) => {
    const pc = peerConnectionsRef.current[socketId];
    if (pc) {
      pc.close();
    }
    delete peerConnectionsRef.current[socketId];
    delete screenTrackSendersRef.current[socketId];

    audioMonitor.removeStream(socketId);

    if (mountedRef.current) {
      setRemoteStreams((prev) => {
        const newState = { ...prev };
        delete newState[socketId];
        return newState;
      });
      setRemoteScreenStreams((prev) => {
        const newState = { ...prev };
        delete newState[socketId];
        return newState;
      });
      setRemoteCameraStreams((prev) => {
        const newState = { ...prev };
        delete newState[socketId];
        return newState;
      });
      setRemoteUserStates((prev) => {
        const newState = { ...prev };
        delete newState[socketId];
        return newState;
      });
    }

    const audioEl = remoteAudioElementsRef.current[socketId];
    if (audioEl) {
      audioEl.pause();
      audioEl.srcObject = null;
      audioEl.remove();
      delete remoteAudioElementsRef.current[socketId];
    }
  }, []);

  const createPeerConnection = useCallback(
    (targetSocketId: string) => {
      const existing = peerConnectionsRef.current[targetSocketId];
      if (existing && existing.connectionState !== "closed") return existing;

      const pc = new RTCPeerConnection(ICE_SERVERS);

      if (localStream) {
        localStream
          .getTracks()
          .forEach((track) => pc.addTrack(track, localStream));
      }
      if (localScreenStream) {
        const screenTrack = localScreenStream.getVideoTracks()[0];
        if (screenTrack) {
          const sender = pc.addTrack(screenTrack, localScreenStream);
          screenTrackSendersRef.current[targetSocketId] = sender;
        }
      }
      if (localCameraStream) {
        const camTrack = localCameraStream.getVideoTracks()[0];
        if (camTrack) pc.addTrack(camTrack, localCameraStream);
      }

      pc.ontrack = (event) => {
        if (!mountedRef.current) return;
        const remote = event.streams[0];
        if (!remote) return;

        if (event.track.kind === "video") {
          if (event.track.label.toLowerCase().includes("screen")) {
            setRemoteScreenStreams((prev) => ({
              ...prev,
              [targetSocketId]: remote,
            }));
          } else {
            setRemoteCameraStreams((prev) => ({
              ...prev,
              [targetSocketId]: remote,
            }));
          }
        } else if (event.track.kind === "audio") {
          setRemoteStreams((prev) => ({ ...prev, [targetSocketId]: remote }));
        }
      };

      pc.onicecandidate = (event) => {
        if (
          event.candidate &&
          socket &&
          mountedRef.current &&
          activeChannelId
        ) {
          const payload: WebrtcIceCandidatePayload = {
            targetSocketId,
            candidate: event.candidate.toJSON(),
          };
          socket.emit(SOCKET_EVENTS.webrtcIceCandidate, payload);
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed") {
          setError("CONNECTION_FAILED");
          pc.restartIce();
        }
        if (
          pc.connectionState === "closed" ||
          pc.connectionState === "disconnected"
        ) {
          cleanupPeer(targetSocketId);
        }
      };

      peerConnectionsRef.current[targetSocketId] = pc;
      return pc;
    },
    [
      localStream,
      localScreenStream,
      localCameraStream,
      socket,
      activeChannelId,
      cleanupPeer,
    ]
  );

  const leaveVoiceChannel = useCallback(() => {
    setActiveChannelId((currentChannelId) => {
      if (socket && currentChannelId) {
        audioManager.play("leave");
        socket.emit(SOCKET_EVENTS.leaveVoiceChannel, {
          voiceChannelId: currentChannelId,
        });
      }

      Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
      peerConnectionsRef.current = {};

      localStream?.getTracks().forEach((t) => t.stop());
      setLocalStream(null);

      localScreenStream?.getTracks().forEach((t) => t.stop());
      setLocalScreenStream(null);
      screenTrackSendersRef.current = {};

      localCameraStream?.getTracks().forEach((t) => t.stop());
      setLocalCameraStream(null);
      setIsCameraOn(false);

      setRemoteStreams({});
      setVoiceChannelMembers({});
      setRemoteScreenStreams({});
      setRemoteCameraStreams({});
      setRemoteUserStates({});
      setSpeakingUsers(new Set());

      Object.values(remoteAudioElementsRef.current).forEach((audio) => {
        audio.pause();
        audio.srcObject = null;
        audio.remove();
      });
      remoteAudioElementsRef.current = {};

      if (socket && socket.id) audioMonitor.removeStream(socket.id);

      return null;
    });
  }, [socket, localStream, localScreenStream, localCameraStream]);

  const leaveVoiceChannelRef = useRef(leaveVoiceChannel);
  useEffect(() => {
    leaveVoiceChannelRef.current = leaveVoiceChannel;
  }, [leaveVoiceChannel]);

  const joinVoiceChannel = useCallback(
    async (channelId: string) => {
      if (activeChannelId) leaveVoiceChannel();
      if (!socket) return;

      await audioManager.initialize();
      audioManager.play("join");

      setActiveChannelId(channelId);
      const payload: JoinVoiceChannelPayload = { voiceChannelId: channelId };
      socket.emit(SOCKET_EVENTS.joinVoiceChannel, payload);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setLocalStream(stream);
        setIsMuted(false);
        setIsDeafened(false);
      } catch (err) {
        console.error("getUserMedia failed", err);
        setError("DEVICE_PERMISSION_DENIED");
      }
    },
    [socket, activeChannelId, leaveVoiceChannel]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const newState = !prev;
      if (socket && activeChannelId) {
        socket.emit(SOCKET_EVENTS.userStateChange, {
          voiceChannelId: activeChannelId,
          isMuted: newState,
          isDeafened: isDeafened,
        });
      }
      return newState;
    });
  }, [socket, activeChannelId, isDeafened]);

  const toggleDeafen = useCallback(() => {
    setIsDeafened((prev) => {
      const newState = !prev;
      const newMutedState = newState ? true : isMuted;

      Object.values(remoteAudioElementsRef.current).forEach((audio) => {
        audio.muted = newState;
      });

      if (newState && !isMuted) setIsMuted(true);

      if (socket && activeChannelId) {
        socket.emit(SOCKET_EVENTS.userStateChange, {
          voiceChannelId: activeChannelId,
          isMuted: newMutedState,
          isDeafened: newState,
        });
      }
      return newState;
    });
  }, [socket, activeChannelId, isMuted]);

  useEffect(() => {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !isMuted;
    });
  }, [localStream, isMuted]);

  const toggleCamera = useCallback(async () => {
    if (isCameraOn) {
      localCameraStream?.getTracks().forEach((t) => t.stop());
      setIsCameraOn(false);
      setLocalCameraStream(null);
      Object.values(peerConnectionsRef.current).forEach((pc) => {
        pc.getSenders().forEach((sender) => {
          if (
            sender.track?.kind === "video" &&
            !sender.track.label.includes("screen")
          ) {
            pc.removeTrack(sender);
          }
        });
      });
    } else {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        setLocalCameraStream(camStream);
        setIsCameraOn(true);
        const camTrack = camStream.getVideoTracks()[0];
        Object.values(peerConnectionsRef.current).forEach((pc) => {
          pc.addTrack(camTrack, camStream);
        });
      } catch (err) {
        console.error("Error starting camera", err);
      }
    }
  }, [isCameraOn, localCameraStream]);

  const stopScreenSharing = useCallback(() => {
    if (!isScreenSharing || !localScreenStream) return;
    localScreenStream.getTracks().forEach((t) => t.stop());
    setLocalScreenStream(null);
    Object.entries(screenTrackSendersRef.current).forEach(
      ([socketId, sender]) => {
        const pc = peerConnectionsRef.current[socketId];
        if (pc) pc.removeTrack(sender);
      }
    );
    screenTrackSendersRef.current = {};
  }, [isScreenSharing, localScreenStream]);

  const startScreenSharing = useCallback(async () => {
    if (isScreenSharing) return;
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      setLocalScreenStream(screenStream);
      const screenTrack = screenStream.getVideoTracks()[0];
      Object.entries(peerConnectionsRef.current).forEach(([socketId, pc]) => {
        const sender = pc.addTrack(screenTrack, screenStream);
        screenTrackSendersRef.current[socketId] = sender;
      });
      screenTrack.onended = () => stopScreenSharing();
    } catch (err) {
      console.error("Error starting screen sharing", err);
    }
  }, [isScreenSharing, stopScreenSharing]);

  useEffect(() => {
    mountedRef.current = true;
    if (!socket)
      return () => {
        mountedRef.current = false;
      };

    const onInitialUsers = ({ users }: { users: Record<string, string> }) => {
      const map: Record<string, VoiceChannelMember> = {};
      Object.entries(users).forEach(([socketId, userId]) => {
        map[socketId] = { socketId, userId };
      });
      setVoiceChannelMembers(map);
      Object.keys(users).forEach((socketId) => {
        if (socketId !== socket.id) createPeerConnection(socketId);
      });
    };

    const onUserJoined = async (payload: UserJoinedPayload) => {
      const { socketId, userId } = payload;
      if (socketId === socket.id || !mountedRef.current) return;

      setVoiceChannelMembers((prev) => ({
        ...prev,
        [socketId]: { socketId, userId },
      }));
      setRemoteUserStates((prev) => ({
        ...prev,
        [socketId]: { isMuted: false, isDeafened: false },
      }));

      const pc = createPeerConnection(socketId);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        const send: WebrtcOfferPayload = {
          targetSocketId: socketId,
          offer: pc.localDescription!.toJSON(),
        };
        socket.emit(SOCKET_EVENTS.webrtcOffer, send);
      } catch (err) {
        console.error("Offer error", err);
        setError("SIGNALING_ERROR");
      }
    };

    const onUserStateUpdated = ({
      socketId,
      isMuted,
      isDeafened,
    }: {
      socketId: string;
      isMuted: boolean;
      isDeafened: boolean;
    }) => {
      setRemoteUserStates((prev) => ({
        ...prev,
        [socketId]: { isMuted, isDeafened },
      }));
    };

    const onOffer = async (payload: IncomingOfferEvent) => {
      const { senderSocketId, offer } = payload;
      if (senderSocketId === socket.id || !mountedRef.current) return;
      const pc = createPeerConnection(senderSocketId);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        const send: WebrtcAnswerPayload = {
          targetSocketId: senderSocketId,
          answer: pc.localDescription!.toJSON(),
        };
        socket.emit(SOCKET_EVENTS.webrtcAnswer, send);
      } catch (err) {
        console.error("Answer error", err);
        setError("SIGNALING_ERROR");
      }
    };

    const onAnswer = async (payload: IncomingAnswerEvent) => {
      const { senderSocketId, answer } = payload;
      const pc = peerConnectionsRef.current[senderSocketId];
      if (pc) await pc.setRemoteDescription(new RTCSessionDescription(answer));
    };

    const onIce = async (payload: IncomingIceCandidateEvent) => {
      const { senderSocketId, candidate } = payload;
      const pc = peerConnectionsRef.current[senderSocketId];
      if (pc && candidate)
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
    };

    const onUserLeft = (payload: UserLeftPayload) => {
      const { socketId } = payload;
      cleanupPeer(socketId);
      setVoiceChannelMembers((prev) => {
        const copy = { ...prev };
        delete copy[socketId];
        return copy;
      });
    };

    const onDisconnect = () => {
      Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
      peerConnectionsRef.current = {};
      setRemoteStreams({});
      setVoiceChannelMembers({});
      setRemoteUserStates({});
      setSpeakingUsers(new Set());
    };

    socket.on(SOCKET_EVENTS.voiceChannelUsers, onInitialUsers);
    socket.on(SOCKET_EVENTS.userJoinedVoice, onUserJoined);
    socket.on(SOCKET_EVENTS.incomingWebrtcOffer, onOffer);
    socket.on(SOCKET_EVENTS.incomingWebrtcAnswer, onAnswer);
    socket.on(SOCKET_EVENTS.incomingWebrtcIceCandidate, onIce);
    socket.on(SOCKET_EVENTS.userLeftVoice, onUserLeft);
    socket.on(SOCKET_EVENTS.userStateUpdated, onUserStateUpdated);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off(SOCKET_EVENTS.voiceChannelUsers, onInitialUsers);
      socket.off(SOCKET_EVENTS.userJoinedVoice, onUserJoined);
      socket.off(SOCKET_EVENTS.incomingWebrtcOffer, onOffer);
      socket.off(SOCKET_EVENTS.incomingWebrtcAnswer, onAnswer);
      socket.off(SOCKET_EVENTS.incomingWebrtcIceCandidate, onIce);
      socket.off(SOCKET_EVENTS.userLeftVoice, onUserLeft);
      socket.off(SOCKET_EVENTS.userStateUpdated, onUserStateUpdated);
      socket.off("disconnect", onDisconnect);
      mountedRef.current = false;
    };
  }, [socket, createPeerConnection, activeChannelId, cleanupPeer]);

  useEffect(() => {
    Object.entries(remoteStreams).forEach(([socketId, stream]) => {
      if (!remoteAudioElementsRef.current[socketId]) {
        const audio = new Audio();
        audio.srcObject = stream;
        audio.autoplay = true;
        audio.muted = isDeafened;
        audio.play().catch((e) => console.error("Audio play failed", e));
        remoteAudioElementsRef.current[socketId] = audio;
      }
    });
  }, [remoteStreams, isDeafened]);

  useEffect(() => {
    Object.values(remoteAudioElementsRef.current).forEach((audio) => {
      audio.muted = isDeafened;
    });
  }, [isDeafened]);

  useEffect(() => {
    const handleBeforeUnload = () => leaveVoiceChannelRef.current();
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      mountedRef.current = false;
      leaveVoiceChannelRef.current();
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  const value: WebRTCContextType = {
    joinVoiceChannel,
    leaveVoiceChannel,
    toggleMute,
    toggleDeafen,
    localStream,
    remoteStreams,
    voiceChannelMembers,
    isMuted,
    isDeafened,
    activeChannelId,
    error,
    clearError,
    localScreenStream,
    remoteScreenStreams,
    isScreenSharing,
    startScreenSharing,
    stopScreenSharing,
    isCameraOn,
    toggleCamera,
    localCameraStream,
    remoteCameraStreams,

    remoteUserStates,
    speakingUsers,
    channelUsers,
  };

  return (
    <WebRTCContext.Provider value={value}>{children}</WebRTCContext.Provider>
  );
};
