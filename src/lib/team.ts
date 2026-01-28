import { supabase } from './supabase';
import bcrypt from 'bcryptjs';

export async function createTeamMember(
  workspaceId: string,
  adminUserId: string,
  memberData: {
    email: string;
    username: string;
    password: string;
  }
) {
  const isAdmin = await isUserAdmin(workspaceId, adminUserId);
  if (!isAdmin) {
    throw new Error('Only admins can add team members');
  }

  const { data: existingUser } = await supabase
    .from('users')
    .select('id')
    .eq('email', memberData.email)
    .maybeSingle();

  if (existingUser) {
    throw new Error('A user with this email already exists');
  }

  const passwordHash = await bcrypt.hash(memberData.password, 10);

  const { data: newUser, error: userError } = await supabase
    .from('users')
    .insert({
      email: memberData.email,
      username: memberData.username,
      password_hash: passwordHash,
    })
    .select()
    .single();

  if (userError) throw userError;

  await supabase.from('user_stats').insert({
    id: newUser.id,
  });

  const { error: memberError } = await supabase
    .from('workspace_members')
    .insert({
      workspace_id: workspaceId,
      user_id: newUser.id,
      role: 'member',
    });

  if (memberError) throw memberError;

  return newUser;
}

async function isUserAdmin(workspaceId: string, userId: string): Promise<boolean> {
  const { data: member, error } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Error checking admin status:', error);
    return false;
  }

  return member?.role === 'admin' || member?.role === 'owner';
}
