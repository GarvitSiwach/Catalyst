import { useState } from 'react';
import { Volume2, Users, PhoneOff, Mic, MicOff, MessageSquare, X, AlertCircle, Loader2 } from 'lucide-react';
import { useVoiceChannel } from '../../contexts/VoiceChannelContext';
import { useAuth } from '../../contexts/AuthContext';
import type { ChannelWithDetails } from '../../lib/channels';

interface VoiceChannelViewProps {
  channel: ChannelWithDetails;
  currentUserId: string;
}

export default function VoiceChannelView({ channel, currentUserId }: VoiceChannelViewProps) {
  const [showChat, setShowChat] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const { user } = useAuth();
  const {
    isConnected,
    isMuted,
    participants,
    audioLevel,
    connectionError,
    isSupported,
    missingFeatures,
    joinVoice,
    leaveVoice,
    toggleMute,
  } = useVoiceChannel();

  const handleJoinVoice = async () => {
    if (!user) return;
    setIsJoining(true);
    await joinVoice(channel.id, user.id, user.username);
    setIsJoining(false);
  };

  const handleLeaveVoice = async () => {
    await leaveVoice();
  };

  const handleToggleMute = () => {
    toggleMute();
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-gray-50 to-white">
      <div className="border-b border-gray-200 bg-white px-6 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-100 rounded-lg">
            <Volume2 className="w-6 h-6 text-green-600" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-900">{channel.name}</h2>
            {channel.description && (
              <p className="text-sm text-gray-600">{channel.description}</p>
            )}
          </div>
          <button
            onClick={() => setShowChat(!showChat)}
            className={`p-2 rounded-lg transition-colors ${
              showChat
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
            title="Toggle chat"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        {!isConnected ? (
          <div className="text-center max-w-md">
            <div className="mb-6 p-8 bg-green-100 rounded-full inline-block">
              <Volume2 className="w-16 h-16 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">
              Voice Channel
            </h3>
            {!isSupported ? (
              <>
                <div className="flex items-center justify-center gap-2 text-red-600 mb-4">
                  <AlertCircle className="w-5 h-5" />
                  <p className="font-bold">WebRTC Not Supported</p>
                </div>
                <p className="text-gray-600 mb-4">
                  Your browser doesn't support voice chat.
                </p>
                <p className="text-sm text-gray-500">
                  Missing features: {missingFeatures.join(', ')}
                </p>
              </>
            ) : connectionError ? (
              <>
                <div className="flex items-center justify-center gap-2 text-red-600 mb-4">
                  <AlertCircle className="w-5 h-5" />
                  <p className="font-bold">Connection Error</p>
                </div>
                <p className="text-gray-600 mb-6">{connectionError}</p>
                <button
                  onClick={handleJoinVoice}
                  disabled={isJoining}
                  className="px-8 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 font-bold transition-all shadow-lg hover:shadow-xl flex items-center gap-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isJoining ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                  Try Again
                </button>
              </>
            ) : (
              <>
                <p className="text-gray-600 mb-6">
                  {participants.length === 0
                    ? 'No one is in this voice channel yet. Join to start a conversation!'
                    : `${participants.length} ${participants.length === 1 ? 'person is' : 'people are'} in this voice channel.`}
                </p>
                <button
                  onClick={handleJoinVoice}
                  disabled={isJoining}
                  className="px-8 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:from-green-600 hover:to-green-700 font-bold transition-all shadow-lg hover:shadow-xl flex items-center gap-2 mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isJoining ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5" />
                      Join Voice Channel
                    </>
                  )}
                </button>
                <p className="text-xs text-gray-500 mt-4">
                  Peer-to-peer voice chat using WebRTC
                </p>
              </>
            )}
          </div>
        ) : (
          <div className="w-full max-w-4xl">
            <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
              <div className="flex items-center gap-3 mb-6">
                <Users className="w-5 h-5 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">In Voice</h3>
                <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-bold">
                  {participants.length} {participants.length === 1 ? 'member' : 'members'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {participants.map((participant) => {
                  const isCurrentUser = participant.user_id === currentUserId;
                  const username = participant.user?.username || 'Unknown';
                  const initial = username.charAt(0).toUpperCase();
                  const isSpeaking = participant.is_speaking && !participant.is_muted;

                  return (
                    <div
                      key={participant.id}
                      className={`flex flex-col items-center p-4 bg-gradient-to-br rounded-xl border-2 transition-all ${
                        isSpeaking
                          ? 'from-green-100 to-green-50 border-green-400 shadow-lg'
                          : 'from-gray-50 to-white border-gray-200'
                      }`}
                    >
                      <div
                        className={`w-16 h-16 bg-gradient-to-br rounded-full flex items-center justify-center text-white text-2xl font-bold mb-3 ${
                          isSpeaking
                            ? 'from-green-500 to-green-700 scale-110'
                            : 'from-green-400 to-green-600'
                        } transition-transform`}
                      >
                        {initial}
                      </div>
                      <div className="text-center">
                        <p className="font-bold text-gray-900">
                          {isCurrentUser ? 'You' : username}
                        </p>
                        <div className="flex items-center gap-1 mt-2">
                          {participant.is_muted ? (
                            <div className="flex items-center gap-1 text-red-600 text-xs">
                              <MicOff className="w-3 h-3" />
                              <span>Muted</span>
                            </div>
                          ) : isSpeaking ? (
                            <div className="flex items-center gap-1 text-green-600 text-xs font-bold">
                              <Mic className="w-3 h-3" />
                              <span>Speaking</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-gray-500 text-xs">
                              <Mic className="w-3 h-3" />
                              <span>Idle</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={handleToggleMute}
                  className={`p-4 rounded-full transition-all shadow-md hover:shadow-lg ${
                    isMuted
                      ? 'bg-red-500 hover:bg-red-600 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                  }`}
                  title={isMuted ? 'Unmute' : 'Mute'}
                >
                  {isMuted ? (
                    <MicOff className="w-6 h-6" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                </button>

                <button
                  onClick={handleLeaveVoice}
                  className="px-8 py-4 bg-red-500 hover:bg-red-600 text-white rounded-full font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2"
                >
                  <PhoneOff className="w-5 h-5" />
                  Leave Voice
                </button>
              </div>
              {audioLevel > 0 && !isMuted && (
                <div className="mt-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-600">Your audio level:</span>
                    <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-green-400 to-green-600 transition-all"
                        style={{ width: `${Math.min(100, audioLevel * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {showChat && (
        <div className="fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 shadow-xl flex flex-col animate-slideInRight">
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <h3 className="font-bold text-gray-900">Voice Chat</h3>
            <button
              onClick={() => setShowChat(false)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
          <div className="flex-1 p-4 overflow-y-auto">
            <div className="text-center text-sm text-gray-500">
              No messages yet. Send a message to coordinate with voice participants!
            </div>
          </div>
          <div className="p-4 border-t border-gray-200">
            <input
              type="text"
              placeholder="Send a message..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>
      )}
    </div>
  );
}
