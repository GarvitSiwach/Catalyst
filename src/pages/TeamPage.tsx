import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Users, UserPlus, Shield, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getWorkspaceMembers } from '../lib/workspace';
import { isUserAdmin } from '../lib/channels';
import AddMemberModal from '../components/Team/AddMemberModal';

type WorkspaceMember = {
  id: string;
  role: string;
  joined_at: string;
  users: {
    id: string;
    username: string;
    email: string;
    avatar_url: string | null;
    total_exp: number;
    current_level: number;
  };
};

export default function TeamPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (workspaceId && user) {
      loadMembers();
      checkAdminStatus();
    }
  }, [workspaceId, user]);

  const checkAdminStatus = async () => {
    if (!workspaceId || !user) return;
    const adminStatus = await isUserAdmin(workspaceId, user.id);
    setIsAdmin(adminStatus);
  };

  const loadMembers = async () => {
    try {
      const data = await getWorkspaceMembers(workspaceId!);
      setMembers(data);
    } catch (err) {
      console.error('Error loading members:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMemberAdded = () => {
    loadMembers();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-12 h-12 text-green-500 animate-spin" />
          <p className="text-gray-600">Loading team members...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 text-white px-6 py-5 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Users className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-black">Team Members</h1>
              <p className="text-blue-100 text-sm">{members.length} members in this workspace</p>
            </div>
          </div>
          {isAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-blue-600 rounded-xl hover:bg-blue-50 shadow-lg hover:shadow-xl transition-all font-bold"
            >
              <UserPlus className="w-5 h-5" />
              Add Member
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 bg-gradient-to-br from-slate-50 via-blue-50 to-slate-50">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {members.map((member) => (
            <div
              key={member.id}
              className="bg-white rounded-2xl border-2 border-gray-100 p-6 hover:shadow-xl hover:border-blue-200 transition-all group"
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-4">
                  <div className="w-24 h-24 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-3xl shadow-lg group-hover:scale-110 transition-transform">
                    {member.users.username[0].toUpperCase()}
                  </div>
                  {member.role === 'admin' && (
                    <div className="absolute -bottom-2 -right-2 p-2 bg-yellow-400 rounded-full shadow-lg">
                      <Shield className="w-5 h-5 text-yellow-900" />
                    </div>
                  )}
                </div>

                <h3 className="font-bold text-gray-900 text-xl mb-1">{member.users.username}</h3>
                <p className="text-sm text-gray-500 mb-3 truncate w-full px-2">{member.users.email}</p>

                {member.role === 'admin' && (
                  <div className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-yellow-400 to-yellow-500 text-yellow-900 rounded-full text-sm font-bold mb-4 shadow-md">
                    <Shield className="w-4 h-4" />
                    Admin
                  </div>
                )}

                <div className="w-full space-y-3 mt-2">
                  <div className="bg-gradient-to-r from-cyan-50 to-blue-50 rounded-xl p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 font-medium">Level</span>
                      <span className="font-bold text-cyan-600 text-lg">{member.users.current_level}</span>
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 font-medium">Total EXP</span>
                      <span className="font-bold text-purple-600">{member.users.total_exp.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-xl p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 font-medium">Joined</span>
                      <span className="font-semibold text-gray-900">
                        {new Date(member.joined_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {members.length === 0 && (
          <div className="flex flex-col items-center justify-center h-96">
            <Users className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Team Members Yet</h3>
            <p className="text-gray-600">Start building your team by adding members</p>
          </div>
        )}
      </div>

      {showAddModal && (
        <AddMemberModal
          workspaceId={workspaceId!}
          adminUserId={user?.id || ''}
          onClose={() => setShowAddModal(false)}
          onMemberAdded={handleMemberAdded}
        />
      )}
    </div>
  );
}
