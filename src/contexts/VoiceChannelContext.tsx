import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { createVoiceSignalingManager, type VoiceSignalingManager, type SignalingMessage } from '../lib/webrtc/signaling';
import { PeerConnectionPool, handleOffer, handleAnswer, handleIceCandidate } from '../lib/webrtc/peerConnection';
import { createAudioStreamManager, RemoteAudioPlayer, checkWebRTCSupport, type AudioStreamManager } from '../lib/webrtc/audioStream';
import {
  getOrCreateVoiceSession,
  joinVoiceSession,
  leaveVoiceSession,
  updateParticipantStatus,
  getActiveVoiceParticipants,
  subscribeToVoiceParticipants,
  type VoiceParticipant,
} from '../lib/voice';

interface VoiceChannelState {
  isConnected: boolean;
  isMuted: boolean;
  participants: VoiceParticipant[];
  audioLevel: number;
  connectionError: string | null;
  isSupported: boolean;
  missingFeatures: string[];
}

interface VoiceChannelActions {
  joinVoice: (channelId: string, userId: string, username: string) => Promise<boolean>;
  leaveVoice: () => Promise<void>;
  toggleMute: () => void;
  getParticipantAudioLevel: (userId: string) => number;
}

type VoiceChannelContextType = VoiceChannelState & VoiceChannelActions;

const VoiceChannelContext = createContext<VoiceChannelContextType | undefined>(undefined);

