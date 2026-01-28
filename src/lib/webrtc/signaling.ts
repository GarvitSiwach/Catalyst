import { supabase } from '../supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';

export type SignalingMessageType =
  | 'offer'
  | 'answer'
  | 'ice-candidate'
  | 'user-joined'
  | 'user-left'
  | 'mute-status'
  | 'speaking-status';

export interface SignalingMessage {
  type: SignalingMessageType;
  fromUserId: string;
  toUserId?: string;
  payload: any;
  timestamp: number;
}

export interface VoiceSignalingManager {
  channel: RealtimeChannel;
  channelId: string;
  userId: string;

  sendOffer: (toUserId: string, offer: RTCSessionDescriptionInit) => Promise<void>;
  sendAnswer: (toUserId: string, answer: RTCSessionDescriptionInit) => Promise<void>;
  sendIceCandidate: (toUserId: string, candidate: RTCIceCandidateInit) => Promise<void>;
  broadcastUserJoined: () => Promise<void>;
  broadcastUserLeft: () => Promise<void>;
  broadcastMuteStatus: (isMuted: boolean) => Promise<void>;
  broadcastSpeakingStatus: (isSpeaking: boolean) => Promise<void>;

  onMessage: (callback: (message: SignalingMessage) => void) => void;
  onPresenceChange: (callback: (joins: any[], leaves: any[]) => void) => void;

  cleanup: () => Promise<void>;
}

export async function createVoiceSignalingManager(
  channelId: string,
  userId: string,
  username: string
): Promise<VoiceSignalingManager> {
  const realtimeChannelName = `voice:${channelId}`;

  const channel = supabase.channel(realtimeChannelName, {
    config: {
      presence: {
        key: userId,
      },
    },
  });

  let messageCallback: ((message: SignalingMessage) => void) | null = null;
  let presenceCallback: ((joins: any[], leaves: any[]) => void) | null = null;

  channel
    .on('broadcast', { event: 'signaling' }, (payload) => {
      if (messageCallback && payload.payload) {
        const message = payload.payload as SignalingMessage;
        if (message.toUserId === userId || !message.toUserId) {
          messageCallback(message);
        }
      }
    })
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      if (presenceCallback) {
        const allUsers = Object.keys(state);
        presenceCallback(allUsers.map(id => ({ userId: id })), []);
      }
    })
    .on('presence', { event: 'join' }, ({ key, newPresences }) => {
      if (presenceCallback) {
        presenceCallback(newPresences, []);
      }
    })
    .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
      if (presenceCallback) {
        presenceCallback([], leftPresences);
      }
    });

  await channel.subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      await channel.track({
        userId,
        username,
        online_at: new Date().toISOString(),
      });
    }
  });

  const sendSignalingMessage = async (message: Omit<SignalingMessage, 'timestamp'>) => {
    await channel.send({
      type: 'broadcast',
      event: 'signaling',
      payload: {
        ...message,
        timestamp: Date.now(),
      },
    });
  };

  return {
    channel,
    channelId,
    userId,

    sendOffer: async (toUserId: string, offer: RTCSessionDescriptionInit) => {
      await sendSignalingMessage({
        type: 'offer',
        fromUserId: userId,
        toUserId,
        payload: offer,
      });
    },

    sendAnswer: async (toUserId: string, answer: RTCSessionDescriptionInit) => {
      await sendSignalingMessage({
        type: 'answer',
        fromUserId: userId,
        toUserId,
        payload: answer,
      });
    },

    sendIceCandidate: async (toUserId: string, candidate: RTCIceCandidateInit) => {
      await sendSignalingMessage({
        type: 'ice-candidate',
        fromUserId: userId,
        toUserId,
        payload: candidate,
      });
    },

    broadcastUserJoined: async () => {
      await sendSignalingMessage({
        type: 'user-joined',
        fromUserId: userId,
        payload: { username },
      });
    },

    broadcastUserLeft: async () => {
      await sendSignalingMessage({
        type: 'user-left',
        fromUserId: userId,
        payload: {},
      });
    },

    broadcastMuteStatus: async (isMuted: boolean) => {
      await sendSignalingMessage({
        type: 'mute-status',
        fromUserId: userId,
        payload: { isMuted },
      });
    },

    broadcastSpeakingStatus: async (isSpeaking: boolean) => {
      await sendSignalingMessage({
        type: 'speaking-status',
        fromUserId: userId,
        payload: { isSpeaking },
      });
    },

    onMessage: (callback: (message: SignalingMessage) => void) => {
      messageCallback = callback;
    },

    onPresenceChange: (callback: (joins: any[], leaves: any[]) => void) => {
      presenceCallback = callback;
    },

    cleanup: async () => {
      await channel.untrack();
      await channel.unsubscribe();
      supabase.removeChannel(channel);
    },
  };
}