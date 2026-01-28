import { supabase } from './supabase';
import { createNotification } from './notifications';

export async function isUserWorkspaceAdmin(workspaceId: string, userId: string): Promise<boolean> {
  const { data: member } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .maybeSingle();

  return member?.role === 'admin' || member?.role === 'owner';
}

export async function getTasks(workspaceId: string, filters?: {
  status?: string;
  assignedTo?: string;
  includeArchived?: boolean;
}) {
  let query = supabase
    .from('tasks')
    .select(`
      *,
      assigned_user:users!tasks_assigned_to_fkey(id, username, avatar_url, current_level),
      created_user:users!tasks_created_by_fkey(id, username)
    `)
    .eq('workspace_id', workspaceId)
    .order('created_at', { ascending: false });

  if (!filters?.includeArchived) {
    query = query.eq('is_archived', false);
  }

  if (filters?.status) {
    query = query.eq('status', filters.status);
  }

  if (filters?.assignedTo) {
    query = query.eq('assigned_to', filters.assignedTo);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
}

export async function createTask(task: {
  workspace_id: string;
  title: string;
  description?: string;
  priority: string;
  exp_reward: number;
  assigned_to?: string;
  created_by: string;
  deadline?: string;
  tags?: string[];
}) {
  const isAdmin = await isUserWorkspaceAdmin(task.workspace_id, task.created_by);
  if (!isAdmin) {
    throw new Error('Only admins can create tasks');
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert(task)
    .select()
    .single();

  if (error) throw error;

  if (task.assigned_to && task.assigned_to !== task.created_by) {
    await createNotification({
      user_id: task.assigned_to,
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `You have been assigned a new task: ${task.title}`,
      link: `/workspace/${task.workspace_id}/tasks`,
    }).catch(err => console.error('Failed to create notification:', err));
  }

  return data;
}

export async function updateTask(taskId: string, updates: {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  exp_reward?: number;
  assigned_to?: string;
  deadline?: string;
  tags?: string[];
}) {
  const { data: oldTask } = await supabase
    .from('tasks')
    .select('status, assigned_to, title, workspace_id, created_by')
    .eq('id', taskId)
    .single();

  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('id', taskId)
    .select()
    .single();

  if (error) throw error;

  if (oldTask && updates.status === 'in_progress' && oldTask.status !== 'in_progress') {
    if (oldTask.created_by) {
      await createNotification({
        user_id: oldTask.created_by,
        type: 'task_status',
        title: 'Task In Progress',
        message: `Task "${oldTask.title}" is now in progress`,
        link: `/workspace/${oldTask.workspace_id}/tasks`,
      }).catch(err => console.error('Failed to create notification:', err));
    }
  }

  if (oldTask && updates.assigned_to && updates.assigned_to !== oldTask.assigned_to && updates.assigned_to !== oldTask.created_by) {
    await createNotification({
      user_id: updates.assigned_to,
      type: 'task_assigned',
      title: 'Task Reassigned to You',
      message: `You have been assigned: ${oldTask.title}`,
      link: `/workspace/${oldTask.workspace_id}/tasks`,
    }).catch(err => console.error('Failed to create notification:', err));
  }

  return data;
}

export async function completeTask(taskId: string, userId: string, workspaceId: string) {
  const isAdmin = await isUserWorkspaceAdmin(workspaceId, userId);
  if (!isAdmin) {
    throw new Error('Only admins can mark tasks as completed');
  }

  const { data: task } = await supabase
    .from('tasks')
    .select('exp_reward, assigned_to')
    .eq('id', taskId)
    .single();

  if (!task) throw new Error('Task not found');

  const now = new Date().toISOString();
  const assignedUserId = task.assigned_to || userId;

  await supabase
    .from('tasks')
    .update({
      status: 'completed',
      completed_at: now,
    })
    .eq('id', taskId);

  await supabase
    .from('task_completions')
    .insert({
      task_id: taskId,
      user_id: assignedUserId,
      exp_earned: task.exp_reward,
      completed_at: now,
    });

  const { data: user } = await supabase
    .from('users')
    .select('total_exp')
    .eq('id', assignedUserId)
    .single();

  const newExp = (user?.total_exp || 0) + task.exp_reward;
  const newLevel = Math.floor(Math.sqrt(newExp / 100)) + 1;

  await supabase
    .from('users')
    .update({
      total_exp: newExp,
      current_level: newLevel,
    })
    .eq('id', assignedUserId);

  const { data: stats } = await supabase
    .from('user_stats')
    .select('*')
    .eq('id', assignedUserId)
    .maybeSingle();

  const today = new Date().toISOString().split('T')[0];
  const lastActivityDate = stats?.last_activity_date;
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  let currentStreak = stats?.current_streak || 0;

  if (lastActivityDate === yesterday) {
    currentStreak += 1;
  } else if (lastActivityDate !== today) {
    currentStreak = 1;
  }

  const longestStreak = Math.max(currentStreak, stats?.longest_streak || 0);

  await supabase
    .from('user_stats')
    .upsert({
      id: assignedUserId,
      total_tasks_completed: (stats?.total_tasks_completed || 0) + 1,
      total_exp_earned: (stats?.total_exp_earned || 0) + task.exp_reward,
      current_streak: currentStreak,
      longest_streak: longestStreak,
      last_activity_date: today,
    });

  if (assignedUserId) {
    await createNotification({
      user_id: assignedUserId,
      type: 'task_completed',
      title: 'Task Completed!',
      message: `You earned ${task.exp_reward} XP! You are now level ${newLevel}.`,
      link: `/workspace/${workspaceId}/tasks`,
    }).catch(err => console.error('Failed to create notification:', err));
  }

  return { newExp, newLevel };
}

export async function archiveTask(taskId: string) {
  const { error } = await supabase
    .from('tasks')
    .update({ is_archived: true })
    .eq('id', taskId);

  if (error) throw error;
}

export async function unarchiveTask(taskId: string) {
  const { error } = await supabase
    .from('tasks')
    .update({ is_archived: false })
    .eq('id', taskId);

  if (error) throw error;
}

export async function deleteTask(taskId: string, workspaceId: string, userId: string) {
  const isAdmin = await isUserWorkspaceAdmin(workspaceId, userId);
  if (!isAdmin) {
    throw new Error('Only admins can delete tasks');
  }

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId);

  if (error) throw error;
}
