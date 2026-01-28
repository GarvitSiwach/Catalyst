import { supabase } from './supabase';

export interface VoiceSession {
  id: string;
  channel_id: string;
  started_at: string;
  ended_at: string | null;
  participant_count: number;
  created_at: string;
}

export interface VoiceParticipant {
  id: string;
  voice_session_id: string;
  user_id: string;
  channel_id: string;
  joined_at: string;
  left_at: string | null;
  is_muted: boolean;
  is_deafened: boolean;
  is_speaking: boolean;
  connection_status?: string;
  user?: {
    id: string;
    username: string;
    avatar_url: string | null;
  };
}

export async function getOrCreateVoiceSession(channelId: string): Promise<string | null> {
  const { data: existingSession, error: fetchError } = await supabase
    .from('voice_sessions')
    .select('id')
    .eq('channel_id', channelId)
    .is('ended_at', null)
    .maybeSingle();

  if (fetchError) {
    console.error('Error fetching voice session:', fetchError);
    return null;
  }

  if (existingSession) {
    return existingSession.id;
  }

  const { data: newSession, error: createError } = await supabase
    .from('voice_sessions')
    .insert({
      channel_id: channelId,
      participant_count: 0,
    })
    .select()
    .single();

  if (createError || !newSession) {
    console.error('Error creating voice session:', createError);
    return null;
  }

  return newSession.id;
}

export async function joinVoiceSession(
  sessionId: string,
  channelId: string,
  userId: string
): Promise<string | null> {
  const { data: existingParticipant } = await supabase
    .from('voice_participants')
    .select('id')
    .eq('voice_session_id', sessionId)
    .eq('user_id', userId)
    .is('left_at', null)
    .maybeSingle();

  if (existingParticipant) {
    return existingParticipant.id;
  }

  const { data: participant, error: joinError } = await supabase
    .from('voice_participants')
    .insert({
      voice_session_id: sessionId,
      user_id: userId,
      channel_id: channelId,
      is_muted: false,
      is_deafened: false,
      is_speaking: false,
      connection_status: 'connecting',
    })
    .select()
    .single();

  if (joinError || !participant) {
    console.error('Error joining voice session:', joinError);
    return null;
  }

  const { data: currentSession } = await supabase
    .from('voice_sessions')
    .select('participant_count')
    .eq('id', sessionId)
    .maybeSingle();

  if (currentSession) {
    await supabase
      .from('voice_sessions')
      .update({ participant_count: (currentSession.participant_count || 0) + 1 })
      .eq('id', sessionId);
  }

  return participant.id;
}

export async function leaveVoiceSession(participantId: string): Promise<boolean> {
  const { error } = await supabase
    .from('voice_participants')
    .update({ left_at: new Date().toISOString() })
    .eq('id', participantId);

  if (error) {
    console.error('Error leaving voice session:', error);
    return false;
  }

  return true;
}

export async function updateParticipantStatus(
  participantId: string,
  updates: {
    is_muted?: boolean;
    is_speaking?: boolean;
    connection_status?: string;
  }
): Promise<boolean> {
  const { error } = await supabase
    .from('voice_participants')
    .update(updates)
    .eq('id', participantId);

  if (error) {
    console.error('Error updating participant status:', error);
    return false;
  }

  return true;
}

export async function getActiveVoiceParticipants(channelId: string): Promise<VoiceParticipant[]> {
  const { data: participants, error } = await supabase
    .from('voice_participants')
    .select(`
      *,
      user:users(id, username, avatar_url)
    `)
    .eq('channel_id', channelId)
    .is('left_at', null)
    .order('joined_at', { ascending: true });

  if (error) {
    console.error('Error fetching voice participants:', error);
    return [];
  }

  return (participants || []).map((p: any) => ({
    ...p,
    user: p.user,
  }));
}

export function subscribeToVoiceParticipants(
  channelId: string,
  onUpdate: (participants: VoiceParticipant[]) => void
) {
  const subscription = supabase
    .channel(`voice_participants:${channelId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'voice_participants',
        filter: `channel_id=eq.${channelId}`,
      },
      async () => {
        const participants = await getActiveVoiceParticipants(channelId);
        onUpdate(participants);
      }
    )
    .subscribe();

  return subscription;
}