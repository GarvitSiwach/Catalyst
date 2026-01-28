import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Trophy, Medal, TrendingUp, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type LeaderboardEntry = {
  user_id: string;
  username: string;
  avatar_url: string | null;
  total_exp: number;
  current_level: number;
  tasks_completed: number;
  current_streak: number;
};

export default function LeaderboardPage() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [timePeriod, setTimePeriod] = useState<'all' | 'month' | 'week'>('all');

  useEffect(() => {
    loadLeaderboard();
  }, [workspaceId, timePeriod]);

  const loadLeaderboard = async () => {
    try {
      const { data: members } = await supabase
        .from('workspace_members')
        .select(`
          user_id,
          users (
            id,
            username,
            avatar_url,
            total_exp,
            current_level
          )
        `)
        .eq('workspace_id', workspaceId!);

      if (!members) return;

      const leaderboardData = await Promise.all(
        members.map(async (member: any) => {
          const { data: stats } = await supabase
            .from('user_stats')
            .select('*')
            .eq('id', member.users.id)
            .maybeSingle();

          return {
            user_id: member.users.id,
            username: member.users.username,
            avatar_url: member.users.avatar_url,
            total_exp: member.users.total_exp,
            current_level: member.users.current_level,
            tasks_completed: stats?.total_tasks_completed || 0,
            current_streak: stats?.current_streak || 0,
          };
        })
      );

      leaderboardData.sort((a, b) => b.total_exp - a.total_exp);
      setLeaderboard(leaderboardData);
    } catch (err) {
      console.error('Error loading leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return <Trophy className="w-6 h-6 text-yellow-500" />;
      case 2: return <Medal className="w-6 h-6 text-gray-400" />;
      case 3: return <Medal className="w-6 h-6 text-orange-600" />;
      default: return <span className="text-gray-600 font-semibold">#{rank}</span>;
    }
  };

  const getRankBg = (rank: number) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-300';
      case 2: return 'bg-gradient-to-r from-gray-50 to-gray-100 border-gray-300';
      case 3: return 'bg-gradient-to-r from-orange-50 to-orange-100 border-orange-300';
      default: return 'bg-white border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-gray-600">Loading leaderboard...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-5 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-yellow-600 to-yellow-800 bg-clip-text text-transparent flex items-center gap-3">
              <Trophy className="w-8 h-8 text-yellow-600" />
              Leaderboard
            </h1>
            <p className="text-gray-600 mt-1">See who's leading the pack</p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setTimePeriod('week')}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                timePeriod === 'week'
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              This Week
            </button>
            <button
              onClick={() => setTimePeriod('month')}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                timePeriod === 'month'
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              This Month
            </button>
            <button
              onClick={() => setTimePeriod('all')}
              className={`px-4 py-2 rounded-xl font-medium transition-all ${
                timePeriod === 'all'
                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/30'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Time
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="max-w-4xl mx-auto space-y-3">
          {leaderboard.map((entry, index) => {
            const rank = index + 1;
            return (
              <div
                key={entry.user_id}
                className={`rounded-2xl border-2 p-6 transition-all hover:shadow-xl hover:scale-[1.02] ${getRankBg(rank)}`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-12">
                    {getRankIcon(rank)}
                  </div>

                  <div className="w-14 h-14 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {entry.username[0].toUpperCase()}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-lg">{entry.username}</h3>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <span className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-blue-500" />
                        Level {entry.current_level}
                      </span>
                      <span className="flex items-center gap-1">
                        <Trophy className="w-4 h-4 text-yellow-500" />
                        {entry.total_exp} EXP
                      </span>
                      <span>{entry.tasks_completed} tasks</span>
                      {entry.current_streak > 0 && (
                        <span className="flex items-center gap-1 text-orange-600 font-medium">
                          🔥 {entry.current_streak} day streak
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end">
                    <div className="text-2xl font-bold text-gray-900">{entry.total_exp}</div>
                    <div className="text-sm text-gray-500">Total EXP</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm text-gray-600">Progress to Level {entry.current_level + 1}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all"
                      style={{
                        width: `${
                          ((entry.total_exp - Math.pow(entry.current_level - 1, 2) * 100) /
                            (Math.pow(entry.current_level, 2) * 100 - Math.pow(entry.current_level - 1, 2) * 100)) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
