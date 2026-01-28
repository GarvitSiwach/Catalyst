import { supabase } from './supabase';
import { StreamChat } from 'stream-chat';
import { createNotification } from './notifications';
import type { Database } from './database.types';

type Channel = Database['public']['Tables']['channels']['Row'];
type Message = Database['public']['Tables']['messages']['Row'];

export interface ChannelWithDetails extends Channel {
  created_by_user?: {
    id: string;
    username: string;
    avatar_url: string | null;
  };
  member_count?: number;
  last_message?: {
    content: string;
    created_at: string;
    user_id: string;
  };
}

export interface MessageWithUser extends Message {
  users: {
    id: string;
    username: string;
    avatar_url: string | null;
  };
}

export async function isUserAdmin(workspaceId: string, userId: string): Promise<boolean> {
  const { data: member, error } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error checking admin status:', error);
    return false;
  }

  if (!member) {
    console.log('No workspace member found for user:', userId, 'workspace:', workspaceId);
    return false;
  }

  console.log('User role:', member.role);
  return member.role === 'admin' || member.role === 'owner';
}

export async function getWorkspaceChannels(workspaceId: string): Promise<ChannelWithDetails[]> {
  const { data: channels } = await supabase
    .from('channels')
    .select(`
      *,
      created_by_user:users!channels_created_by_fkey(id, username, avatar_url)
    `)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (!channels) return [];

  const channelsWithDetails = await Promise.all(
    channels.map(async (channel: any) => {
      const { data: members } = await supabase
        .from('channel_members')
        .select('id')
        .eq('channel_id', channel.id);

      const { data: lastMessage } = await supabase
        .from('messages')
        .select('content, created_at, user_id')
        .eq('channel_id', channel.id)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return {
        ...channel,
        created_by_user: channel.created_by_user,
        member_count: members?.length || 0,
        last_message: lastMessage || undefined,
      };
    })
  );

  return channelsWithDetails;
}

export async function createChannel(
  workspaceId: string,
  userId: string,
  name: string,
  description: string | null,
  channelType: 'text' | 'voice' = 'text',
  visibility: 'public' | 'private' | 'shared' = 'public'
): Promise<string | null> {
  const isAdmin = await isUserAdmin(workspaceId, userId);
  if (!isAdmin) {
    console.error('Only admins can create channels');
    return null;
  }

  const { data: channel, error: channelError } = await supabase
    .from('channels')
    .insert({
      workspace_id: workspaceId,
      name,
      description,
      channel_type: channelType,
      visibility,
      created_by: userId,
    })
    .select()
    .single();

  if (channelError || !channel) {
    console.error('Error creating channel:', channelError);
    return null;
  }

  const { data: members } = await supabase
    .from('workspace_members')
    .select('user_id')
    .eq('workspace_id', workspaceId);

  if (members && members.length > 0) {
    const memberInserts = members.map(m => ({
      channel_id: channel.id,
      user_id: m.user_id,
    }));

    const { error: membersError } = await supabase
      .from('channel_members')
      .insert(memberInserts);

    if (membersError) {
      console.error('Error adding channel members:', membersError);
    }
  }

  return channel.id;
}

export async function deleteChannel(
  channelId: string,
  workspaceId: string,
  userId: string
): Promise<boolean> {
  const isAdmin = await isUserAdmin(workspaceId, userId);
  if (!isAdmin) {
    console.error('Only admins can delete channels');
    return false;
  }

  const { error: deleteMessagesError } = await supabase
    .from('messages')
    .delete()
    .eq('channel_id', channelId);

  if (deleteMessagesError) {
    console.error('Error deleting channel messages:', deleteMessagesError);
  }

  const { error: deleteMembersError } = await supabase
    .from('channel_members')
    .delete()
    .eq('channel_id', channelId);

  if (deleteMembersError) {
    console.error('Error deleting channel members:', deleteMembersError);
  }

  const { error: deleteChannelError } = await supabase
    .from('channels')
    .delete()
    .eq('id', channelId);

  if (deleteChannelError) {
    console.error('Error deleting channel:', deleteChannelError);
    return false;
  }

  return true;
}

export async function getChannelMessages(channelId: string): Promise<MessageWithUser[]> {
  const { data: messages } = await supabase
    .from('messages')
    .select(`
      *,
      users:users(id, username, avatar_url)
    `)
    .eq('channel_id', channelId)
    .eq('is_deleted', false)
    .is('parent_message_id', null)
    .order('created_at', { ascending: true });

  return messages || [];
}

export async function sendChannelMessage(
  channelId: string,
  userId: string,
  content: string,
  parentMessageId?: string
): Promise<boolean> {
  const { error: messageError } = await supabase
    .from('messages')
    .insert({
      channel_id: channelId,
      user_id: userId,
      content,
      parent_message_id: parentMessageId || null,
      file_urls: [],
    });

  if (messageError) {
    console.error('Error sending message:', messageError);
    return false;
  }

  const { error: updateError } = await supabase
    .from('channels')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', channelId);

  if (updateError) {
    console.error('Error updating channel:', updateError);
  }

  const { data: channel } = await supabase
    .from('channels')
    .select('name, workspace_id')
    .eq('id', channelId)
    .single();

  const { data: sender } = await supabase
    .from('users')
    .select('username')
    .eq('id', userId)
    .single();

  if (channel && sender) {
    const { data: members } = await supabase
      .from('channel_members')
      .select('user_id')
      .eq('channel_id', channelId)
      .neq('user_id', userId);

    if (members && members.length > 0) {
      const notificationPromises = members.map(member =>
        createNotification({
          user_id: member.user_id,
          type: 'channel_message',
          title: `New message in #${channel.name}`,
          message: `${sender.username}: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`,
          link: `/workspace/${channel.workspace_id}/channels`,
        }).catch(err => console.error('Failed to create notification:', err))
      );
      await Promise.all(notificationPromises);
    }
  }

  return true;
}

export function subscribeToChannelMessages(
  channelId: string,
  callback: (message: MessageWithUser) => void
) {
  const subscription = supabase
    .channel(`channel_messages:${channelId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${channelId}`,
      },
      async (payload) => {
        const { data: messageWithUser } = await supabase
          .from('messages')
          .select(`
            *,
            users:users(id, username, avatar_url)
          `)
          .eq('id', payload.new.id)
          .single();

        if (messageWithUser) {
          callback(messageWithUser as MessageWithUser);
        }
      }
    )
    .subscribe();

  return subscription;
}

export async function getStreamChatClient(userId: string, username: string) {
  const apiKey = import.meta.env.VITE_STREAM_API_KEY;

  if (!apiKey) {
    console.error('Stream API key not configured');
    return null;
  }

  const client = StreamChat.getInstance(apiKey);

  try {
    await client.connectUser(
      {
        id: userId,
        name: username,
      },
      client.devToken(userId)
    );
    return client;
  } catch (error) {
    console.error('Error connecting to Stream:', error);
    return null;
  }
}
