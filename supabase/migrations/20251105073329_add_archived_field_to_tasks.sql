/*
  # Add Archived Field to Tasks

  1. Changes
    - Add is_archived boolean field to tasks table
    - Default value is false
    - Add index for filtering archived tasks

  2. Notes
    - Archived tasks are hidden from default views
    - Can be used to clean up completed tasks without deleting them
*/

-- Add is_archived column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'tasks' AND column_name = 'is_archived'
  ) THEN
    ALTER TABLE tasks ADD COLUMN is_archived boolean DEFAULT false;
  END IF;
END $$;

-- Create index for filtering archived tasks
CREATE INDEX IF NOT EXISTS idx_tasks_archived ON tasks(is_archived) WHERE is_archived = false;