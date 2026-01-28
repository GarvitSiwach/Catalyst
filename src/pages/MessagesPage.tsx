import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { MessageSquare, Plus, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getUserConversations,
  getConversationMessages,
  type ConversationWithDetails,
  type MessageWithUser,
} from '../lib/messages';
import ConversationsList from '../components/Messages/ConversationsList';
import ChatWindow from '../components/Messages/ChatWindow';
import NewConversationModal from '../components/Messages/NewConversationModal';

export default function MessagesPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationWithDetails | null>(null);
  const [messages, setMessages] = useState<MessageWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showNewConversationModal, setShowNewConversationModal] = useState(false);

  useEffect(() => {
    if (workspaceId && user) {
      loadConversations();
    }
  }, [workspaceId, user]);

  const loadConversations = async () => {
    if (!workspaceId || !user) return;

    try {
      const convos = await getUserConversations(workspaceId, user.id);
      setConversations(convos);

      if (convos.length > 0 && !selectedConversation) {
        handleSelectConversation(convos[0].id);
      }
    } catch (err) {
      console.error('Error loading conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectConversation = async (conversationId: string) => {
    setLoadingMessages(true);
    try {
      const conversation = conversations.find(c => c.id === conversationId);
      if (conversation) {
        setSelectedConversation(conversation);
        const msgs = await getConversationMessages(conversationId);
        setMessages(msgs);
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleConversationCreated = async (conversationId: string) => {
    await loadConversations();
    handleSelectConversation(conversationId);
  };

  const handleMessageSent = () => {
    loadConversations();
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
          <p className="text-gray-600">Loading conversations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <MessageSquare className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-black">Direct Messages</h1>
              <p className="text-blue-100 text-sm">Private conversations with your team</p>
            </div>
          </div>
          <button
            onClick={() => setShowNewConversationModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-blue-600 rounded-xl hover:bg-blue-50 shadow-lg hover:shadow-xl transition-all font-bold"
          >
            <Plus className="w-5 h-5" />
            New Chat
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-full md:w-80 lg:w-96 border-r border-gray-200 bg-white flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">
              Conversations ({conversations.length})
            </h2>
          </div>
          <ConversationsList
            conversations={conversations}
            currentUserId={user?.id || ''}
            selectedConversationId={selectedConversation?.id || null}
            onSelectConversation={handleSelectConversation}
          />
        </div>

        <div className="flex-1 flex flex-col bg-gray-50">
          {loadingMessages ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
                <p className="text-gray-600">Loading messages...</p>
              </div>
            </div>
          ) : selectedConversation ? (
            <ChatWindow
              conversation={selectedConversation}
              messages={messages}
              currentUserId={user?.id || ''}
              onMessageSent={handleMessageSent}
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
                  <MessageSquare className="w-12 h-12 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">No Conversation Selected</h3>
                <p className="text-gray-600 mb-6">Choose a conversation from the list or start a new one</p>
                <button
                  onClick={() => setShowNewConversationModal(true)}
                  className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all font-bold"
                >
                  Start New Conversation
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showNewConversationModal && (
        <NewConversationModal
          workspaceId={workspaceId!}
          currentUserId={user?.id || ''}
          onClose={() => setShowNewConversationModal(false)}
          onConversationCreated={handleConversationCreated}
        />
      )}
    </div>
  );
}
