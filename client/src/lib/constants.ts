export const FIVE_MINUTES_IN_MS = 5 * 60 * 1000;

export const QUERY_KEYS = {
  servers: ["servers"],
  chatMessages: (chatId: string) => ["chat", chatId],
};

export const SOCKET_EVENTS = {
  // Client -> Server
  joinConversation: "joinConversation",
  joinVoiceChannel: "join-voice-channel",
  leaveVoiceChannel: "leave-voice-channel",
  sendMessage: "sendMessage",
  sendDirectMessage: "sendDirectMessage",
  startTyping: "startTyping",
  stopTyping: "stopTyping",
  webrtcOffer: "webrtc-offer",
  webrtcAnswer: "webrtc-answer",
  webrtcIceCandidate: "webrtc-ice-candidate",

  // Server -> Client
  updateOnlineUsers: "updateOnlineUsers",
  userTyping: "userTyping",
  userStoppedTyping: "userStoppedTyping",
  newChannelMessage: (channelId: string) => `chat:${channelId}:messages`,
  updateChannelMessage: (channelId: string) =>
    `chat:${channelId}:messages:update`,
  newDirectMessage: "newDirectMessage",
  updateDirectMessage: (conversationId: string) =>
    `directMessage:update:${conversationId}`,
  voiceChannelUsers: "voice-channel-users",
  userJoinedVoice: "user-joined-voice",
  userLeftVoice: "user-left-voice",
  incomingWebrtcOffer: "webrtc-offer",
  incomingWebrtcAnswer: "webrtc-answer",
  incomingWebrtcIceCandidate: "webrtc-ice-candidate",

  speaking: "speaking",
  userSpeaking: "user-speaking",

  userStateChange: "user-state-change",
  userStateUpdated: "user-state-updated",

  getServerVoiceStates: "get-server-voice-states",
  serverVoiceStates: "server-voice-states",
  serverVoiceUpdate: "server-voice-update",

  getInitialPresence: "getInitialPresence",
  initialOnlineUsers: "initialOnlineUsers",
  userStatusChange: "user_status_change"
};
