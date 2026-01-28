import { Hash, Volume2, Users, Trash2, UserPlus } from 'lucide-react';
import type { ChannelWithDetails } from '../../lib/channels';

interface ChannelListProps {
  channels: ChannelWithDetails[];
  selectedChannelId: string | null;
  onSelectChannel: (channelId: string) => void;
  onDeleteChannel: (channelId: string) => void;
  isAdmin: boolean;
}

export default function ChannelList({
  channels,
  selectedChannelId,
  onSelectChannel,
  onDeleteChannel,
  isAdmin,
}: ChannelListProps) {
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

  if (channels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 px-4">
        <Hash className="w-12 h-12 mb-3 text-gray-300" />
        <p className="text-sm text-center">No channels yet</p>
        <p className="text-xs text-center mt-1">Create a channel to get started</p>
      </div>
    );
  }

  const textChannels = channels.filter(c => c.channel_type === 'text');
  const voiceChannels = channels.filter(c => c.channel_type === 'voice');

  const renderChannel = (channel: ChannelWithDetails) => {
    const isSelected = channel.id === selectedChannelId;
    const isVoice = channel.channel_type === 'voice';
    const ChannelIcon = isVoice ? Volume2 : Hash;

    return (
      <div
        key={channel.id}
        className={`group relative flex items-start gap-3 p-4 hover:bg-gray-50 transition-colors border-b border-gray-100 ${
          isSelected ? 'bg-green-50 hover:bg-green-50 border-l-4 border-l-green-500' : ''
        }`}
      >
        <button
          onClick={() => onSelectChannel(channel.id)}
          className="flex-1 flex items-start gap-3 text-left"
        >
          <div
            className={`flex-shrink-0 p-2 rounded-lg ${
              isVoice ? 'bg-green-100' : 'bg-blue-100'
            }`}
          >
            <ChannelIcon
              className={`w-6 h-6 ${
                isVoice ? 'text-green-600' : 'text-blue-600'
              }`}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <p className={`font-bold truncate ${isSelected ? 'text-green-600' : 'text-gray-900'}`}>
                  {channel.name}
                </p>
              </div>
            </div>

            {channel.description && (
              <p className="text-xs text-gray-600 truncate mb-2">{channel.description}</p>
            )}

            <div className="flex items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />
                {channel.member_count || 0}
              </span>
              {!isVoice && channel.last_message && (
                <>
                  <span>•</span>
                  <span>{getRelativeTime(channel.last_message.created_at)}</span>
                </>
              )}
            </div>
          </div>
        </button>

        {isAdmin && (
          <button
            onClick={() => onDeleteChannel(channel.id)}
            className="opacity-0 group-hover:opacity-100 p-2 hover:bg-red-100 rounded-lg transition-all"
            title="Delete channel"
          >
            <Trash2 className="w-4 h-4 text-red-600" />
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto">
      {textChannels.length > 0 && (
        <div>
          <div className="px-4 py-3 bg-gray-100 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <Hash className="w-4 h-4 text-gray-600" />
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Text Channels</h3>
              <span className="text-xs text-gray-500">({textChannels.length})</span>
            </div>
          </div>
          {textChannels.map(renderChannel)}
        </div>
      )}

      {voiceChannels.length > 0 && (
        <div>
          <div className="px-4 py-3 bg-gray-100 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-gray-600" />
              <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Voice Channels</h3>
              <span className="text-xs text-gray-500">({voiceChannels.length})</span>
            </div>
          </div>
          {voiceChannels.map(renderChannel)}
        </div>
      )}
    </div>
  );
}

