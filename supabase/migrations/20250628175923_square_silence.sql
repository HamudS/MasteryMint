/*
  # Add unique constraint to study_page_content module_id

  1. Changes
    - Add UNIQUE constraint to module_id column in study_page_content table
    - This allows upsert operations using ON CONFLICT(module_id)

  2. Security
    - No changes to RLS policies needed
*/

-- Add unique constraint to module_id column
ALTER TABLE study_page_content 
ADD CONSTRAINT study_page_content_module_id_unique UNIQUE (module_id);