import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Users,
  CheckCircle,
  Zap,
  Trophy,
  Flame,
  Target,
  Clock,
  Plus,
  MessageSquare,
  Hash,
  Award,
  ArrowRight,
  Sparkles,
  Activity,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getDashboardStats,
  getPersonalStats,
  getRecentActivity,
  getTopPerformers,
  type DashboardStats,
  type PersonalStats,
  type ActivityItem,
} from '../lib/dashboard';

export default function DashboardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [personalStats, setPersonalStats] = useState<PersonalStats | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [topPerformers, setTopPerformers] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, [workspaceId, user]);

  const loadDashboardData = async () => {
    if (!workspaceId || !user) return;

    try {
      const [stats, personal, activityData, performers] = await Promise.all([
        getDashboardStats(workspaceId),
        getPersonalStats(user.id),
        getRecentActivity(workspaceId, 8),
        getTopPerformers(workspaceId, 5),
      ]);

      setDashboardStats(stats);
      setPersonalStats(personal);
      setActivities(activityData);
      setTopPerformers(performers);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRelativeTime = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'task_completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'task_created':
        return <Plus className="w-5 h-5 text-blue-500" />;
      case 'member_joined':
        return <Users className="w-5 h-5 text-purple-500" />;
      case 'channel_created':
        return <Hash className="w-5 h-5 text-cyan-500" />;
      default:
        return <Activity className="w-5 h-5 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'low':
        return 'bg-green-100 text-green-700';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700';
      case 'high':
        return 'bg-orange-100 text-orange-700';
      case 'critical':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent"></div>
          <p className="text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 rounded-3xl p-8 shadow-2xl">
          <div className="absolute inset-0 bg-black/10"></div>
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <Sparkles className="w-8 h-8 text-yellow-300 animate-pulse" />
              <h1 className="text-4xl font-black text-white">Welcome Back!</h1>
            </div>
            <p className="text-xl text-blue-100">Ready to crush some tasks today?</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="group bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 cursor-pointer">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <Target className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-blue-100 text-sm font-medium">Total Tasks</p>
                <p className="text-4xl font-black text-white mt-1">{dashboardStats?.totalTasks || 0}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-blue-100">
              <div className="flex-1 bg-white/20 rounded-full h-2">
                <div
                  className="bg-white rounded-full h-2 transition-all duration-1000"
                  style={{ width: `${dashboardStats?.completionRate || 0}%` }}
                ></div>
              </div>
              <span className="text-sm font-bold">{dashboardStats?.completionRate || 0}%</span>
            </div>
          </div>

          <div className="group bg-gradient-to-br from-green-500 to-emerald-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 cursor-pointer">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <CheckCircle className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-green-100 text-sm font-medium">Completed</p>
                <p className="text-4xl font-black text-white mt-1">{dashboardStats?.completedTasks || 0}</p>
              </div>
            </div>
            <p className="text-green-100 text-sm font-medium">
              {dashboardStats?.inProgressTasks || 0} in progress
            </p>
          </div>

          <div className="group bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 cursor-pointer">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-purple-100 text-sm font-medium">Team Members</p>
                <p className="text-4xl font-black text-white mt-1">{dashboardStats?.totalMembers || 0}</p>
              </div>
            </div>
            <p className="text-purple-100 text-sm font-medium">
              {dashboardStats?.totalChannels || 0} active channels
            </p>
          </div>

          <div className="group bg-gradient-to-br from-orange-500 to-red-600 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 cursor-pointer">
            <div className="flex items-start justify-between mb-4">
              <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <div className="text-right">
                <p className="text-orange-100 text-sm font-medium">Total EXP</p>
                <p className="text-4xl font-black text-white mt-1">
                  {dashboardStats?.totalWorkspaceExp.toLocaleString() || 0}
                </p>
              </div>
            </div>
            <p className="text-orange-100 text-sm font-medium">Workspace progress</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-lg border-4 border-cyan-400 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between mb-3">
              <Trophy className="w-10 h-10 text-cyan-500" />
              <span className="px-3 py-1 bg-cyan-100 text-cyan-700 rounded-full text-sm font-bold">
                Level {personalStats?.currentLevel || 1}
              </span>
            </div>
            <p className="text-gray-600 text-sm mb-2 font-medium">Your Level</p>
            <div className="relative">
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full h-3 transition-all duration-1000"
                  style={{ width: `${personalStats?.levelProgress || 0}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {personalStats?.expToNextLevel || 0} EXP to next level
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border-4 border-yellow-400 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between mb-3">
              <Flame className="w-10 h-10 text-orange-500 animate-pulse" />
              <span className="text-3xl font-black text-orange-500">{personalStats?.currentStreak || 0}</span>
            </div>
            <p className="text-gray-600 text-sm font-medium">Day Streak</p>
            <p className="text-xs text-gray-500 mt-1">Longest: {personalStats?.longestStreak || 0} days</p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border-4 border-green-400 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between mb-3">
              <CheckCircle className="w-10 h-10 text-green-500" />
              <span className="text-3xl font-black text-green-600">{personalStats?.tasksCompletedToday || 0}</span>
            </div>
            <p className="text-gray-600 text-sm font-medium">Tasks Today</p>
            <p className="text-xs text-gray-500 mt-1">
              {personalStats?.tasksCompletedThisWeek || 0} this week
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-lg border-4 border-purple-400 hover:shadow-xl transition-all">
            <div className="flex items-center justify-between mb-3">
              <Zap className="w-10 h-10 text-purple-500" />
              <span className="text-3xl font-black text-purple-600">
                {personalStats?.totalExp.toLocaleString() || 0}
              </span>
            </div>
            <p className="text-gray-600 text-sm font-medium">Total EXP</p>
            <p className="text-xs text-gray-500 mt-1">Keep grinding!</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-xl">
                  <Activity className="w-6 h-6 text-blue-600" />
                </div>
                <h2 className="text-2xl font-black text-gray-900">Recent Activity</h2>
              </div>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {activities.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No recent activity yet</p>
                </div>
              ) : (
                activities.map((activity, index) => (
                  <div
                    key={activity.id}
                    className="flex items-start gap-4 p-4 rounded-xl hover:bg-gray-50 transition-all cursor-pointer border border-gray-100"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="p-2 bg-gray-100 rounded-lg">{getActivityIcon(activity.type)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <p className="font-bold text-gray-900">{activity.title}</p>
                          <p className="text-sm text-gray-600 truncate">{activity.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm font-medium text-gray-700">{activity.user.username}</span>
                            {activity.metadata?.exp && (
                              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold flex items-center gap-1">
                                <Zap className="w-3 h-3" />
                                +{activity.metadata.exp} EXP
                              </span>
                            )}
                            {activity.metadata?.priority && (
                              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${getPriorityColor(activity.metadata.priority)}`}>
                                {activity.metadata.priority}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs text-gray-500 whitespace-nowrap">
                          {getRelativeTime(activity.created_at)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-yellow-100 rounded-xl">
                <Award className="w-6 h-6 text-yellow-600" />
              </div>
              <h2 className="text-2xl font-black text-gray-900">Top Performers</h2>
            </div>
            <div className="space-y-3">
              {topPerformers.length === 0 ? (
                <div className="text-center py-12">
                  <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">No data yet</p>
                </div>
              ) : (
                topPerformers.map((performer, index) => (
                  <div
                    key={performer.id}
                    className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                      index === 0
                        ? 'bg-gradient-to-r from-yellow-50 to-yellow-100 border-2 border-yellow-400'
                        : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className="relative">
                      {index < 3 && (
                        <div className={`absolute -top-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                          index === 0 ? 'bg-yellow-400 text-yellow-900' :
                          index === 1 ? 'bg-gray-300 text-gray-700' :
                          'bg-orange-300 text-orange-900'
                        }`}>
                          {index + 1}
                        </div>
                      )}
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                        {performer.username.charAt(0).toUpperCase()}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-gray-900 truncate">{performer.username}</p>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-gray-600">Lvl {performer.current_level}</span>
                        <span className="text-gray-400">•</span>
                        <span className="text-green-600 font-bold">+{performer.weeklyExp} EXP</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <button
            onClick={() => navigate(`/workspace/${workspaceId}/tasks`)}
            className="group bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 text-left"
          >
            <div className="flex items-center justify-between mb-3">
              <Target className="w-10 h-10 text-white" />
              <ArrowRight className="w-6 h-6 text-white/70 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-2xl font-black text-white mb-1">View Tasks</p>
            <p className="text-blue-100 text-sm">Manage your work</p>
          </button>

          <button
            onClick={() => navigate(`/workspace/${workspaceId}/channels`)}
            className="group bg-gradient-to-br from-purple-500 to-purple-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 text-left"
          >
            <div className="flex items-center justify-between mb-3">
              <Hash className="w-10 h-10 text-white" />
              <ArrowRight className="w-6 h-6 text-white/70 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-2xl font-black text-white mb-1">Channels</p>
            <p className="text-purple-100 text-sm">Join conversations</p>
          </button>

          <button
            onClick={() => navigate(`/workspace/${workspaceId}/leaderboard`)}
            className="group bg-gradient-to-br from-yellow-500 to-orange-600 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 text-left"
          >
            <div className="flex items-center justify-between mb-3">
              <Trophy className="w-10 h-10 text-white" />
              <ArrowRight className="w-6 h-6 text-white/70 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-2xl font-black text-white mb-1">Leaderboard</p>
            <p className="text-yellow-100 text-sm">See rankings</p>
          </button>

          <button
            onClick={() => navigate(`/workspace/${workspaceId}/messages`)}
            className="group bg-gradient-to-br from-green-500 to-emerald-700 rounded-2xl p-6 shadow-xl hover:shadow-2xl transition-all hover:scale-105 text-left"
          >
            <div className="flex items-center justify-between mb-3">
              <MessageSquare className="w-10 h-10 text-white" />
              <ArrowRight className="w-6 h-6 text-white/70 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-2xl font-black text-white mb-1">Messages</p>
            <p className="text-green-100 text-sm">Chat with team</p>
          </button>
        </div>
      </div>
    </div>
  );
}
