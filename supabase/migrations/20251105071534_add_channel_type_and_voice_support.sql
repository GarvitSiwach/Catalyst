/*
  # Add Channel Type and Voice Support

  This migration restructures the channels table to support Discord-style text and voice channels.

  ## Changes Made

  1. **Channel Type System**
     - Add `channel_type` column (text or voice) to distinguish communication method
     - Rename `type` column to `visibility` (public, private, shared) for access control
     - Set all existing channels to 'text' type by default
     - Add NOT NULL constraint to channel_type

  2. **Voice Support Tables**
     - Create `voice_sessions` table to track active voice rooms per channel
       - Links to channel_id
       - Tracks session start/end times
       - Stores participant count
     
     - Create `voice_participants` table to track real-time voice connections
       - Links to voice_session_id and user_id
       - Tracks join/leave times
       - Stores mute/deafen state
       - Stores speaking state for UI indicators

  3. **Indexes**
     - Add index on channels(channel_type) for filtering
     - Add index on channels(visibility) for access control queries
     - Add index on voice_participants(voice_session_id) for real-time lookups
     - Add index on voice_sessions(channel_id) for session queries

  4. **Security (RLS)**
     - Enable RLS on voice_sessions table
     - Enable RLS on voice_participants table
     - Add policies for authenticated users to view voice sessions in their workspace channels
     - Add policies for users to manage their own voice participant records
*/

-- Step 1: Add channel_type column with default value
ALTER TABLE channels 
ADD COLUMN IF NOT EXISTS channel_type text DEFAULT 'text';

-- Step 2: Rename type column to visibility (if not already renamed)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'channels' AND column_name = 'type'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'channels' AND column_name = 'visibility'
  ) THEN
    ALTER TABLE channels RENAME COLUMN type TO visibility;
  END IF;
END $$;

-- Step 3: Set default for visibility if column exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'channels' AND column_name = 'visibility'
  ) THEN
    ALTER TABLE channels ALTER COLUMN visibility SET DEFAULT 'public';
  END IF;
END $$;

-- Step 4: Update existing records to have 'text' as channel_type
UPDATE channels SET channel_type = 'text' WHERE channel_type IS NULL;

-- Step 5: Add NOT NULL constraint to channel_type
ALTER TABLE channels ALTER COLUMN channel_type SET NOT NULL;

-- Step 6: Add check constraint for valid channel types
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'channels_channel_type_check'
  ) THEN
    ALTER TABLE channels 
    ADD CONSTRAINT channels_channel_type_check 
    CHECK (channel_type IN ('text', 'voice'));
  END IF;
END $$;

-- Step 7: Add check constraint for valid visibility types
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'channels_visibility_check'
  ) THEN
    ALTER TABLE channels 
    ADD CONSTRAINT channels_visibility_check 
    CHECK (visibility IN ('public', 'private', 'shared'));
  END IF;
END $$;

-- Step 8: Create voice_sessions table
CREATE TABLE IF NOT EXISTS voice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  started_at timestamptz DEFAULT now(),
  ended_at timestamptz,
  participant_count int DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Step 9: Create voice_participants table
CREATE TABLE IF NOT EXISTS voice_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voice_session_id uuid NOT NULL REFERENCES voice_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at timestamptz DEFAULT now(),
  left_at timestamptz,
  is_muted boolean DEFAULT false,
  is_deafened boolean DEFAULT false,
  is_speaking boolean DEFAULT false,
  UNIQUE(voice_session_id, user_id)
);

-- Step 10: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_channels_channel_type ON channels(channel_type);
CREATE INDEX IF NOT EXISTS idx_channels_visibility ON channels(visibility);
CREATE INDEX IF NOT EXISTS idx_voice_sessions_channel_id ON voice_sessions(channel_id);
CREATE INDEX IF NOT EXISTS idx_voice_participants_session_id ON voice_participants(voice_session_id);
CREATE INDEX IF NOT EXISTS idx_voice_participants_user_id ON voice_participants(user_id);

-- Step 11: Enable RLS on voice tables
ALTER TABLE voice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE voice_participants ENABLE ROW LEVEL SECURITY;

-- Step 12: Create RLS policies for voice_sessions

-- Users can view voice sessions in channels they have access to
CREATE POLICY "Users can view voice sessions in accessible channels"
  ON voice_sessions FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM channels c
      INNER JOIN workspace_members wm ON wm.workspace_id = c.workspace_id
      WHERE c.id = voice_sessions.channel_id
      AND wm.user_id = auth.uid()
    )
  );

-- Users can create voice sessions in channels they have access to
CREATE POLICY "Users can create voice sessions in accessible channels"
  ON voice_sessions FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM channels c
      INNER JOIN workspace_members wm ON wm.workspace_id = c.workspace_id
      WHERE c.id = voice_sessions.channel_id
      AND wm.user_id = auth.uid()
    )
  );

-- Users can update voice sessions (for ending them)
CREATE POLICY "Users can update voice sessions in accessible channels"
  ON voice_sessions FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM channels c
      INNER JOIN workspace_members wm ON wm.workspace_id = c.workspace_id
      WHERE c.id = voice_sessions.channel_id
      AND wm.user_id = auth.uid()
    )
  );

-- Step 13: Create RLS policies for voice_participants

-- Users can view participants in voice sessions they can access
CREATE POLICY "Users can view voice participants in accessible sessions"
  ON voice_participants FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM voice_sessions vs
      INNER JOIN channels c ON c.id = vs.channel_id
      INNER JOIN workspace_members wm ON wm.workspace_id = c.workspace_id
      WHERE vs.id = voice_participants.voice_session_id
      AND wm.user_id = auth.uid()
    )
  );

-- Users can insert their own participant record
CREATE POLICY "Users can join voice sessions"
  ON voice_participants FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM voice_sessions vs
      INNER JOIN channels c ON c.id = vs.channel_id
      INNER JOIN workspace_members wm ON wm.workspace_id = c.workspace_id
      WHERE vs.id = voice_participants.voice_session_id
      AND wm.user_id = auth.uid()
    )
  );

-- Users can update their own participant record (mute/unmute, etc.)
CREATE POLICY "Users can update own voice participant record"
  ON voice_participants FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can delete their own participant record (leave voice)
CREATE POLICY "Users can leave voice sessions"
  ON voice_participants FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());