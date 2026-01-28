import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Hash, Mic, Volume2, VolumeX, Phone, PhoneOff } from 'lucide-react';
import { useVoiceChannel } from '../../contexts/VoiceChannelContext';
import { useAuth } from '../../contexts/AuthContext';
import type { ChannelWithDetails, MessageWithUser } from '../../lib/channels';
import { sendChannelMessage, subscribeToChannelMessages } from '../../lib/channels';

interface ChannelChatProps {
  channel: ChannelWithDetails;
  messages: MessageWithUser[];
  currentUserId: string;
  onMessageSent: () => void;
}

export default function ChannelChat({
  channel,
  messages: initialMessages,
  currentUserId,
  onMessageSent,
}: ChannelChatProps) {
  const [messages, setMessages] = useState<MessageWithUser[]>(initialMessages);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const {
    isConnected: isVoiceConnected,
    isMuted,
    participants,
    joinVoice,
    leaveVoice,
    toggleMute,
  } = useVoiceChannel();

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    const subscription = subscribeToChannelMessages(channel.id, (newMsg) => {
      setMessages((prev) => {
        if (prev.find(m => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [channel.id]);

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
      channel_id: channel.id,
      user_id: currentUserId,
      content: messageContent,
      parent_message_id: null,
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

    const success = await sendChannelMessage(channel.id, currentUserId, messageContent);

    if (!success) {
      setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
      setNewMessage(messageContent);
    }

    setSending(false);
    inputRef.current?.focus();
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

  const handleVoiceToggle = async () => {
    if (isVoiceConnected) {
      await leaveVoice();
    } else {
      if (!user) return;
      setIsJoining(true);
      await joinVoice(channel.id, user.id, user.username);
      setIsJoining(false);
    }
  };

  const handleMuteToggle = () => {
    toggleMute();
  };

  const isVoiceChannel = channel.type === 'voice';

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`p-2 rounded-lg ${
                isVoiceChannel ? 'bg-green-100' : 'bg-blue-100'
              }`}
            >
              {isVoiceChannel ? (
                <Mic className="w-6 h-6 text-green-600" />
              ) : (
                <Hash className="w-6 h-6 text-blue-600" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-gray-900">{channel.name}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isVoiceChannel
                      ? 'bg-green-100 text-green-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}
                >
                  {channel.type}
                </span>
              </div>
              {channel.description && (
                <p className="text-sm text-gray-500">{channel.description}</p>
              )}
            </div>
          </div>

          {isVoiceChannel && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleMuteToggle}
                disabled={!isVoiceConnected}
                className={`p-3 rounded-xl transition-all ${
                  isVoiceConnected
                    ? isMuted
                      ? 'bg-red-100 text-red-600 hover:bg-red-200'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
              <button
                onClick={handleVoiceToggle}
                disabled={isJoining}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl font-bold transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed ${
                  isVoiceConnected
                    ? 'bg-gradient-to-r from-red-500 to-red-600 text-white hover:from-red-600 hover:to-red-700'
                    : 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:from-green-600 hover:to-green-700'
                }`}
              >
                {isJoining ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Connecting...
                  </>
                ) : isVoiceConnected ? (
                  <>
                    <PhoneOff className="w-5 h-5" />
                    Leave Voice
                  </>
                ) : (
                  <>
                    <Phone className="w-5 h-5" />
                    Join Voice
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {isVoiceChannel && isVoiceConnected && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200 px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-bold text-green-700">Voice Connected</span>
            </div>
            <span className="text-xs text-green-600">
              {participants.length} {participants.length === 1 ? 'participant' : 'participants'} in voice
            </span>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            <div className="text-center">
              <p className="text-sm">No messages yet</p>
              <p className="text-xs mt-1">Be the first to send a message!</p>
            </div>
          </div>
        ) : (
          messages.map((message, index) => {
            const showAvatar = index === 0 || messages[index - 1].user_id !== message.user_id;

            return (
              <div key={message.id} className="flex items-start gap-3">
                {showAvatar ? (
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-emerald-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {message.users.username.charAt(0).toUpperCase()}
                  </div>
                ) : (
                  <div className="w-10 flex-shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                  {showAvatar && (
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-gray-900">
                        {message.users.username}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatMessageTime(message.created_at)}
                      </span>
                    </div>
                  )}
                  <div className="bg-white rounded-xl px-4 py-2 shadow-sm border border-gray-100">
                    <p className="text-sm text-gray-900 whitespace-pre-wrap break-words">
                      {message.content}
                    </p>
                  </div>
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
            placeholder={`Message #${channel.name}...`}
            disabled={sending}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-full focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-50 disabled:cursor-not-allowed"
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="p-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-full hover:from-green-600 hover:to-green-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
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