export function VoiceChannelProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [participants, setParticipants] = useState<VoiceParticipant[]>([]);
  const [audioLevel, setAudioLevel] = useState(0);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const signalingRef = useRef<VoiceSignalingManager | null>(null);
  const peerPoolRef = useRef<PeerConnectionPool | null>(null);
  const audioManagerRef = useRef<AudioStreamManager | null>(null);
  const remotePlayerRef = useRef<RemoteAudioPlayer | null>(null);
  const participantIdRef = useRef<string | null>(null);
  const channelIdRef = useRef<string | null>(null);
  const audioLevelIntervalRef = useRef<number | null>(null);

  const support = checkWebRTCSupport();

  const cleanupVoiceResources = useCallback(async () => {
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }

    if (remotePlayerRef.current) {
      remotePlayerRef.current.stopAll();
      remotePlayerRef.current = null;
    }

    if (peerPoolRef.current) {
      peerPoolRef.current.closeAll();
      peerPoolRef.current = null;
    }

    if (signalingRef.current) {
      await signalingRef.current.cleanup();
      signalingRef.current = null;
    }

    if (audioManagerRef.current) {
      audioManagerRef.current.cleanup();
      audioManagerRef.current = null;
    }

    if (participantIdRef.current) {
      await leaveVoiceSession(participantIdRef.current);
      participantIdRef.current = null;
    }

    channelIdRef.current = null;
  }, []);

  const handleSignalingMessage = useCallback((message: SignalingMessage) => {
    const peerPool = peerPoolRef.current;
    if (!peerPool) return;

    switch (message.type) {
      case 'offer':
        {
          const peer = peerPool.getPeer(message.fromUserId);
          if (peer) {
            handleOffer(peer, message.payload, signalingRef.current!);
          }
        }
        break;

      case 'answer':
        {
          const peer = peerPool.getPeer(message.fromUserId);
          if (peer) {
            handleAnswer(peer, message.payload);
          }
        }
        break;

      case 'ice-candidate':
        {
          const peer = peerPool.getPeer(message.fromUserId);
          if (peer) {
            handleIceCandidate(peer, message.payload);
          }
        }
        break;

      case 'user-joined':
        break;

      case 'user-left':
        peerPool.removePeer(message.fromUserId);
        remotePlayerRef.current?.stopStream(message.fromUserId);
        break;

      case 'mute-status':
        setParticipants((prev) =>
          prev.map((p) =>
            p.user_id === message.fromUserId
              ? { ...p, is_muted: message.payload.isMuted }
              : p
          )
        );
        break;

      case 'speaking-status':
        setParticipants((prev) =>
          prev.map((p) =>
            p.user_id === message.fromUserId
              ? { ...p, is_speaking: message.payload.isSpeaking }
              : p
          )
        );
        break;
    }
  }, []);

  const setupPeerConnection = useCallback(
    async (peerId: string, isInitiator: boolean) => {
      const peerPool = peerPoolRef.current;
      const remotePlayer = remotePlayerRef.current;
      if (!peerPool || !remotePlayer) return;

      await peerPool.createPeerConnection(
        peerId,
        isInitiator,
        (stream) => {
          remotePlayer.playStream(peerId, stream);
        },
        (state) => {
          if (participantIdRef.current) {
            updateParticipantStatus(participantIdRef.current, {
              connection_status: state,
            });
          }
        }
      );
    },
    []
  );

  const handlePresenceChange = useCallback(
    async (joins: any[], leaves: any[]) => {
      const peerPool = peerPoolRef.current;
      const signaling = signalingRef.current;
      if (!peerPool || !signaling) return;

      for (const user of joins) {
        if (user.userId && user.userId !== signaling.userId) {
          await setupPeerConnection(user.userId, signaling.userId > user.userId);
        }
      }

      for (const user of leaves) {
        if (user.userId) {
          peerPool.removePeer(user.userId);
          remotePlayerRef.current?.stopStream(user.userId);
        }
      }
    },
    [setupPeerConnection]
  );

  const joinVoice = useCallback(
    async (channelId: string, userId: string, username: string): Promise<boolean> => {
      if (!support.supported) {
        setConnectionError(`WebRTC not supported: ${support.missingFeatures.join(', ')}`);
        return false;
      }

      try {
        setConnectionError(null);
        channelIdRef.current = channelId;

        const audioManager = await createAudioStreamManager();
        audioManagerRef.current = audioManager;

        const hasPermission = await audioManager.requestMicrophone();
        if (!hasPermission) {
          setConnectionError('Microphone permission denied');
          return false;
        }

        const sessionId = await getOrCreateVoiceSession(channelId);
        if (!sessionId) {
          setConnectionError('Failed to create voice session');
          return false;
        }

        const participantId = await joinVoiceSession(sessionId, channelId, userId);
        if (!participantId) {
          setConnectionError('Failed to join voice session');
          return false;
        }
        participantIdRef.current = participantId;

        const signaling = await createVoiceSignalingManager(channelId, userId, username);
        signalingRef.current = signaling;

        const peerPool = new PeerConnectionPool(signaling);
        peerPoolRef.current = peerPool;

        if (audioManager.stream) {
          peerPool.setLocalStream(audioManager.stream);
        }

        remotePlayerRef.current = new RemoteAudioPlayer();

        signaling.onMessage(handleSignalingMessage);
        signaling.onPresenceChange(handlePresenceChange);

        await signaling.broadcastUserJoined();

        const existingParticipants = await getActiveVoiceParticipants(channelId);
        setParticipants(existingParticipants);

        for (const participant of existingParticipants) {
          if (participant.user_id !== userId) {
            await setupPeerConnection(participant.user_id, userId > participant.user_id);
          }
        }

        const subscription = subscribeToVoiceParticipants(channelId, setParticipants);

        audioLevelIntervalRef.current = window.setInterval(() => {
          const level = audioManager.getAudioLevel();
          setAudioLevel(level);

          if (participantId) {
            const isSpeaking = level > 0.1;
            updateParticipantStatus(participantId, { is_speaking: isSpeaking });
            signaling.broadcastSpeakingStatus(isSpeaking);
          }
        }, 100);

        setIsConnected(true);
        return true;
      } catch (error) {
        console.error('Error joining voice:', error);
        setConnectionError('Failed to join voice channel');
        await cleanupVoiceResources();
        return false;
      }
    },
    [support, handleSignalingMessage, handlePresenceChange, setupPeerConnection, cleanupVoiceResources]
  );

  const leaveVoice = useCallback(async () => {
    if (signalingRef.current) {
      await signalingRef.current.broadcastUserLeft();
    }

    await cleanupVoiceResources();

    setIsConnected(false);
    setIsMuted(false);
    setParticipants([]);
    setAudioLevel(0);
  }, [cleanupVoiceResources]);

  const toggleMute = useCallback(() => {
    const audioManager = audioManagerRef.current;
    const signaling = signalingRef.current;
    const participantId = participantIdRef.current;

    if (!audioManager || !signaling) return;

    const newMutedState = !isMuted;
    audioManager.setMuted(newMutedState);
    setIsMuted(newMutedState);

    if (participantId) {
      updateParticipantStatus(participantId, { is_muted: newMutedState });
    }

    signaling.broadcastMuteStatus(newMutedState);
  }, [isMuted]);

  const getParticipantAudioLevel = useCallback((userId: string): number => {
    return 0;
  }, []);

  useEffect(() => {
    return () => {
      cleanupVoiceResources();
    };
  }, [cleanupVoiceResources]);

  const value: VoiceChannelContextType = {
    isConnected,
    isMuted,
    participants,
    audioLevel,
    connectionError,
    isSupported: support.supported,
    missingFeatures: support.missingFeatures,
    joinVoice,
    leaveVoice,
    toggleMute,
    getParticipantAudioLevel,
  };

  return (
    <VoiceChannelContext.Provider value={value}>
      {children}
    </VoiceChannelContext.Provider>
  );
}

export function useVoiceChannel() {
  const context = useContext(VoiceChannelContext);
  if (context === undefined) {
    throw new Error('useVoiceChannel must be used within a VoiceChannelProvider');
  }
  return context;
}