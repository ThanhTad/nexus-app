// client/src/components/providers/WebRTCProvider.tsx
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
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

interface WebRTCContextType {
  joinVoiceChannel: (channelId: string) => Promise<void>;
  leaveVoiceChannel: () => void;
  toggleMute: () => void;
  toggleDeafen: () => void;
  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  voiceChannelMembers: Record<string, VoiceChannelMember>;
  isMuted: boolean;
  isDeafened: boolean;
  activeChannelId: string | null;
  error: WebRTCErrorType;
  clearError: () => void;

  // screen share
  localScreenStream: MediaStream | null;
  remoteScreenStreams: Record<string, MediaStream>;
  isScreenSharing: boolean;
  startScreenSharing: () => Promise<void>;
  stopScreenSharing: () => void;

  isCameraOn: boolean;
  toggleCamera: () => void;
  localCameraStream: MediaStream | null;
  remoteCameraStreams: Record<string, MediaStream>;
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

  // screen share
  const [localScreenStream, setLocalScreenStream] =
    useState<MediaStream | null>(null);
  const [remoteScreenStreams, setRemoteScreenStreams] = useState<
    Record<string, MediaStream>
  >({});
  const screenTrackSendersRef = useRef<Record<string, RTCRtpSender>>({});

  const peerConnectionsRef = useRef<PeerConnectionsMap>({});
  const remoteAudioElementsRef = useRef<RemoteAudioMap>({});
  const mountedRef = useRef(true);

  const [isCameraOn, setIsCameraOn] = useState(false);
  const localCameraStream = useRef<MediaStream | null>(null);
  const [remoteCameraStreams, setRemoteCameraStreams] = useState<
    Record<string, MediaStream>
  >({});

  const clearError = useCallback(() => setError(null), []);
  const isScreenSharing = !!localScreenStream;

