/*
  # Update Voice Participants Table

  1. Changes
    - Add channel_id column to voice_participants for direct channel association
    - Add connection_status column to track peer connection state
    - Add indexes for performance optimization

  2. Notes
    - These fields are needed for WebRTC peer-to-peer voice implementation
    - channel_id allows quick lookup of active participants in a channel
    - connection_status tracks: 'connecting', 'connected', 'disconnected'
*/

-- Add channel_id if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'voice_participants' AND column_name = 'channel_id'
  ) THEN
    ALTER TABLE voice_participants ADD COLUMN channel_id uuid REFERENCES channels(id) ON DELETE CASCADE;
    
    -- Populate channel_id from the session
    UPDATE voice_participants vp
    SET channel_id = vs.channel_id
    FROM voice_sessions vs
    WHERE vp.voice_session_id = vs.id;
    
    -- Make it NOT NULL after populating
    ALTER TABLE voice_participants ALTER COLUMN channel_id SET NOT NULL;
  END IF;
END $$;

-- Add connection_status if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'voice_participants' AND column_name = 'connection_status'
  ) THEN
    ALTER TABLE voice_participants ADD COLUMN connection_status text DEFAULT 'connecting';
  END IF;
END $$;

-- Create additional indexes for performance
CREATE INDEX IF NOT EXISTS idx_voice_participants_channel_active 
  ON voice_participants(channel_id) 
  WHERE left_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_voice_participants_user_active 
  ON voice_participants(user_id) 
  WHERE left_at IS NULL;