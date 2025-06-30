/*
  # Update Study Content Structure

  1. Changes
     - Modify study_modules table to remove content field
     - Update study_page_content table structure to store specific content types
     - Add new fields for title, summary, diagrams, flashcards, quiz, and audio content

  2. Security
     - Maintain existing RLS policies
*/

-- First, ensure the study_page_content table exists
CREATE TABLE IF NOT EXISTS study_page_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid REFERENCES study_modules(id) ON DELETE CASCADE,
  title text,
  summary jsonb DEFAULT '{}',
  diagrams jsonb DEFAULT '{}',
  flashcards jsonb DEFAULT '[]',
  quiz jsonb DEFAULT '{}',
  audio jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Migrate existing data from study_modules to study_page_content
DO $$
BEGIN
  -- For each study module with content, create or update a study_page_content record
  FOR module_record IN 
    SELECT id, content FROM study_modules WHERE content IS NOT NULL AND content != '{}'::jsonb
  LOOP
    -- Check if a study_page_content record already exists for this module
    IF EXISTS (SELECT 1 FROM study_page_content WHERE module_id = module_record.id) THEN
      -- Update existing record
      UPDATE study_page_content
      SET 
        title = COALESCE(module_record.content->>'title', (SELECT title FROM study_modules WHERE id = module_record.id)),
        summary = COALESCE(module_record.content->'summary', '{}'::jsonb),
        diagrams = COALESCE(module_record.content->'diagrams', '{}'::jsonb),
        flashcards = COALESCE(module_record.content->'flashcards', '[]'::jsonb),
        quiz = COALESCE(module_record.content->'quiz', '{}'::jsonb),
        audio = COALESCE(module_record.content->'audio', '{}'::jsonb)
      WHERE module_id = module_record.id;
    ELSE
      -- Insert new record
      INSERT INTO study_page_content (
        module_id, 
        title, 
        summary, 
        diagrams, 
        flashcards, 
        quiz, 
        audio
      ) VALUES (
        module_record.id,
        COALESCE(module_record.content->>'title', (SELECT title FROM study_modules WHERE id = module_record.id)),
        COALESCE(module_record.content->'summary', '{}'::jsonb),
        COALESCE(module_record.content->'diagrams', '{}'::jsonb),
        COALESCE(module_record.content->'flashcards', '[]'::jsonb),
        COALESCE(module_record.content->'quiz', '{}'::jsonb),
        COALESCE(module_record.content->'audio', '{}'::jsonb)
      );
    END IF;
  END LOOP;
END $$;

-- Enable Row Level Security if not already enabled
ALTER TABLE study_page_content ENABLE ROW LEVEL SECURITY;

-- Create policy for study_page_content if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'study_page_content' 
    AND policyname = 'Users can manage their own study page content'
  ) THEN
    CREATE POLICY "Users can manage their own study page content"
      ON study_page_content
      FOR ALL
      TO authenticated
      USING (
        module_id IN (
          SELECT id FROM study_modules WHERE user_id = auth.uid()
        )
      )
      WITH CHECK (
        module_id IN (
          SELECT id FROM study_modules WHERE user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- Create index for better performance if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_study_page_content_module_id ON study_page_content(module_id);

-- Create trigger for updated_at if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_study_page_content_updated_at'
  ) THEN
    CREATE TRIGGER update_study_page_content_updated_at 
    BEFORE UPDATE ON study_page_content 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;