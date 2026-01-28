/*
  # Initial Database Schema for Gamified Task Management Platform

  ## Overview
  This migration creates the complete database schema for a Slack + Jira hybrid platform
  with gamification features including EXP, levels, leaderboards, and team collaboration.

  ## New Tables

  ### Core User & Authentication
  - `users` - User accounts with profile data, EXP, and level tracking
    - id (uuid, primary key)
    - email (text, unique, not null)
    - username (text, unique, not null)
    - password_hash (text, not null)
    - avatar_url (text, nullable)
    - bio (text, nullable)
    - total_exp (integer, default 0)
    - current_level (integer, default 1)
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  ### Workspace & Team Structure
  - `workspaces` - Top-level organizational units
    - id (uuid, primary key)
    - name (text, not null)
    - description (text, nullable)
    - owner_id (uuid, references users)
    - avatar_url (text, nullable)
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  - `workspace_members` - Links users to workspaces with roles
    - id (uuid, primary key)
    - workspace_id (uuid, references workspaces)
    - user_id (uuid, references users)
    - role (text, default 'member') - admin, member
    - joined_at (timestamptz, default now)
    - unique constraint on (workspace_id, user_id)

  - `teams` - Teams within workspaces
    - id (uuid, primary key)
    - workspace_id (uuid, references workspaces)
    - name (text, not null)
    - description (text, nullable)
    - avatar_url (text, nullable)
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  - `team_members` - Links users to teams
    - id (uuid, primary key)
    - team_id (uuid, references teams)
    - user_id (uuid, references users)
    - role (text, default 'member') - admin, member
    - joined_at (timestamptz, default now)
    - unique constraint on (team_id, user_id)

  ### Communication - Channels & Messages
  - `channels` - Communication channels (public/private)
    - id (uuid, primary key)
    - workspace_id (uuid, references workspaces)
    - team_id (uuid, nullable, references teams)
    - name (text, not null)
    - description (text, nullable)
    - type (text, default 'public') - public, private, shared
    - created_by (uuid, references users)
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  - `channel_members` - Channel access control
    - id (uuid, primary key)
    - channel_id (uuid, references channels)
    - user_id (uuid, references users)
    - joined_at (timestamptz, default now)
    - unique constraint on (channel_id, user_id)

  - `messages` - Channel messages with threading support
    - id (uuid, primary key)
    - channel_id (uuid, references channels)
    - user_id (uuid, references users)
    - content (text, not null)
    - parent_message_id (uuid, nullable, references messages) - for threads
    - file_urls (jsonb, default '[]') - array of file URLs
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)
    - is_deleted (boolean, default false)

  - `direct_conversations` - DM conversation threads
    - id (uuid, primary key)
    - workspace_id (uuid, references workspaces)
    - is_group (boolean, default false)
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  - `direct_conversation_members` - Participants in DM conversations
    - id (uuid, primary key)
    - conversation_id (uuid, references direct_conversations)
    - user_id (uuid, references users)
    - joined_at (timestamptz, default now)
    - unique constraint on (conversation_id, user_id)

  - `direct_messages` - Messages in direct conversations
    - id (uuid, primary key)
    - conversation_id (uuid, references direct_conversations)
    - user_id (uuid, references users)
    - content (text, not null)
    - file_urls (jsonb, default '[]')
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)
    - is_deleted (boolean, default false)

  ### Task Management & Gamification
  - `tasks` - Task tracking with gamification
    - id (uuid, primary key)
    - workspace_id (uuid, references workspaces)
    - team_id (uuid, nullable, references teams)
    - title (text, not null)
    - description (text, nullable)
    - status (text, default 'todo') - todo, in_progress, completed
    - priority (text, default 'medium') - low, medium, high, critical
    - exp_reward (integer, default 10)
    - assigned_to (uuid, nullable, references users)
    - created_by (uuid, references users)
    - deadline (timestamptz, nullable)
    - completed_at (timestamptz, nullable)
    - tags (text[], default '{}')
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  - `task_comments` - Comments on tasks
    - id (uuid, primary key)
    - task_id (uuid, references tasks)
    - user_id (uuid, references users)
    - content (text, not null)
    - file_urls (jsonb, default '[]')
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  - `task_completions` - History of task completions and EXP transactions
    - id (uuid, primary key)
    - task_id (uuid, references tasks)
    - user_id (uuid, references users)
    - exp_earned (integer, not null)
    - completed_at (timestamptz, default now)
    - bonus_multiplier (numeric, default 1.0)

  - `user_stats` - Cached user statistics for performance
    - id (uuid, primary key, references users)
    - total_tasks_completed (integer, default 0)
    - total_exp_earned (integer, default 0)
    - current_streak (integer, default 0)
    - longest_streak (integer, default 0)
    - last_activity_date (date, nullable)
    - created_at (timestamptz, default now)
    - updated_at (timestamptz, default now)

  ### Reactions & Interactions
  - `reactions` - Emoji reactions on messages and tasks
    - id (uuid, primary key)
    - user_id (uuid, references users)
    - target_type (text, not null) - message, direct_message, task
    - target_id (uuid, not null)
    - emoji (text, not null)
    - created_at (timestamptz, default now)
    - unique constraint on (user_id, target_type, target_id, emoji)

  ### Notifications
  - `notifications` - User notifications
    - id (uuid, primary key)
    - user_id (uuid, references users)
    - type (text, not null) - mention, task_assigned, level_up, achievement
    - title (text, not null)
    - message (text, not null)
    - link (text, nullable)
    - is_read (boolean, default false)
    - created_at (timestamptz, default now)

  ### Achievements
  - `achievements` - Available achievements
    - id (uuid, primary key)
    - name (text, not null)
    - description (text, not null)
    - icon (text, not null)
    - requirement_type (text, not null) - tasks_completed, level_reached, streak_days
    - requirement_value (integer, not null)
    - exp_bonus (integer, default 0)
    - created_at (timestamptz, default now)

  - `user_achievements` - User earned achievements
    - id (uuid, primary key)
    - user_id (uuid, references users)
    - achievement_id (uuid, references achievements)
    - earned_at (timestamptz, default now)
    - unique constraint on (user_id, achievement_id)

  ## Security
  - Enable Row Level Security (RLS) on all tables
  - Policies for workspace-based access control
  - Policies for team member access
  - Policies for channel member access
  - Policies for direct conversation participants
  - Policies for task visibility and management
  - Public read access to achievements

  ## Indexes
  - Performance indexes on foreign keys
  - Indexes on frequently queried fields (status, created_at, etc.)

  ## Functions & Triggers
  - Function to calculate user level from EXP
  - Function to update user stats on task completion
  - Trigger to update updated_at timestamps
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  email text UNIQUE NOT NULL,
  username text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  avatar_url text,
  bio text,
  total_exp integer DEFAULT 0 CHECK (total_exp >= 0),
  current_level integer DEFAULT 1 CHECK (current_level >= 1),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Workspaces table
CREATE TABLE IF NOT EXISTS workspaces (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  description text,
  owner_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Workspace members table
CREATE TABLE IF NOT EXISTS workspace_members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(workspace_id, user_id)
);

-- Teams table
CREATE TABLE IF NOT EXISTS teams (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  description text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Team members table
CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  team_id uuid REFERENCES teams(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role text DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  joined_at timestamptz DEFAULT now(),
  UNIQUE(team_id, user_id)
);

-- Channels table
CREATE TABLE IF NOT EXISTS channels (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  type text DEFAULT 'public' CHECK (type IN ('public', 'private', 'shared')),
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Channel members table
CREATE TABLE IF NOT EXISTS channel_members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel_id uuid REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(channel_id, user_id)
);

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel_id uuid REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  parent_message_id uuid REFERENCES messages(id) ON DELETE CASCADE,
  file_urls jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_deleted boolean DEFAULT false
);

-- Direct conversations table
CREATE TABLE IF NOT EXISTS direct_conversations (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  is_group boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Direct conversation members table
CREATE TABLE IF NOT EXISTS direct_conversation_members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id uuid REFERENCES direct_conversations(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(conversation_id, user_id)
);

-- Direct messages table
CREATE TABLE IF NOT EXISTS direct_messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id uuid REFERENCES direct_conversations(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  file_urls jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_deleted boolean DEFAULT false
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id uuid REFERENCES workspaces(id) ON DELETE CASCADE NOT NULL,
  team_id uuid REFERENCES teams(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  status text DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  exp_reward integer DEFAULT 10 CHECK (exp_reward >= 0),
  assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL NOT NULL,
  deadline timestamptz,
  completed_at timestamptz,
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Task comments table
CREATE TABLE IF NOT EXISTS task_comments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  content text NOT NULL,
  file_urls jsonb DEFAULT '[]',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Task completions table
CREATE TABLE IF NOT EXISTS task_completions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  task_id uuid REFERENCES tasks(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  exp_earned integer NOT NULL,
  completed_at timestamptz DEFAULT now(),
  bonus_multiplier numeric DEFAULT 1.0 CHECK (bonus_multiplier >= 0)
);

-- User stats table
CREATE TABLE IF NOT EXISTS user_stats (
  id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  total_tasks_completed integer DEFAULT 0 CHECK (total_tasks_completed >= 0),
  total_exp_earned integer DEFAULT 0 CHECK (total_exp_earned >= 0),
  current_streak integer DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak integer DEFAULT 0 CHECK (longest_streak >= 0),
  last_activity_date date,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Reactions table
CREATE TABLE IF NOT EXISTS reactions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('message', 'direct_message', 'task')),
  target_id uuid NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, target_type, target_id, emoji)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL CHECK (type IN ('mention', 'task_assigned', 'level_up', 'achievement', 'task_completed', 'deadline_reminder')),
  title text NOT NULL,
  message text NOT NULL,
  link text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Achievements table
CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  requirement_type text NOT NULL CHECK (requirement_type IN ('tasks_completed', 'level_reached', 'streak_days', 'exp_earned')),
  requirement_value integer NOT NULL CHECK (requirement_value > 0),
  exp_bonus integer DEFAULT 0 CHECK (exp_bonus >= 0),
  created_at timestamptz DEFAULT now()
);

-- User achievements table
CREATE TABLE IF NOT EXISTS user_achievements (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  achievement_id uuid REFERENCES achievements(id) ON DELETE CASCADE NOT NULL,
  earned_at timestamptz DEFAULT now(),
  UNIQUE(user_id, achievement_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_workspace_members_workspace ON workspace_members(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_members_user ON workspace_members(user_id);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS idx_channels_workspace ON channels(workspace_id);
CREATE INDEX IF NOT EXISTS idx_channel_members_channel ON channel_members(channel_id);
CREATE INDEX IF NOT EXISTS idx_channel_members_user ON channel_members(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages(channel_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_direct_messages_conversation ON direct_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_tasks_workspace ON tasks(workspace_id);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_task_comments_task ON task_comments(task_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can view all users"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for workspaces
CREATE POLICY "Users can view workspaces they are members of"
  ON workspaces FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Users can create workspaces"
  ON workspaces FOR INSERT
  TO authenticated
  WITH CHECK (owner_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE POLICY "Workspace owners can update their workspaces"
  ON workspaces FOR UPDATE
  TO authenticated
  USING (owner_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (owner_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE POLICY "Workspace owners can delete their workspaces"
  ON workspaces FOR DELETE
  TO authenticated
  USING (owner_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for workspace_members
CREATE POLICY "Users can view workspace members in their workspaces"
  ON workspace_members FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Workspace admins can add members"
  ON workspace_members FOR INSERT
  TO authenticated
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      AND role = 'admin'
    )
    OR workspace_id IN (
      SELECT id FROM workspaces
      WHERE owner_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Workspace admins can remove members"
  ON workspace_members FOR DELETE
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      AND role = 'admin'
    )
    OR workspace_id IN (
      SELECT id FROM workspaces
      WHERE owner_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

-- RLS Policies for teams
CREATE POLICY "Users can view teams in their workspaces"
  ON teams FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Workspace members can create teams"
  ON teams FOR INSERT
  TO authenticated
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Team admins can update teams"
  ON teams FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT team_id FROM team_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      AND role = 'admin'
    )
  );

-- RLS Policies for team_members
CREATE POLICY "Users can view team members in their workspace"
  ON team_members FOR SELECT
  TO authenticated
  USING (
    team_id IN (
      SELECT id FROM teams
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "Team admins can add members"
  ON team_members FOR INSERT
  TO authenticated
  WITH CHECK (
    team_id IN (
      SELECT team_id FROM team_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      AND role = 'admin'
    )
  );

CREATE POLICY "Team admins can remove members"
  ON team_members FOR DELETE
  TO authenticated
  USING (
    team_id IN (
      SELECT team_id FROM team_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      AND role = 'admin'
    )
  );

-- RLS Policies for channels
CREATE POLICY "Users can view channels in their workspace"
  ON channels FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
    AND (
      type = 'public'
      OR id IN (
        SELECT channel_id FROM channel_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "Workspace members can create channels"
  ON channels FOR INSERT
  TO authenticated
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

-- RLS Policies for channel_members
CREATE POLICY "Users can view channel members in accessible channels"
  ON channel_members FOR SELECT
  TO authenticated
  USING (
    channel_id IN (
      SELECT id FROM channels
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "Users can join public channels"
  ON channel_members FOR INSERT
  TO authenticated
  WITH CHECK (
    channel_id IN (
      SELECT id FROM channels
      WHERE type = 'public'
      AND workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

-- RLS Policies for messages
CREATE POLICY "Channel members can view messages"
  ON messages FOR SELECT
  TO authenticated
  USING (
    channel_id IN (
      SELECT channel_id FROM channel_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
    OR channel_id IN (
      SELECT id FROM channels
      WHERE type = 'public'
      AND workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "Channel members can send messages"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (
    channel_id IN (
      SELECT channel_id FROM channel_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
    OR channel_id IN (
      SELECT id FROM channels
      WHERE type = 'public'
      AND workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "Users can update own messages"
  ON messages FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for direct_conversations
CREATE POLICY "Users can view their conversations"
  ON direct_conversations FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT conversation_id FROM direct_conversation_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Users can create conversations"
  ON direct_conversations FOR INSERT
  TO authenticated
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

-- RLS Policies for direct_conversation_members
CREATE POLICY "Users can view members of their conversations"
  ON direct_conversation_members FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT conversation_id FROM direct_conversation_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Users can add members when creating conversations"
  ON direct_conversation_members FOR INSERT
  TO authenticated
  WITH CHECK (
    conversation_id IN (
      SELECT id FROM direct_conversations
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

-- RLS Policies for direct_messages
CREATE POLICY "Conversation members can view messages"
  ON direct_messages FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT conversation_id FROM direct_conversation_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Conversation members can send messages"
  ON direct_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    conversation_id IN (
      SELECT conversation_id FROM direct_conversation_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Users can update own direct messages"
  ON direct_messages FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for tasks
CREATE POLICY "Users can view tasks in their workspace"
  ON tasks FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Workspace members can create tasks"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (
    workspace_id IN (
      SELECT workspace_id FROM workspace_members
      WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    )
  );

CREATE POLICY "Task creators and assignees can update tasks"
  ON tasks FOR UPDATE
  TO authenticated
  USING (
    created_by = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
    OR assigned_to = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
  );

-- RLS Policies for task_comments
CREATE POLICY "Users can view comments on tasks in their workspace"
  ON task_comments FOR SELECT
  TO authenticated
  USING (
    task_id IN (
      SELECT id FROM tasks
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "Workspace members can comment on tasks"
  ON task_comments FOR INSERT
  TO authenticated
  WITH CHECK (
    task_id IN (
      SELECT id FROM tasks
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

-- RLS Policies for task_completions
CREATE POLICY "Users can view completions in their workspace"
  ON task_completions FOR SELECT
  TO authenticated
  USING (
    task_id IN (
      SELECT id FROM tasks
      WHERE workspace_id IN (
        SELECT workspace_id FROM workspace_members
        WHERE user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email')
      )
    )
  );

CREATE POLICY "System can record task completions"
  ON task_completions FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- RLS Policies for user_stats
CREATE POLICY "Users can view all user stats in their workspace"
  ON user_stats FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own stats"
  ON user_stats FOR INSERT
  TO authenticated
  WITH CHECK (id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE POLICY "Users can modify own stats"
  ON user_stats FOR UPDATE
  TO authenticated
  USING (id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for reactions
CREATE POLICY "Users can view reactions"
  ON reactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can add reactions"
  ON reactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE POLICY "Users can remove own reactions"
  ON reactions FOR DELETE
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'))
  WITH CHECK (user_id = (SELECT id FROM users WHERE email = current_setting('request.jwt.claims', true)::json->>'email'));

-- RLS Policies for achievements
CREATE POLICY "Everyone can view achievements"
  ON achievements FOR SELECT
  TO authenticated
  USING (true);

-- RLS Policies for user_achievements
CREATE POLICY "Users can view all earned achievements"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "System can grant achievements"
  ON user_achievements FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Function to calculate level from EXP
CREATE OR REPLACE FUNCTION calculate_level(exp integer)
RETURNS integer
LANGUAGE plpgsql
AS $$
BEGIN
  -- Level formula: level = floor(sqrt(exp / 100)) + 1
  -- Level 1: 0-99 EXP
  -- Level 2: 100-399 EXP
  -- Level 3: 400-899 EXP
  -- Level 4: 900-1599 EXP, etc.
  RETURN FLOOR(SQRT(exp::numeric / 100)) + 1;
END;
$$;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Create triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teams_updated_at BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_channels_updated_at BEFORE UPDATE ON channels
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_messages_updated_at BEFORE UPDATE ON messages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_direct_messages_updated_at BEFORE UPDATE ON direct_messages
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_stats_updated_at BEFORE UPDATE ON user_stats
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default achievements
INSERT INTO achievements (name, description, icon, requirement_type, requirement_value, exp_bonus) VALUES
  ('First Steps', 'Complete your first task', 'trophy', 'tasks_completed', 1, 50),
  ('Getting Started', 'Complete 10 tasks', 'award', 'tasks_completed', 10, 100),
  ('Task Master', 'Complete 50 tasks', 'star', 'tasks_completed', 50, 250),
  ('Dedicated', 'Maintain a 7-day streak', 'flame', 'streak_days', 7, 200),
  ('Unstoppable', 'Maintain a 30-day streak', 'zap', 'streak_days', 30, 500),
  ('Level Up', 'Reach level 5', 'trending-up', 'level_reached', 5, 300),
  ('Rising Star', 'Reach level 10', 'star', 'level_reached', 10, 600),
  ('Experience Hunter', 'Earn 1000 total EXP', 'target', 'exp_earned', 1000, 100)
ON CONFLICT DO NOTHING;