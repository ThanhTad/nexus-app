// client/src/lib/audio-monitor.ts

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

export class AudioMonitor {
  private audioContext: AudioContext | null = null;
  private analysers: Map<string, AnalyserNode> = new Map();
  private sources: Map<string, MediaStreamAudioSourceNode> = new Map();

  private readonly SPEAKING_THRESHOLD = 20;
  private readonly SILENCE_THRESHOLD = 10;

  constructor() {
    if (typeof window !== "undefined") {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioContext = new AudioContextClass();
      }
    }
  }

  addStream(id: string, stream: MediaStream) {
    if (!this.audioContext || stream.getAudioTracks().length === 0) return;

    if (this.analysers.has(id)) return;

    try {
      const source = this.audioContext.createMediaStreamSource(stream);
      const analyser = this.audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5;

      source.connect(analyser);

      this.sources.set(id, source);
      this.analysers.set(id, analyser);
    } catch (error) {
      console.error(`[AudioMonitor] Failed to monitor ${id}`, error);
    }
  }

  removeStream(id: string) {
    const source = this.sources.get(id);
    const analyser = this.analysers.get(id);

    if (source) source.disconnect();
    if (analyser) analyser.disconnect();

    this.sources.delete(id);
    this.analysers.delete(id);
  }

  getSpeakingUsers(currentSpeakingSet: Set<string>): Set<string> {
    const newSpeakingSet = new Set(currentSpeakingSet);
    let hasChanges = false;

    this.analysers.forEach((analyser, id) => {
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const volume = sum / dataArray.length;

      const isCurrentlySpeaking = newSpeakingSet.has(id);

      if (!isCurrentlySpeaking && volume > this.SPEAKING_THRESHOLD) {
        newSpeakingSet.add(id);
        hasChanges = true;
      } else if (isCurrentlySpeaking && volume < this.SILENCE_THRESHOLD) {
        newSpeakingSet.delete(id);
        hasChanges = true;
      }
    });

    return hasChanges ? newSpeakingSet : currentSpeakingSet;
  }
}

export const audioMonitor = new AudioMonitor();
