import { supabase } from './supabase';
import bcrypt from 'bcryptjs';

export interface RegisterData {
  email: string;
  username: string;
  organizationName: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export async function register(data: RegisterData) {
  const passwordHash = await bcrypt.hash(data.password, 10);

  const { data: user, error } = await supabase
    .from('users')
    .insert({
      email: data.email,
      username: data.username,
      password_hash: passwordHash,
    })
    .select()
    .single();

  if (error) throw error;

  await supabase
    .from('user_stats')
    .insert({
      id: user.id,
    });

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .insert({
      name: data.organizationName,
      owner_id: user.id,
    })
    .select()
    .single();

  if (workspaceError) throw workspaceError;

  const { error: memberError } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspace.id,
      user_id: user.id,
      role: 'admin',
    });

  if (memberError) throw memberError;

  return { user, workspaceId: workspace.id };
}

export async function login(data: LoginData) {
  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', data.email)
    .maybeSingle();

  if (error) throw error;
  if (!user) throw new Error('Invalid email or password');

  const validPassword = await bcrypt.compare(data.password, user.password_hash);
  if (!validPassword) throw new Error('Invalid email or password');

  const { data: workspaceMember } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', user.id)
    .maybeSingle();

  return { user, workspaceId: workspaceMember?.workspace_id || null };
}

export async function getCurrentUser(userId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

export async function updateUserProfile(userId: string, updates: {
  username?: string;
  bio?: string;
  avatar_url?: string;
}) {
  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const { data: user, error: fetchError } = await supabase
    .from('users')
    .select('password_hash')
    .eq('id', userId)
    .single();

  if (fetchError) throw fetchError;
  if (!user) throw new Error('User not found');

  const validPassword = await bcrypt.compare(currentPassword, user.password_hash);
  if (!validPassword) throw new Error('Current password is incorrect');

  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  const { error: updateError } = await supabase
    .from('users')
    .update({ password_hash: newPasswordHash })
    .eq('id', userId);

  if (updateError) throw updateError;
}
