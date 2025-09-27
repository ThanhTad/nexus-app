// types/signaling.ts

/**
 * Payload khi gửi offer WebRTC
 */
export interface WebrtcOfferPayload {
  targetSocketId: string;
  offer: RTCSessionDescriptionInit;
}

/**
 * Payload khi gửi answer WebRTC
 */
export interface WebrtcAnswerPayload {
  targetSocketId: string;
  answer: RTCSessionDescriptionInit;
}

/**
 * Payload khi gửi ICE Candidate
 */
export interface WebrtcIceCandidatePayload {
  targetSocketId: string;
  candidate: RTCIceCandidateInit;
}