  // --- cleanup helper ---
  const cleanupPeer = useCallback((socketId: string) => {
    // 1. Đóng và xóa Peer Connection
    const pc = peerConnectionsRef.current[socketId];
    if (pc) {
      // Dừng các transceivers để báo hiệu kết thúc track
      pc.getTransceivers().forEach((transceiver) => {
        if (transceiver.stop) {
          transceiver.stop();
        }
      });
      pc.close();
    }
    delete peerConnectionsRef.current[socketId];
    delete screenTrackSendersRef.current[socketId]; // Dọn dẹp sender của screen share

    // 2. Dọn dẹp các remote streams khỏi state (nếu component còn mounted)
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
        // Đừng quên dọn dẹp camera stream
        const newState = { ...prev };
        delete newState[socketId];
        return newState;
      });
    }

    // 3. Dọn dẹp audio element tương ứng
    const audioEl = remoteAudioElementsRef.current[socketId];
    if (audioEl) {
      audioEl.pause();
      audioEl.srcObject = null;
      audioEl.remove();
      delete remoteAudioElementsRef.current[socketId];
    }
  }, []); // Không có dependency vì chỉ dùng refs và hàm setState

  // --- create PeerConnection ---
  const createPeerConnection = useCallback(
    (targetSocketId: string) => {
      const existing = peerConnectionsRef.current[targetSocketId];
      if (existing && existing.connectionState !== "closed") return existing;

      const pc = new RTCPeerConnection(ICE_SERVERS);

      // add voice tracks
      if (localStream) {
        localStream.getTracks().forEach((track) => {
          pc.addTrack(track, localStream);
        });
      }

      // add screen tracks
      if (localScreenStream) {
        const screenTrack = localScreenStream.getVideoTracks()[0];
        if (screenTrack) {
          const sender = pc.addTrack(screenTrack, localScreenStream);
          screenTrackSendersRef.current[targetSocketId] = sender;
        }
      }

      pc.ontrack = (event) => {
        if (!mountedRef.current) return;
        const remote = event.streams && event.streams[0];
        if (!remote) return;

        if (event.track.kind === "video") {
          // check nếu track này từ screen share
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
          socket.emit("webrtc-ice-candidate", payload);
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        console.log(`Connection state with ${targetSocketId}: ${state}`);

        if (state === "failed") {
          setError("CONNECTION_FAILED");
          pc.restartIce();
        }

        if (state === "closed" || state === "disconnected") {
          cleanupPeer(targetSocketId);
        }
      };

      peerConnectionsRef.current[targetSocketId] = pc;
      return pc;
    },
    [localStream, localScreenStream, socket, activeChannelId, cleanupPeer]
  );

  // --- join voice channel ---
  const joinVoiceChannel = useCallback(
    async (channelId: string) => {
      if (!socket) return;

      await audioManager.initialize();
      audioManager.play("join");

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
        setActiveChannelId(channelId);

        const payload: JoinVoiceChannelPayload = { voiceChannelId: channelId };
        socket.emit("join-voice-channel", payload);
      } catch (err) {
        console.error("getUserMedia failed", err);
        if (
          err instanceof DOMException &&
          (err.name === "NotAllowedError" ||
            err.name === "PermissionDeniedError")
        ) {
          setError("DEVICE_PERMISSION_DENIED");
        }
      }
    },
    [socket]
  );

  // --- leave voice channel ---
  const leaveVoiceChannel = useCallback(() => {
    audioManager.play("leave");
    if (socket && activeChannelId) {
      socket.emit("leave-voice-channel", { voiceChannelId: activeChannelId });
    }

    Object.values(peerConnectionsRef.current).forEach((pc) => {
      try {
        pc.close();
      } catch {}
    });
    peerConnectionsRef.current = {};

    localStream?.getTracks().forEach((t) => t.stop());
    setLocalStream(null);
    setRemoteStreams({});
    setVoiceChannelMembers({});
    setActiveChannelId(null);

    localScreenStream?.getTracks().forEach((t) => t.stop());
    setLocalScreenStream(null);
    setRemoteScreenStreams({});
    screenTrackSendersRef.current = {};

    localCameraStream.current?.getTracks().forEach((t) => t.stop());
    localCameraStream.current = null;
    setIsCameraOn(false);

    Object.values(remoteAudioElementsRef.current).forEach((audio) => {
      audio.pause();
      audio.srcObject = null;
      audio.remove();
    });
    remoteAudioElementsRef.current = {};
  }, [socket, activeChannelId, localStream, localScreenStream]);

  // --- toggle mic ---
  const toggleMute = useCallback(() => {
    if (!localStream) return;
    const newState = !isMuted;
    setIsMuted(newState);

    if (!newState && isDeafened) {
      setIsDeafened(false);
      Object.values(remoteAudioElementsRef.current).forEach(
        (audio) => (audio.muted = false)
      );
    }
  }, [localStream, isMuted, isDeafened]);

  // --- toggle camera ---
  const toggleCamera = useCallback(async () => {
    if (isCameraOn) {
      // tắt camera
      localCameraStream.current?.getTracks().forEach((t) => t.stop());
      setIsCameraOn(false);
      localCameraStream.current = null;

      // gỡ track ra khỏi peer connection
      Object.values(peerConnectionsRef.current).forEach((pc) => {
        pc.getSenders().forEach((sender) => {
          if (sender.track?.kind === "video") {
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
        localCameraStream.current = camStream;
        setIsCameraOn(true);

        const camTrack = camStream.getVideoTracks()[0];
        Object.values(peerConnectionsRef.current).forEach((pc) => {
          pc.addTrack(camTrack, camStream);
        });
      } catch (err) {
        console.error("Error starting camera", err);
      }
    }
  }, [isCameraOn]);

  // --- toggle deafen ---
  const toggleDeafen = useCallback(() => {
    const newState = !isDeafened;
    setIsDeafened(newState);

    Object.values(remoteAudioElementsRef.current).forEach((audio) => {
      audio.muted = newState;
    });

    if (newState && !isMuted) {
      setIsMuted(true);
    }
  }, [isDeafened, isMuted]);

  // --- sync mic track enable state ---
  useEffect(() => {
    if (!localStream) return;
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !isMuted;
    });
  }, [localStream, isMuted]);

  // --- start screen sharing ---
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isScreenSharing]);

  // --- stop screen sharing ---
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

  // --- signaling handlers ---
  useEffect(() => {
    mountedRef.current = true;
    if (!socket)
      return () => {
        mountedRef.current = false;
      };

    const onInitialUsers = ({ users }: { users: VoiceChannelMember[] }) => {
      const map: Record<string, VoiceChannelMember> = {};
      users.forEach((u) => (map[u.socketId] = u));
      setVoiceChannelMembers(map);

      users.forEach((u) => {
        if (u.socketId !== socket.id) createPeerConnection(u.socketId);
      });
    };

    const onUserJoined = async (payload: UserJoinedPayload) => {
      const { socketId, userId } = payload;
      if (socketId === socket.id || !mountedRef.current) return;

      setVoiceChannelMembers((prev) => ({
        ...prev,
        [socketId]: { socketId, userId },
      }));

      const pc = createPeerConnection(socketId);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        const send: WebrtcOfferPayload = {
          targetSocketId: socketId,
          offer: pc.localDescription!.toJSON(),
        };
        socket.emit("webrtc-offer", send);
      } catch (err) {
        console.error("Offer error", err);
        setError("SIGNALING_ERROR");
      }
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
        socket.emit("webrtc-answer", send);
      } catch (err) {
        console.error("Answer error", err);
        setError("SIGNALING_ERROR");
      }
    };

    const onAnswer = async (payload: IncomingAnswerEvent) => {
      const { senderSocketId, answer } = payload;
      const pc = peerConnectionsRef.current[senderSocketId];
      if (!pc) return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (err) {
        console.warn("setRemoteDescription(answer) failed", err);
      }
    };

    const onIce = async (payload: IncomingIceCandidateEvent) => {
      const { senderSocketId, candidate } = payload;
      const pc = peerConnectionsRef.current[senderSocketId];
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.warn("addIceCandidate failed", err);
      }
    };

    const onUserLeft = (payload: UserLeftPayload) => {
      const { socketId } = payload;

      // Dọn dẹp tất cả tài nguyên WebRTC liên quan đến user này
      cleanupPeer(socketId);

      // Cập nhật lại danh sách thành viên
      setVoiceChannelMembers((prev) => {
        const copy = { ...prev };
        delete copy[socketId];
        return copy;
      });
    };

    const onConnect = () => {
      if (activeChannelId) {
        socket.emit("join-voice-channel", { voiceChannelId: activeChannelId });
        Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
        peerConnectionsRef.current = {};
        setRemoteStreams({});
        setRemoteScreenStreams({});
        setVoiceChannelMembers({});
      }
    };

    const onDisconnect = () => {
      Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
      peerConnectionsRef.current = {};
      setRemoteStreams({});
      setRemoteScreenStreams({});
      setVoiceChannelMembers({});
    };

    socket.on("voice-channel-users", onInitialUsers);
    socket.on("user-joined-voice", onUserJoined);
    socket.on("webrtc-offer", onOffer);
    socket.on("webrtc-answer", onAnswer);
    socket.on("webrtc-ice-candidate", onIce);
    socket.on("user-left-voice", onUserLeft);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      socket.off("voice-channel-users", onInitialUsers);
      socket.off("user-joined-voice", onUserJoined);
      socket.off("webrtc-offer", onOffer);
      socket.off("webrtc-answer", onAnswer);
      socket.off("webrtc-ice-candidate", onIce);
      socket.off("user-left-voice", onUserLeft);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      mountedRef.current = false;
    };
  }, [socket, createPeerConnection, activeChannelId, cleanupPeer]);

  // --- manage remote audio elements ---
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

    const currentIds = new Set(Object.keys(remoteStreams));
    Object.entries(remoteAudioElementsRef.current).forEach(
      ([socketId, audio]) => {
        if (!currentIds.has(socketId)) {
          audio.pause();
          audio.srcObject = null;
          audio.remove();
          delete remoteAudioElementsRef.current[socketId];
        }
      }
    );
  }, [remoteStreams, isDeafened]);

  // --- sync deafen ---
  useEffect(() => {
    Object.values(remoteAudioElementsRef.current).forEach((audio) => {
      audio.muted = isDeafened;
    });
  }, [isDeafened]);

  // --- full cleanup on unmount ---
  useEffect(() => {
    return () => {
      mountedRef.current = false;
      leaveVoiceChannel();
    };
  }, [leaveVoiceChannel]);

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
    localCameraStream: localCameraStream.current,
    remoteCameraStreams,
  };

  return (
    <WebRTCContext.Provider value={value}>{children}</WebRTCContext.Provider>
  );
};
