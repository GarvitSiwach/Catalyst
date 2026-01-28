import { useState, useEffect, useRef } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { MessageWithUser, ConversationWithDetails } from '../../lib/messages';
import { sendMessage, subscribeToMessages } from '../../lib/messages';

interface ChatWindowProps {
  conversation: ConversationWithDetails;
  messages: MessageWithUser[];
  currentUserId: string;
  onMessageSent: () => void;
}

export default function ChatWindow({
  conversation,
  messages: initialMessages,
  currentUserId,
  onMessageSent,
}: ChatWindowProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<MessageWithUser[]>(initialMessages);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    const subscription = subscribeToMessages(conversation.id, (newMsg) => {
      setMessages((prev) => {
        if (prev.find(m => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [conversation.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;

    setSending(true);
    const messageContent = newMessage.trim();
    setNewMessage('');

    const tempMessage: MessageWithUser = {
      id: `temp-${Date.now()}`,
      conversation_id: conversation.id,
      user_id: currentUserId,
      content: messageContent,
      file_urls: [],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      is_deleted: false,
      users: {
        id: currentUserId,
        username: user?.username || 'You',
        avatar_url: user?.avatar_url || null,
      },
    };

    setMessages((prev) => [...prev, tempMessage]);

    const success = await sendMessage(conversation.id, currentUserId, messageContent);

    if (!success) {
      setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
      setNewMessage(messageContent);
    }

    setSending(false);
    inputRef.current?.focus();
  };

  const getConversationName = () => {
    const otherMembers = conversation.members.filter(m => m.user_id !== currentUserId);
    if (otherMembers.length === 0) return 'You';
    if (otherMembers.length === 1) return otherMembers[0].users.username;
    return `${otherMembers[0].users.username} and ${otherMembers.length - 1} others`;
  };

  const formatMessageTime = (date: string) => {
    const messageDate = new Date(date);
    const now = new Date();
    const isToday = messageDate.toDateString() === now.toDateString();

    if (isToday) {
      return messageDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = messageDate.toDateString() === yesterday.toDateString();

    if (isYesterday) {
      return `Yesterday ${messageDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
    }

    return messageDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold">
          {getConversationName().charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="font-bold text-gray-900">{getConversationName()}</h2>
          <p className="text-sm text-gray-500">
            {conversation.members.length} member{conversation.members.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <p className="text-sm">No messages yet</p>
              <p className="text-xs mt-1">Send a message to start the conversation</p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => {
            const isCurrentUser = message.user_id === currentUserId;
            const showAvatar = index === 0 || messages[index - 1].user_id !== message.user_id;

            return (
              <div
                key={message.id}
                className={`flex items-end gap-2 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {showAvatar && !isCurrentUser && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {message.users.username.charAt(0).toUpperCase()}
                  </div>
                )}
                {!showAvatar && !isCurrentUser && <div className="w-8 flex-shrink-0" />}

                <div className={`flex flex-col ${isCurrentUser ? 'items-end' : 'items-start'} max-w-lg`}>
                  {showAvatar && !isCurrentUser && (
                    <span className="text-xs font-medium text-gray-600 mb-1 px-3">
                      {message.users.username}
                    </span>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2 ${
                      isCurrentUser
                        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-900'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                  </div>
                  <span className="text-xs text-gray-500 mt-1 px-3">
                    {formatMessageTime(message.created_at)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="bg-white border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            disabled={sending}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full hover:from-blue-600 hover:to-blue-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
          >
            {sending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
