import { supabase } from './supabase';
import { createNotification } from './notifications';
import type { Database } from './database.types';

type DirectConversation = Database['public']['Tables']['direct_conversations']['Row'];
type DirectMessage = Database['public']['Tables']['direct_messages']['Row'];

export interface ConversationWithDetails extends DirectConversation {
  members: Array<{
    user_id: string;
    users: {
      id: string;
      username: string;
      avatar_url: string | null;
    };
  }>;
  last_message?: {
    content: string;
    created_at: string;
    user_id: string;
  };
}

export interface MessageWithUser extends DirectMessage {
  users: {
    id: string;
    username: string;
    avatar_url: string | null;
  };
}

export async function getUserConversations(workspaceId: string, userId: string): Promise<ConversationWithDetails[]> {
  const { data: memberConversations } = await supabase
    .from('direct_conversation_members')
    .select('conversation_id')
    .eq('user_id', userId);

  if (!memberConversations || memberConversations.length === 0) {
    return [];
  }

  const conversationIds = memberConversations.map(m => m.conversation_id);

  const { data: conversations } = await supabase
    .from('direct_conversations')
    .select(`
      *,
      direct_conversation_members(
        user_id,
        users:users(id, username, avatar_url)
      )
    `)
    .eq('workspace_id', workspaceId)
    .in('id', conversationIds)
    .order('updated_at', { ascending: false });

  if (!conversations) return [];

  const conversationsWithLastMessage = await Promise.all(
    conversations.map(async (conv: any) => {
      const { data: lastMessage } = await supabase
        .from('direct_messages')
        .select('content, created_at, user_id')
        .eq('conversation_id', conv.id)
        .eq('is_deleted', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      return {
        ...conv,
        members: conv.direct_conversation_members,
        last_message: lastMessage || undefined,
      };
    })
  );

  return conversationsWithLastMessage;
}

export async function getConversationMessages(conversationId: string): Promise<MessageWithUser[]> {
  const { data: messages } = await supabase
    .from('direct_messages')
    .select(`
      *,
      users:users(id, username, avatar_url)
    `)
    .eq('conversation_id', conversationId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: true });

  return messages || [];
}

export async function createConversation(workspaceId: string, userIds: string[]): Promise<string | null> {
  const { data: existingMembers } = await supabase
    .from('direct_conversation_members')
    .select('conversation_id')
    .in('user_id', userIds);

  if (existingMembers && existingMembers.length > 0) {
    const conversationCounts: { [key: string]: number } = {};
    existingMembers.forEach(m => {
      conversationCounts[m.conversation_id] = (conversationCounts[m.conversation_id] || 0) + 1;
    });

    for (const [convId, count] of Object.entries(conversationCounts)) {
      if (count === userIds.length) {
        const { data: members } = await supabase
          .from('direct_conversation_members')
          .select('id')
          .eq('conversation_id', convId);

        if (members && members.length === userIds.length) {
          return convId;
        }
      }
    }
  }

  const { data: conversation, error: convError } = await supabase
    .from('direct_conversations')
    .insert({
      workspace_id: workspaceId,
      is_group: userIds.length > 2,
    })
    .select()
    .single();

  if (convError || !conversation) {
    console.error('Error creating conversation:', convError);
    return null;
  }

  const memberInserts = userIds.map(userId => ({
    conversation_id: conversation.id,
    user_id: userId,
  }));

  const { error: membersError } = await supabase
    .from('direct_conversation_members')
    .insert(memberInserts);

  if (membersError) {
    console.error('Error adding conversation members:', membersError);
    return null;
  }

  return conversation.id;
}

export async function sendMessage(conversationId: string, userId: string, content: string): Promise<boolean> {
  const { error: messageError } = await supabase
    .from('direct_messages')
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      content,
      file_urls: [],
    });

  if (messageError) {
    console.error('Error sending message:', messageError);
    return false;
  }

  const { error: updateError } = await supabase
    .from('direct_conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId);

  if (updateError) {
    console.error('Error updating conversation:', updateError);
  }

  const { data: conversation } = await supabase
    .from('direct_conversations')
    .select('workspace_id')
    .eq('id', conversationId)
    .single();

  const { data: sender } = await supabase
    .from('users')
    .select('username')
    .eq('id', userId)
    .single();

  if (conversation && sender) {
    const { data: members } = await supabase
      .from('direct_conversation_members')
      .select('user_id')
      .eq('conversation_id', conversationId)
      .neq('user_id', userId);

    if (members && members.length > 0) {
      const notificationPromises = members.map(member =>
        createNotification({
          user_id: member.user_id,
          type: 'direct_message',
          title: `New message from ${sender.username}`,
          message: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
          link: `/workspace/${conversation.workspace_id}/messages`,
        }).catch(err => console.error('Failed to create notification:', err))
      );
      await Promise.all(notificationPromises);
    }
  }

  return true;
}

export async function getWorkspaceUsers(workspaceId: string, currentUserId: string) {
  const { data: members } = await supabase
    .from('workspace_members')
    .select(`
      user_id,
      users:users(id, username, avatar_url)
    `)
    .eq('workspace_id', workspaceId)
    .neq('user_id', currentUserId);

  if (!members) return [];

  return members.map((m: any) => m.users);
}

export function subscribeToMessages(conversationId: string, callback: (message: MessageWithUser) => void) {
  const subscription = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'direct_messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      async (payload) => {
        const { data: messageWithUser } = await supabase
          .from('direct_messages')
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
