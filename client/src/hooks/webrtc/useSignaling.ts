// src/hooks/webrtc/useSignaling.ts
import { useEffect } from "react";
import { Socket } from "socket.io-client";
import { useWebRTCStore } from "./store";
import { SOCKET_EVENTS } from "@/lib/constants";
import {
  IncomingAnswerEvent,
  IncomingIceCandidateEvent,
  IncomingOfferEvent,
  UserJoinedPayload,
  UserLeftPayload,
} from "@/types";
import { VoiceChannelMember } from "./types";

export const useSignaling = (
  socket: Socket | null,
  createPeer: (id: string) => RTCPeerConnection,
  cleanupPeer: (id: string) => void,
  peersRef: React.MutableRefObject<Record<string, RTCPeerConnection>>,
) => {
  const store = useWebRTCStore();

  useEffect(() => {
    if (!socket) return;

    const onInitialUsers = ({ users }: { users: Record<string, string> }) => {
      const map: Record<string, VoiceChannelMember> = {};
      Object.entries(users).forEach(([userId, socketId]) => {
        map[socketId] = { socketId, userId };
      });
      store.setVoiceChannelMembers(map);

      Object.values(users).forEach((socketId) => {
        if (socketId !== socket.id) createPeer(socketId);
      });
    };

    const onUserJoined = async (payload: UserJoinedPayload) => {
      if (payload.socketId === socket.id) return;

      store.setVoiceChannelMembers((prev) => ({
        ...prev,
        [payload.socketId]: payload,
      }));
      store.setRemoteUserStates((prev) => ({
        ...prev,
        [payload.socketId]: { isMuted: false, isDeafened: false },
      }));

      const pc = createPeer(payload.socketId);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit(SOCKET_EVENTS.webrtcOffer, {
          targetSocketId: payload.socketId,
          offer: pc.localDescription!.toJSON(),
        });
      } catch (err) {
        store.setError("SIGNALING_ERROR");
        cleanupPeer(payload.socketId);
      }
    };

    const onOffer = async (payload: IncomingOfferEvent) => {
      if (payload.senderSocketId === socket.id) return;

      const pc = createPeer(payload.senderSocketId);
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(payload.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit(SOCKET_EVENTS.webrtcAnswer, {
          targetSocketId: payload.senderSocketId,
          answer: pc.localDescription!.toJSON(),
        });
      } catch (err) {
        store.setError("SIGNALING_ERROR");
        cleanupPeer(payload.senderSocketId);
      }
    };

    const onAnswer = async (payload: IncomingAnswerEvent) => {
      const pc = peersRef.current[payload.senderSocketId];
      if (pc)
        await pc.setRemoteDescription(
          new RTCSessionDescription(payload.answer),
        );
    };

    const onIce = async (payload: IncomingIceCandidateEvent) => {
      const pc = peersRef.current[payload.senderSocketId];
      if (pc && payload.candidate)
        await pc.addIceCandidate(new RTCIceCandidate(payload.candidate));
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
      store.setRemoteUserStates((prev) => ({
        ...prev,
        [socketId]: { isMuted, isDeafened },
      }));
    };

    const onUserLeft = (payload: UserLeftPayload) =>
      cleanupPeer(payload.socketId);

    const onServerVoiceStates = (payload: Record<string, { userId: string; socketId: string }[]>) => {
      store.setChannelUsers(payload);
    };

    const onServerVoiceUpdate = (payload: { type: "join" | "leave"; userId: string; voiceChannelId: string; socketId: string }) => {
      store.setChannelUsers((prev) => {
        const channelUsers = prev[payload.voiceChannelId] || [];
        if (payload.type === "join") {
          if (useWebRTCStore.getState().activeChannelId === payload.voiceChannelId) {
            store.setVoiceChannelMembers((members) => ({
              ...members,
              [payload.socketId]: {
                userId: payload.userId,
                socketId: payload.socketId,
              },
            }));
          }

          return {
            ...prev,
            [payload.voiceChannelId]: [
              ...channelUsers.filter((u) => u.socketId !== payload.socketId),
              { userId: payload.userId, socketId: payload.socketId },
            ],
          };
        } else {
          if (useWebRTCStore.getState().activeChannelId === payload.voiceChannelId) {
            store.setVoiceChannelMembers((members) => {
              const next = { ...members };
              delete next[payload.socketId];
              return next;
            });
          }

          return {
            ...prev,
            [payload.voiceChannelId]: channelUsers.filter((u) => u.socketId !== payload.socketId),
          };
        }
      });
    };

    socket.on(SOCKET_EVENTS.voiceChannelUsers, onInitialUsers);
    socket.on(SOCKET_EVENTS.userJoinedVoice, onUserJoined);
    socket.on(SOCKET_EVENTS.incomingWebrtcOffer, onOffer);
    socket.on(SOCKET_EVENTS.incomingWebrtcAnswer, onAnswer);
    socket.on(SOCKET_EVENTS.incomingWebrtcIceCandidate, onIce);
    socket.on(SOCKET_EVENTS.userLeftVoice, onUserLeft);
    socket.on(SOCKET_EVENTS.userStateUpdated, onUserStateUpdated);
    socket.on(SOCKET_EVENTS.serverVoiceStates, onServerVoiceStates);
    socket.on(SOCKET_EVENTS.serverVoiceUpdate, onServerVoiceUpdate);

    return () => {
      socket.off(SOCKET_EVENTS.voiceChannelUsers, onInitialUsers);
      socket.off(SOCKET_EVENTS.userJoinedVoice, onUserJoined);
      socket.off(SOCKET_EVENTS.incomingWebrtcOffer, onOffer);
      socket.off(SOCKET_EVENTS.incomingWebrtcAnswer, onAnswer);
      socket.off(SOCKET_EVENTS.incomingWebrtcIceCandidate, onIce);
      socket.off(SOCKET_EVENTS.userLeftVoice, onUserLeft);
      socket.off(SOCKET_EVENTS.userStateUpdated, onUserStateUpdated);
      socket.off(SOCKET_EVENTS.serverVoiceStates, onServerVoiceStates);
      socket.off(SOCKET_EVENTS.serverVoiceUpdate, onServerVoiceUpdate);
    };
  }, [socket, createPeer, cleanupPeer, store, peersRef]);
};
