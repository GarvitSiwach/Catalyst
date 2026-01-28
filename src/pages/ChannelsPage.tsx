import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Hash, Plus, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getWorkspaceChannels,
  getChannelMessages,
  isUserAdmin,
  type ChannelWithDetails,
  type MessageWithUser,
} from '../lib/channels';
import ChannelList from '../components/Channels/ChannelList';
import ChannelChat from '../components/Channels/ChannelChat';
import VoiceChannelView from '../components/Channels/VoiceChannelView';
import CreateChannelModal from '../components/Channels/CreateChannelModal';
import DeleteChannelModal from '../components/Channels/DeleteChannelModal';

export default function ChannelsPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const [channels, setChannels] = useState<ChannelWithDetails[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<ChannelWithDetails | null>(null);
  const [messages, setMessages] = useState<MessageWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [channelToDelete, setChannelToDelete] = useState<{ id: string; name: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (workspaceId && user) {
      loadChannels();
      checkAdminStatus();
    }
  }, [workspaceId, user]);

  const checkAdminStatus = async () => {
    if (!workspaceId || !user) return;
    const adminStatus = await isUserAdmin(workspaceId, user.id);
    setIsAdmin(adminStatus);
  };

  const loadChannels = async () => {
    if (!workspaceId) return;

    try {
      const channelList = await getWorkspaceChannels(workspaceId);
      setChannels(channelList);

      if (channelList.length > 0 && !selectedChannel) {
        handleSelectChannel(channelList[0].id);
      }
    } catch (err) {
      console.error('Error loading channels:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectChannel = async (channelId: string) => {
    setLoadingMessages(true);
    try {
      const channel = channels.find(c => c.id === channelId);
      if (channel) {
        setSelectedChannel(channel);
        const msgs = await getChannelMessages(channelId);
        setMessages(msgs);
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleChannelCreated = () => {
    loadChannels();
  };

  const handleChannelDeleted = () => {
    setSelectedChannel(null);
    setMessages([]);
    loadChannels();
  };

  const handleDeleteChannel = (channelId: string) => {
    const channel = channels.find(c => c.id === channelId);
    if (channel) {
      setChannelToDelete({ id: channel.id, name: channel.name });
    }
  };

  const handleMessageSent = () => {
    loadChannels();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-12 h-12 text-green-500 animate-spin" />
          <p className="text-gray-600">Loading channels...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-gradient-to-r from-green-600 via-emerald-600 to-teal-600 text-white px-6 py-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Hash className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-black">Channels</h1>
              <p className="text-green-100 text-sm">Team communication and voice chat</p>
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-green-600 rounded-xl hover:bg-green-50 shadow-lg hover:shadow-xl transition-all font-bold"
            >
              <Plus className="w-5 h-5" />
              New Channel
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-full md:w-80 lg:w-96 border-r border-gray-200 bg-white flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">
              All Channels ({channels.length})
            </h2>
          </div>
          <ChannelList
            channels={channels}
            selectedChannelId={selectedChannel?.id || null}
            onSelectChannel={handleSelectChannel}
            onDeleteChannel={handleDeleteChannel}
            isAdmin={isAdmin}
          />
        </div>

        <div className="flex-1 flex flex-col bg-gray-50">
          {loadingMessages ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-12 h-12 text-green-500 animate-spin" />
                <p className="text-gray-600">Loading messages...</p>
              </div>
            </div>
          ) : selectedChannel ? (
            selectedChannel.channel_type === 'voice' ? (
              <VoiceChannelView
                channel={selectedChannel}
                currentUserId={user?.id || ''}
              />
            ) : (
              <ChannelChat
                channel={selectedChannel}
                messages={messages}
                currentUserId={user?.id || ''}
                onMessageSent={handleMessageSent}
              />
            )
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
                  <Hash className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">No Channel Selected</h3>
                <p className="text-gray-600 mb-6">Choose a channel from the list or create a new one</p>
                {isAdmin && (
                  <button
                    onClick={() => setShowCreateModal(true)}
                    className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 shadow-lg hover:shadow-xl transition-all font-bold"
                  >
                    Create New Channel
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <CreateChannelModal
          workspaceId={workspaceId!}
          userId={user?.id || ''}
          onClose={() => setShowCreateModal(false)}
          onChannelCreated={handleChannelCreated}
        />
      )}

      {channelToDelete && (
        <DeleteChannelModal
          channelId={channelToDelete.id}
          channelName={channelToDelete.name}
          workspaceId={workspaceId!}
          userId={user?.id || ''}
          onClose={() => setChannelToDelete(null)}
          onChannelDeleted={handleChannelDeleted}
        />
      )}
    </div>
  );
}
