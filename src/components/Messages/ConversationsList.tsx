import { MessageSquare, User } from 'lucide-react';
import type { ConversationWithDetails } from '../../lib/messages';

interface ConversationsListProps {
  conversations: ConversationWithDetails[];
  currentUserId: string;
  selectedConversationId: string | null;
  onSelectConversation: (conversationId: string) => void;
}

export default function ConversationsList({
  conversations,
  currentUserId,
  selectedConversationId,
  onSelectConversation,
}: ConversationsListProps) {
  const getConversationName = (conversation: ConversationWithDetails) => {
    const otherMembers = conversation.members.filter(m => m.user_id !== currentUserId);
    if (otherMembers.length === 0) return 'You';
    if (otherMembers.length === 1) return otherMembers[0].users.username;
    return `${otherMembers[0].users.username} and ${otherMembers.length - 1} others`;
  };

  const getConversationAvatar = (conversation: ConversationWithDetails) => {
    const otherMembers = conversation.members.filter(m => m.user_id !== currentUserId);
    if (otherMembers.length === 0) return null;
    return otherMembers[0].users.avatar_url;
  };

  const getRelativeTime = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    return past.toLocaleDateString();
  };

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 px-4">
        <MessageSquare className="w-12 h-12 mb-3 text-gray-300" />
        <p className="text-sm text-center">No conversations yet</p>
        <p className="text-xs text-center mt-1">Start a new conversation to get started</p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {conversations.map((conversation) => {
        const isSelected = conversation.id === selectedConversationId;
        const conversationName = getConversationName(conversation);
        const avatarUrl = getConversationAvatar(conversation);

        return (
          <button
            key={conversation.id}
            onClick={() => onSelectConversation(conversation.id)}
            className={`w-full flex items-start gap-3 p-4 hover:bg-gray-50 transition-colors border-b border-gray-100 ${
              isSelected ? 'bg-blue-50 hover:bg-blue-50 border-l-4 border-l-blue-500' : ''
            }`}
          >
            <div className="flex-shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={conversationName}
                  className="w-12 h-12 rounded-full object-cover"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
                  {conversationName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 text-left">
              <div className="flex items-center justify-between mb-1">
                <p className={`font-semibold truncate ${isSelected ? 'text-blue-600' : 'text-gray-900'}`}>
                  {conversationName}
                </p>
                {conversation.last_message && (
                  <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                    {getRelativeTime(conversation.last_message.created_at)}
                  </span>
                )}
              </div>

              {conversation.last_message ? (
                <p className="text-sm text-gray-600 truncate">
                  {conversation.last_message.user_id === currentUserId && 'You: '}
                  {conversation.last_message.content}
                </p>
              ) : (
                <p className="text-sm text-gray-400 italic">No messages yet</p>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
