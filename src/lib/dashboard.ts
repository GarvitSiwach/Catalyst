import { supabase } from './supabase';

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  todoTasks: number;
  completionRate: number;
  totalMembers: number;
  totalChannels: number;
  totalWorkspaceExp: number;
}

export interface PersonalStats {
  currentLevel: number;
  totalExp: number;
  currentStreak: number;
  longestStreak: number;
  tasksCompletedToday: number;
  tasksCompletedThisWeek: number;
  expToNextLevel: number;
  levelProgress: number;
}

export interface ActivityItem {
  id: string;
  type: 'task_completed' | 'task_created' | 'member_joined' | 'channel_created';
  title: string;
  description: string;
  user: {
    id: string;
    username: string;
    avatar_url: string | null;
  };
  metadata?: {
    exp?: number;
    priority?: string;
    status?: string;
  };
  created_at: string;
}

export interface TaskTrend {
  date: string;
  completed: number;
  created: number;
}

export async function getDashboardStats(workspaceId: string): Promise<DashboardStats> {
  const { data: tasks } = await supabase
    .from('tasks')
    .select('status, exp_reward')
    .eq('workspace_id', workspaceId);

  const { data: members } = await supabase
    .from('workspace_members')
    .select('id')
    .eq('workspace_id', workspaceId);

  const { data: channels } = await supabase
    .from('channels')
    .select('id')
    .eq('workspace_id', workspaceId);

  const totalTasks = tasks?.length || 0;
  const completedTasks = tasks?.filter(t => t.status === 'completed').length || 0;
  const inProgressTasks = tasks?.filter(t => t.status === 'in_progress').length || 0;
  const todoTasks = tasks?.filter(t => t.status === 'todo').length || 0;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
  const totalWorkspaceExp = tasks?.reduce((sum, task) => sum + (task.exp_reward || 0), 0) || 0;

  return {
    totalTasks,
    completedTasks,
    inProgressTasks,
    todoTasks,
    completionRate,
    totalMembers: members?.length || 0,
    totalChannels: channels?.length || 0,
    totalWorkspaceExp,
  };
}

export async function getPersonalStats(userId: string): Promise<PersonalStats> {
  const { data: user } = await supabase
    .from('users')
    .select('total_exp, current_level')
    .eq('id', userId)
    .maybeSingle();

  const { data: userStats } = await supabase
    .from('user_stats')
    .select('current_streak, longest_streak, total_tasks_completed')
    .eq('id', userId)
    .maybeSingle();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data: todayCompletions } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', userId)
    .gte('completed_at', today.toISOString());

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  weekAgo.setHours(0, 0, 0, 0);

  const { data: weekCompletions } = await supabase
    .from('task_completions')
    .select('id')
    .eq('user_id', userId)
    .gte('completed_at', weekAgo.toISOString());

  const currentLevel = user?.current_level || 1;
  const totalExp = user?.total_exp || 0;
  const expForNextLevel = currentLevel * 100;
  const expInCurrentLevel = totalExp % 100;
  const levelProgress = Math.round((expInCurrentLevel / expForNextLevel) * 100);

  return {
    currentLevel,
    totalExp,
    currentStreak: userStats?.current_streak || 0,
    longestStreak: userStats?.longest_streak || 0,
    tasksCompletedToday: todayCompletions?.length || 0,
    tasksCompletedThisWeek: weekCompletions?.length || 0,
    expToNextLevel: expForNextLevel - expInCurrentLevel,
    levelProgress,
  };
}

export async function getRecentActivity(workspaceId: string, limit: number = 10): Promise<ActivityItem[]> {
  const activities: ActivityItem[] = [];

  const { data: completions } = await supabase
    .from('task_completions')
    .select(`
      id,
      exp_earned,
      completed_at,
      task_id,
      tasks!inner(title, workspace_id, priority),
      users!inner(id, username, avatar_url)
    `)
    .eq('tasks.workspace_id', workspaceId)
    .order('completed_at', { ascending: false })
    .limit(limit);

  if (completions) {
    completions.forEach((completion: any) => {
      activities.push({
        id: completion.id,
        type: 'task_completed',
        title: 'Task Completed',
        description: completion.tasks.title,
        user: {
          id: completion.users.id,
          username: completion.users.username,
          avatar_url: completion.users.avatar_url,
        },
        metadata: {
          exp: completion.exp_earned,
          priority: completion.tasks.priority,
        },
        created_at: completion.completed_at,
      });
    });
  }

  const { data: newTasks } = await supabase
    .from('tasks')
    .select(`
      id,
      title,
      priority,
      created_at,
      users!tasks_created_by_fkey(id, username, avatar_url)
    `)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false })
    .limit(5);

  if (newTasks) {
    newTasks.forEach((task: any) => {
      activities.push({
        id: task.id,
        type: 'task_created',
        title: 'New Task Created',
        description: task.title,
        user: {
          id: task.users.id,
          username: task.users.username,
          avatar_url: task.users.avatar_url,
        },
        metadata: {
          priority: task.priority,
        },
        created_at: task.created_at,
      });
    });
  }

  activities.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return activities.slice(0, limit);
}

export async function getTaskTrends(workspaceId: string, days: number = 7): Promise<TaskTrend[]> {
  const trends: TaskTrend[] = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const nextDay = new Date(date);
    nextDay.setDate(nextDay.getDate() + 1);

    const { data: completedTasks } = await supabase
      .from('tasks')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('status', 'completed')
      .gte('completed_at', date.toISOString())
      .lt('completed_at', nextDay.toISOString());

    const { data: createdTasks } = await supabase
      .from('tasks')
      .select('id')
      .eq('workspace_id', workspaceId)
      .gte('created_at', date.toISOString())
      .lt('created_at', nextDay.toISOString());

    trends.push({
      date: date.toISOString().split('T')[0],
      completed: completedTasks?.length || 0,
      created: createdTasks?.length || 0,
    });
  }

  return trends;
}

export async function getTopPerformers(workspaceId: string, limit: number = 5) {
  const { data: members } = await supabase
    .from('workspace_members')
    .select(`
      user_id,
      users!inner(id, username, avatar_url, total_exp, current_level)
    `)
    .eq('workspace_id', workspaceId);

  if (!members) return [];

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const performersWithStats = await Promise.all(
    members.map(async (member: any) => {
      const { data: weeklyCompletions } = await supabase
        .from('task_completions')
        .select('exp_earned')
        .eq('user_id', member.user_id)
        .gte('completed_at', weekAgo.toISOString());

      const weeklyExp = weeklyCompletions?.reduce((sum, c) => sum + c.exp_earned, 0) || 0;
      const tasksCompleted = weeklyCompletions?.length || 0;

      return {
        id: member.users.id,
        username: member.users.username,
        avatar_url: member.users.avatar_url,
        total_exp: member.users.total_exp,
        current_level: member.users.current_level,
        weeklyExp,
        tasksCompleted,
      };
    })
  );

  return performersWithStats
    .sort((a, b) => b.weeklyExp - a.weeklyExp)
    .slice(0, limit);
}
