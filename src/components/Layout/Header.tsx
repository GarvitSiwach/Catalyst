import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Menu, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import NotificationDropdown from './NotificationDropdown';

interface HeaderProps {
  workspaceName?: string;
  onMenuClick: () => void;
}

export default function Header({ workspaceName, onMenuClick }: HeaderProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 flex items-center justify-between shadow-sm">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">{workspaceName || 'Workspace'}</h1>
          <div className="flex items-center gap-3 text-sm text-gray-600 mt-1">
            <div className="flex items-center gap-1.5 px-2 py-1 bg-blue-50 rounded-md">
              <span className="font-semibold text-blue-700">Level {user?.current_level}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1 bg-orange-50 rounded-md">
              <span className="font-semibold text-orange-700">{user?.total_exp} EXP</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <NotificationDropdown />

        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 px-3 py-2 hover:bg-gray-100 rounded-xl transition-all"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-md">
              <User className="w-5 h-5 text-white" />
            </div>
            <span className="font-semibold text-gray-800 hidden md:block">{user?.username}</span>
            <ChevronDown className="w-4 h-4 text-gray-600 hidden md:block" />
          </button>

          {showUserMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 py-2 z-20">
                <div className="px-4 py-2 border-b border-gray-200">
                  <div className="font-medium text-gray-900">{user?.username}</div>
                  <div className="text-sm text-gray-500">{user?.email}</div>
                </div>

                <button
                  onClick={() => {
                    navigate('/workspace');
                    setShowUserMenu(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-gray-50 text-gray-700"
                >
                  Switch Workspace
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 hover:bg-gray-50 text-red-600 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
