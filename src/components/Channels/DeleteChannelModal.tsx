import { useState } from 'react';
import { X, AlertTriangle, Loader2 } from 'lucide-react';
import { deleteChannel } from '../../lib/channels';

interface DeleteChannelModalProps {
  channelId: string;
  channelName: string;
  workspaceId: string;
  userId: string;
  onClose: () => void;
  onChannelDeleted: () => void;
}

export default function DeleteChannelModal({
  channelId,
  channelName,
  workspaceId,
  userId,
  onClose,
  onChannelDeleted,
}: DeleteChannelModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setDeleting(true);
    setError('');

    try {
      const success = await deleteChannel(channelId, workspaceId, userId);

      if (success) {
        onChannelDeleted();
        onClose();
      } else {
        setError('Failed to delete channel. Only admins can delete channels.');
      }
    } catch (err) {
      console.error('Error deleting channel:', err);
      setError('An error occurred while deleting the channel');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl animate-scaleIn">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">Delete Channel</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            disabled={deleting}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          )}

          <p className="text-gray-700">
            Are you sure you want to delete{' '}
            <span className="font-bold text-gray-900">#{channelName}</span>?
          </p>

          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <p className="text-sm text-yellow-800 font-medium">
              This action cannot be undone. All messages in this channel will be permanently deleted.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={deleting}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:from-red-600 hover:to-red-700 disabled:from-gray-300 disabled:to-gray-400 disabled:cursor-not-allowed font-bold transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
            >
              {deleting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Channel'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
