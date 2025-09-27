// client/src/lib/audio-manager.ts

type SoundType = "join" | "leave" | "newMessage";

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

class AudioManager {
  private audioContext: AudioContext | null = null;
  private audioBuffers: Map<SoundType, AudioBuffer> = new Map();
  private isInitialized = false;

  public async initialize() {
    if (this.isInitialized || typeof window === "undefined") return;

    try {
      this.audioContext = new (window.AudioContext ||
        window.webkitAudioContext!)();
      await this.preloadSounds();
      this.isInitialized = true;
      console.log("🎵 Audio Manager initialized.");
    } catch (error) {
      console.error("❌ Failed to initialize AudioContext:", error);
    }
  }

  private async preloadSounds() {
    if (!this.audioContext) return;

    const soundsToLoad: { name: SoundType; path: string }[] = [
      { name: "join", path: "/sounds/join.mp3" },
      { name: "leave", path: "/sounds/leave.mp3" },
      { name: "newMessage", path: "/sounds/new-message.mp3" },
    ];

    for (const sound of soundsToLoad) {
      try {
        const response = await fetch(sound.path);
        const arrayBuffer = await response.arrayBuffer();
        const audioBuffer = await this.audioContext.decodeAudioData(
          arrayBuffer
        );
        this.audioBuffers.set(sound.name, audioBuffer);
      } catch (error) {
        console.error(`❌ Failed to load sound: ${sound.name}`, error);
      }
    }
  }

  public async play(sound: SoundType) {
    if (!this.isInitialized || !this.audioContext) {
      console.warn(`⚠️ AudioManager not initialized. Cannot play "${sound}"`);
      return;
    }

    try {
      if (this.audioContext.state === "suspended") {
        await this.audioContext.resume();
      }

      const buffer = this.audioBuffers.get(sound);
      if (!buffer) {
        console.warn(`⚠️ Sound "${sound}" not loaded.`);
        return;
      }

      const source = this.audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(this.audioContext.destination);
      source.start(0);
    } catch (error) {
      console.error(`❌ Failed to play sound: ${sound}`, error);
    }
  }
}

export const audioManager = new AudioManager();
