export interface AudioStreamManager {
  stream: MediaStream | null;
  analyser: AnalyserNode | null;
  audioContext: AudioContext | null;

  requestMicrophone: () => Promise<boolean>;
  stopMicrophone: () => void;
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  getAudioLevel: () => number;
  cleanup: () => void;
}

export async function createAudioStreamManager(): Promise<AudioStreamManager> {
  let stream: MediaStream | null = null;
  let audioContext: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let dataArray: Uint8Array | null = null;

  const manager: AudioStreamManager = {
    stream: null,
    analyser: null,
    audioContext: null,

    requestMicrophone: async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });

        manager.stream = stream;

        audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        manager.audioContext = audioContext;

        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        manager.analyser = analyser;

        const bufferLength = analyser.frequencyBinCount;
        dataArray = new Uint8Array(bufferLength);

        source = audioContext.createMediaStreamSource(stream);
        source.connect(analyser);

        return true;
      } catch (error) {
        console.error('Error requesting microphone:', error);
        return false;
      }
    },

    stopMicrophone: () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        stream = null;
        manager.stream = null;
      }
    },

    setMuted: (muted: boolean) => {
      if (stream) {
        stream.getAudioTracks().forEach((track) => {
          track.enabled = !muted;
        });
      }
    },

    isMuted: () => {
      if (!stream) return true;
      const audioTracks = stream.getAudioTracks();
      return audioTracks.length === 0 || !audioTracks[0].enabled;
    },

    getAudioLevel: () => {
      if (!analyser || !dataArray) return 0;

      analyser.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }

      const average = sum / dataArray.length;
      return average / 255;
    },

    cleanup: () => {
      manager.stopMicrophone();

      if (source) {
        source.disconnect();
        source = null;
      }

      if (audioContext && audioContext.state !== 'closed') {
        audioContext.close();
        audioContext = null;
        manager.audioContext = null;
      }

      analyser = null;
      manager.analyser = null;
      dataArray = null;
    },
  };

  return manager;
}

export class RemoteAudioPlayer {
  private audioElements = new Map<string, HTMLAudioElement>();

  playStream(peerId: string, stream: MediaStream) {
    let audio = this.audioElements.get(peerId);

    if (!audio) {
      audio = new Audio();
      audio.autoplay = true;
      this.audioElements.set(peerId, audio);
    }

    audio.srcObject = stream;
  }

  stopStream(peerId: string) {
    const audio = this.audioElements.get(peerId);
    if (audio) {
      audio.srcObject = null;
      audio.pause();
      this.audioElements.delete(peerId);
    }
  }

  setVolume(peerId: string, volume: number) {
    const audio = this.audioElements.get(peerId);
    if (audio) {
      audio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  stopAll() {
    this.audioElements.forEach((audio, peerId) => {
      this.stopStream(peerId);
    });
    this.audioElements.clear();
  }
}

export function checkWebRTCSupport(): {
  supported: boolean;
  missingFeatures: string[];
} {
  const missingFeatures: string[] = [];

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    missingFeatures.push('getUserMedia');
  }

  if (typeof RTCPeerConnection === 'undefined') {
    missingFeatures.push('RTCPeerConnection');
  }

  if (typeof RTCSessionDescription === 'undefined') {
    missingFeatures.push('RTCSessionDescription');
  }

  if (typeof RTCIceCandidate === 'undefined') {
    missingFeatures.push('RTCIceCandidate');
  }

  return {
    supported: missingFeatures.length === 0,
    missingFeatures,
  };
}