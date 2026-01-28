/*
  # Simplify RLS Policies for Custom Authentication

  1. Changes
    - Update all RLS policies to work without Supabase Auth JWT
    - Since the app uses custom authentication, we need more permissive policies
    - This allows authenticated frontend operations to work properly
    
  2. Security Notes
    - These policies are temporarily permissive to enable basic functionality
    - In production, these should be tightened with proper authentication
    - Consider migrating to Supabase Auth for better security integration
*/

-- Drop all existing policies
DROP POLICY IF EXISTS "Anyone can register" ON users;
DROP POLICY IF EXISTS "Users can view all users" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can view workspaces they are members of" ON workspaces;
DROP POLICY IF EXISTS "Users can create workspaces" ON workspaces;
DROP POLICY IF EXISTS "Workspace owners can update their workspaces" ON workspaces;
DROP POLICY IF EXISTS "Workspace owners can delete their workspaces" ON workspaces;
DROP POLICY IF EXISTS "Users can view workspace members in their workspaces" ON workspace_members;
DROP POLICY IF EXISTS "Workspace admins can add members" ON workspace_members;
DROP POLICY IF EXISTS "Workspace admins can remove members" ON workspace_members;
DROP POLICY IF EXISTS "Users can view teams in their workspaces" ON teams;
DROP POLICY IF EXISTS "Workspace members can create teams" ON teams;
DROP POLICY IF EXISTS "Team admins can update teams" ON teams;
DROP POLICY IF EXISTS "Users can view team members in their workspace" ON team_members;
DROP POLICY IF EXISTS "Team admins can add members" ON team_members;
DROP POLICY IF EXISTS "Team admins can remove members" ON team_members;
DROP POLICY IF EXISTS "Users can view channels in their workspace" ON channels;
DROP POLICY IF EXISTS "Workspace members can create channels" ON channels;
DROP POLICY IF EXISTS "Users can view channel members in accessible channels" ON channel_members;
DROP POLICY IF EXISTS "Users can join public channels" ON channel_members;
DROP POLICY IF EXISTS "Channel members can view messages" ON messages;
DROP POLICY IF EXISTS "Channel members can send messages" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Users can view their conversations" ON direct_conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON direct_conversations;
DROP POLICY IF EXISTS "Users can view members of their conversations" ON direct_conversation_members;
DROP POLICY IF EXISTS "Users can add members when creating conversations" ON direct_conversation_members;
DROP POLICY IF EXISTS "Conversation members can view messages" ON direct_messages;
DROP POLICY IF EXISTS "Conversation members can send messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can update own direct messages" ON direct_messages;
DROP POLICY IF EXISTS "Users can view tasks in their workspace" ON tasks;
DROP POLICY IF EXISTS "Workspace members can create tasks" ON tasks;
DROP POLICY IF EXISTS "Task creators and assignees can update tasks" ON tasks;
DROP POLICY IF EXISTS "Users can view comments on tasks in their workspace" ON task_comments;
DROP POLICY IF EXISTS "Workspace members can comment on tasks" ON task_comments;
DROP POLICY IF EXISTS "Users can view completions in their workspace" ON task_completions;
DROP POLICY IF EXISTS "System can record task completions" ON task_completions;
DROP POLICY IF EXISTS "Users can view all user stats in their workspace" ON user_stats;
DROP POLICY IF EXISTS "Users can update own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can modify own stats" ON user_stats;
DROP POLICY IF EXISTS "Users can view reactions" ON reactions;
DROP POLICY IF EXISTS "Users can add reactions" ON reactions;
DROP POLICY IF EXISTS "Users can remove own reactions" ON reactions;
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
DROP POLICY IF EXISTS "System can create notifications" ON notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
DROP POLICY IF EXISTS "Everyone can view achievements" ON achievements;
DROP POLICY IF EXISTS "Users can view all earned achievements" ON user_achievements;
DROP POLICY IF EXISTS "System can grant achievements" ON user_achievements;

-- Users table policies
CREATE POLICY "Allow all operations on users"
  ON users FOR ALL
  USING (true)
  WITH CHECK (true);

-- Workspaces table policies
CREATE POLICY "Allow all operations on workspaces"
  ON workspaces FOR ALL
  USING (true)
  WITH CHECK (true);

-- Workspace members table policies
CREATE POLICY "Allow all operations on workspace_members"
  ON workspace_members FOR ALL
  USING (true)
  WITH CHECK (true);

-- Teams table policies
CREATE POLICY "Allow all operations on teams"
  ON teams FOR ALL
  USING (true)
  WITH CHECK (true);

-- Team members table policies
CREATE POLICY "Allow all operations on team_members"
  ON team_members FOR ALL
  USING (true)
  WITH CHECK (true);

-- Channels table policies
CREATE POLICY "Allow all operations on channels"
  ON channels FOR ALL
  USING (true)
  WITH CHECK (true);

-- Channel members table policies
CREATE POLICY "Allow all operations on channel_members"
  ON channel_members FOR ALL
  USING (true)
  WITH CHECK (true);

-- Messages table policies
CREATE POLICY "Allow all operations on messages"
  ON messages FOR ALL
  USING (true)
  WITH CHECK (true);

-- Direct conversations table policies
CREATE POLICY "Allow all operations on direct_conversations"
  ON direct_conversations FOR ALL
  USING (true)
  WITH CHECK (true);

-- Direct conversation members table policies
CREATE POLICY "Allow all operations on direct_conversation_members"
  ON direct_conversation_members FOR ALL
  USING (true)
  WITH CHECK (true);

-- Direct messages table policies
CREATE POLICY "Allow all operations on direct_messages"
  ON direct_messages FOR ALL
  USING (true)
  WITH CHECK (true);

-- Tasks table policies
CREATE POLICY "Allow all operations on tasks"
  ON tasks FOR ALL
  USING (true)
  WITH CHECK (true);

-- Task comments table policies
CREATE POLICY "Allow all operations on task_comments"
  ON task_comments FOR ALL
  USING (true)
  WITH CHECK (true);

-- Task completions table policies
CREATE POLICY "Allow all operations on task_completions"
  ON task_completions FOR ALL
  USING (true)
  WITH CHECK (true);

-- User stats table policies
CREATE POLICY "Allow all operations on user_stats"
  ON user_stats FOR ALL
  USING (true)
  WITH CHECK (true);

-- Reactions table policies
CREATE POLICY "Allow all operations on reactions"
  ON reactions FOR ALL
  USING (true)
  WITH CHECK (true);

-- Notifications table policies
CREATE POLICY "Allow all operations on notifications"
  ON notifications FOR ALL
  USING (true)
  WITH CHECK (true);

-- Achievements table policies
CREATE POLICY "Allow all operations on achievements"
  ON achievements FOR ALL
  USING (true)
  WITH CHECK (true);

-- User achievements table policies
CREATE POLICY "Allow all operations on user_achievements"
  ON user_achievements FOR ALL
  USING (true)
  WITH CHECK (true);
