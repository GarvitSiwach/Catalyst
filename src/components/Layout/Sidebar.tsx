import { NavLink } from 'react-router-dom';
import { Hash, MessageSquare, CheckSquare, BarChart3, Trophy, Settings, Users } from 'lucide-react';

interface SidebarProps {
  workspaceId: string;
  onClose?: () => void;
}

export default function Sidebar({ workspaceId, onClose }: SidebarProps) {
  const navItems = [
    { to: `/workspace/${workspaceId}/channels`, icon: Hash, label: 'Channels' },
    { to: `/workspace/${workspaceId}/messages`, icon: MessageSquare, label: 'Direct Messages' },
    { to: `/workspace/${workspaceId}/tasks`, icon: CheckSquare, label: 'Tasks' },
    { to: `/workspace/${workspaceId}/leaderboard`, icon: Trophy, label: 'Leaderboard' },
    { to: `/workspace/${workspaceId}/analytics`, icon: BarChart3, label: 'Analytics' },
    { to: `/workspace/${workspaceId}/team`, icon: Users, label: 'Team' },
    { to: `/workspace/${workspaceId}/settings`, icon: Settings, label: 'Settings' },
  ];

  return (
    <aside className="w-64 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 border-r border-slate-700/50 flex flex-col shadow-xl">
      <div className="p-5 border-b border-slate-700/50">
        <div className="flex items-center gap-3 mb-3">
          <img
            src="https://lh3.googleusercontent.com/d/1elzsbz9Y3gS0fu8pbzN44GuMlAwa6OdS"
            alt="Catalyst Logo"
            className="w-10 h-10 object-contain"
          />
          <span className="text-white font-bold text-xl">Catalyst</span>
        </div>
        <h2 className="text-gray-400 font-semibold text-xs uppercase tracking-wide">Navigation</h2>
      </div>

      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-900/50'
                  : 'text-gray-300 hover:bg-slate-700/50 hover:text-white hover:translate-x-1'
              }`
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
