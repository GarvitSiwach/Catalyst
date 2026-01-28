import type { VoiceSignalingManager } from './signaling';

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

export interface PeerConnectionManager {
  peerId: string;
  connection: RTCPeerConnection;
  isInitiator: boolean;

  addStream: (stream: MediaStream) => void;
  close: () => void;

  onTrack: ((stream: MediaStream) => void) | null;
  onConnectionStateChange: ((state: RTCPeerConnectionState) => void) | null;
}

export async function createPeerConnection(
  peerId: string,
  isInitiator: boolean,
  signaling: VoiceSignalingManager,
  localStream: MediaStream | null
): Promise<PeerConnectionManager> {
  const connection = new RTCPeerConnection(ICE_SERVERS);

  const manager: PeerConnectionManager = {
    peerId,
    connection,
    isInitiator,
    onTrack: null,
    onConnectionStateChange: null,

    addStream: (stream: MediaStream) => {
      stream.getTracks().forEach((track) => {
        connection.addTrack(track, stream);
      });
    },

    close: () => {
      connection.close();
    },
  };

  if (localStream) {
    manager.addStream(localStream);
  }

  connection.onicecandidate = (event) => {
    if (event.candidate) {
      signaling.sendIceCandidate(peerId, event.candidate.toJSON());
    }
  };

  connection.ontrack = (event) => {
    if (manager.onTrack && event.streams[0]) {
      manager.onTrack(event.streams[0]);
    }
  };

  connection.onconnectionstatechange = () => {
    if (manager.onConnectionStateChange) {
      manager.onConnectionStateChange(connection.connectionState);
    }
  };

  if (isInitiator) {
    try {
      const offer = await connection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false,
      });
      await connection.setLocalDescription(offer);
      await signaling.sendOffer(peerId, offer);
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }

  return manager;
}

export async function handleOffer(
  manager: PeerConnectionManager,
  offer: RTCSessionDescriptionInit,
  signaling: VoiceSignalingManager
) {
  try {
    await manager.connection.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await manager.connection.createAnswer();
    await manager.connection.setLocalDescription(answer);
    await signaling.sendAnswer(manager.peerId, answer);
  } catch (error) {
    console.error('Error handling offer:', error);
  }
}

export async function handleAnswer(
  manager: PeerConnectionManager,
  answer: RTCSessionDescriptionInit
) {
  try {
    await manager.connection.setRemoteDescription(new RTCSessionDescription(answer));
  } catch (error) {
    console.error('Error handling answer:', error);
  }
}

export async function handleIceCandidate(
  manager: PeerConnectionManager,
  candidate: RTCIceCandidateInit
) {
  try {
    await manager.connection.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (error) {
    console.error('Error adding ICE candidate:', error);
  }
}

export class PeerConnectionPool {
  private peers = new Map<string, PeerConnectionManager>();
  private signaling: VoiceSignalingManager;
  private localStream: MediaStream | null = null;

  constructor(signaling: VoiceSignalingManager) {
    this.signaling = signaling;
  }

  setLocalStream(stream: MediaStream) {
    this.localStream = stream;
    this.peers.forEach((peer) => {
      peer.addStream(stream);
    });
  }

  async createPeerConnection(
    peerId: string,
    isInitiator: boolean,
    onTrack: (stream: MediaStream) => void,
    onConnectionStateChange: (state: RTCPeerConnectionState) => void
  ): Promise<PeerConnectionManager> {
    if (this.peers.has(peerId)) {
      const existing = this.peers.get(peerId)!;
      existing.close();
      this.peers.delete(peerId);
    }

    const manager = await createPeerConnection(
      peerId,
      isInitiator,
      this.signaling,
      this.localStream
    );

    manager.onTrack = onTrack;
    manager.onConnectionStateChange = onConnectionStateChange;

    this.peers.set(peerId, manager);
    return manager;
  }

  getPeer(peerId: string): PeerConnectionManager | undefined {
    return this.peers.get(peerId);
  }

  removePeer(peerId: string) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.close();
      this.peers.delete(peerId);
    }
  }

  closeAll() {
    this.peers.forEach((peer) => peer.close());
    this.peers.clear();
  }

  getAllPeerIds(): string[] {
    return Array.from(this.peers.keys());
  }
}