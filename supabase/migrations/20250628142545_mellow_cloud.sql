/*
  # Create study page content table

  1. New Tables
    - `study_page_content`
      - `id` (uuid, primary key)
      - `module_id` (uuid, foreign key to study_modules)
      - `content` (jsonb, stores all generated content)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
  2. Security
    - Enable RLS on `study_page_content` table
    - Add policy for authenticated users to manage their own content
*/

-- Create study_page_content table
CREATE TABLE IF NOT EXISTS study_page_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid REFERENCES study_modules(id) ON DELETE CASCADE,
  content jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE study_page_content ENABLE ROW LEVEL SECURITY;

-- Create policy for study_page_content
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

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_study_page_content_module_id ON study_page_content(module_id);

-- Create trigger for updated_at
CREATE TRIGGER update_study_page_content_updated_at 
BEFORE UPDATE ON study_page_content 
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();