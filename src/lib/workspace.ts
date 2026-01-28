import { supabase } from './supabase';
import { createNotification } from './notifications';

export async function createWorkspace(name: string, description: string, userId: string) {
  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .insert({
      name,
      description,
      owner_id: userId,
    })
    .select()
    .single();

  if (workspaceError) throw workspaceError;

  const { error: memberError } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspace.id,
      user_id: userId,
      role: 'admin',
    });

  if (memberError) throw memberError;

  const { error: channelError } = await supabase
    .from('channels')
    .insert({
      workspace_id: workspace.id,
      name: 'general',
      description: 'General discussions',
      type: 'public',
      created_by: userId,
    });

  if (channelError) throw channelError;

  return workspace;
}

export async function getUserWorkspaces(userId: string) {
  const { data, error } = await supabase
    .from('workspace_members')
    .select(`
      workspace_id,
      role,
      workspaces (*)
    `)
    .eq('user_id', userId);

  if (error) throw error;

  return data.map(item => ({
    ...item.workspaces,
    memberRole: item.role
  }));
}

export async function getWorkspaceMembers(workspaceId: string) {
  const { data, error } = await supabase
    .from('workspace_members')
    .select(`
      id,
      role,
      joined_at,
      users (
        id,
        username,
        email,
        avatar_url,
        total_exp,
        current_level
      )
    `)
    .eq('workspace_id', workspaceId);

  if (error) throw error;
  return data;
}

export async function addWorkspaceMember(workspaceId: string, userId: string, role: string = 'member') {
  const { data, error } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspaceId,
      user_id: userId,
      role,
    })
    .select()
    .single();

  if (error) throw error;

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('name')
    .eq('id', workspaceId)
    .single();

  if (workspace) {
    await createNotification({
      user_id: userId,
      type: 'workspace_invite',
      title: 'Added to Workspace',
      message: `You have been added to ${workspace.name}`,
      link: `/workspace/${workspaceId}`,
    }).catch(err => console.error('Failed to create notification:', err));
  }

  return data;
}

export async function removeWorkspaceMember(workspaceId: string, userId: string) {
  const { error } = await supabase
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function searchUsers(query: string, excludeIds: string[] = []) {
  let queryBuilder = supabase
    .from('users')
    .select('id, username, email, avatar_url, total_exp, current_level')
    .or(`username.ilike.%${query}%,email.ilike.%${query}%`)
    .limit(10);

  if (excludeIds.length > 0) {
    queryBuilder = queryBuilder.not('id', 'in', `(${excludeIds.join(',')})`);
  }

  const { data, error } = await queryBuilder;

  if (error) throw error;
  return data;
}
