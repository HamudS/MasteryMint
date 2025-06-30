/*
  # Complete Database Schema for MasteryMint

  1. Core Tables
    - `profiles` - User profile information
    - `study_modules` - Study content and progress
    - `study_page_content` - Detailed content for study modules
    - `flashcard_decks` - Collections of flashcards
    - `flashcards` - Individual flashcards with spaced repetition data
    - `quizzes` - Quiz data and results
    - `audio_lessons` - Audio content and progress tracking
    - `user_progress` - Learning analytics and progress tracking

  2. Security
    - Row Level Security (RLS) enabled on all tables
    - Policies for authenticated users to manage their own data

  3. Performance
    - Indexes on frequently queried columns
    - Updated_at triggers for all tables
*/

-- Create extension for UUID generation if not exists
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url text,
  email_notifications boolean DEFAULT true,
  push_notifications boolean DEFAULT true,
  theme_preference text DEFAULT 'light',
  language_preference text DEFAULT 'en',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create study_modules table
CREATE TABLE IF NOT EXISTS study_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  progress integer DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  status text DEFAULT 'not-started' CHECK (status IN ('not-started', 'in-progress', 'completed')),
  last_accessed timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create study_page_content table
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

-- Create flashcard_decks table
CREATE TABLE IF NOT EXISTS flashcard_decks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create flashcards table
CREATE TABLE IF NOT EXISTS flashcards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deck_id uuid REFERENCES flashcard_decks(id) ON DELETE CASCADE,
  front text NOT NULL,
  back text NOT NULL,
  difficulty integer DEFAULT 0 CHECK (difficulty >= 0 AND difficulty <= 5),
  last_reviewed timestamptz,
  next_review timestamptz,
  review_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create quizzes table
CREATE TABLE IF NOT EXISTS quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  questions jsonb DEFAULT '[]',
  score integer,
  total_questions integer,
  completed_at timestamptz,
  time_spent integer, -- in seconds
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create audio_lessons table
CREATE TABLE IF NOT EXISTS audio_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text,
  duration integer DEFAULT 0, -- in seconds
  progress integer DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  last_played timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create playlists table
CREATE TABLE IF NOT EXISTS playlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create playlist_items table
CREATE TABLE IF NOT EXISTS playlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playlist_id uuid REFERENCES playlists(id) ON DELETE CASCADE,
  audio_lesson_id uuid REFERENCES audio_lessons(id) ON DELETE CASCADE,
  position integer NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(playlist_id, audio_lesson_id)
);

-- Create user_progress table
CREATE TABLE IF NOT EXISTS user_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  topic text NOT NULL,
  mastery_level integer DEFAULT 0 CHECK (mastery_level >= 0 AND mastery_level <= 100),
  last_reviewed timestamptz,
  next_review timestamptz,
  study_time integer DEFAULT 0, -- in minutes
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, topic)
);

-- Create study_sessions table
CREATE TABLE IF NOT EXISTS study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  module_id uuid REFERENCES study_modules(id) ON DELETE SET NULL,
  duration integer NOT NULL, -- in seconds
  completed_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bookmarks table
CREATE TABLE IF NOT EXISTS bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type text NOT NULL CHECK (item_type IN ('audio_lesson', 'study_module', 'flashcard_deck', 'quiz')),
  item_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, item_type, item_id)
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_page_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcard_decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE playlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles
CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create policies for study_modules
CREATE POLICY "Users can manage own study modules"
  ON study_modules
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for study_page_content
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

-- Create policies for flashcard_decks
CREATE POLICY "Users can manage own flashcard decks"
  ON flashcard_decks
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for flashcards
CREATE POLICY "Users can manage flashcards in own decks"
  ON flashcards
  FOR ALL
  TO authenticated
  USING (
    deck_id IN (
      SELECT id FROM flashcard_decks WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    deck_id IN (
      SELECT id FROM flashcard_decks WHERE user_id = auth.uid()
    )
  );

-- Create policies for quizzes
CREATE POLICY "Users can manage own quizzes"
  ON quizzes
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for audio_lessons
CREATE POLICY "Users can manage own audio lessons"
  ON audio_lessons
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for playlists
CREATE POLICY "Users can manage own playlists"
  ON playlists
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for playlist_items
CREATE POLICY "Users can manage items in own playlists"
  ON playlist_items
  FOR ALL
  TO authenticated
  USING (
    playlist_id IN (
      SELECT id FROM playlists WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    playlist_id IN (
      SELECT id FROM playlists WHERE user_id = auth.uid()
    )
  );

-- Create policies for user_progress
CREATE POLICY "Users can manage own progress"
  ON user_progress
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for study_sessions
CREATE POLICY "Users can manage own study sessions"
  ON study_sessions
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create policies for bookmarks
CREATE POLICY "Users can manage own bookmarks"
  ON bookmarks
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_study_modules_user_id ON study_modules(user_id);
CREATE INDEX IF NOT EXISTS idx_study_modules_status ON study_modules(status);
CREATE INDEX IF NOT EXISTS idx_study_page_content_module_id ON study_page_content(module_id);
CREATE INDEX IF NOT EXISTS idx_flashcard_decks_user_id ON flashcard_decks(user_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_deck_id ON flashcards(deck_id);
CREATE INDEX IF NOT EXISTS idx_flashcards_next_review ON flashcards(next_review);
CREATE INDEX IF NOT EXISTS idx_quizzes_user_id ON quizzes(user_id);
CREATE INDEX IF NOT EXISTS idx_audio_lessons_user_id ON audio_lessons(user_id);
CREATE INDEX IF NOT EXISTS idx_playlists_user_id ON playlists(user_id);
CREATE INDEX IF NOT EXISTS idx_playlist_items_playlist_id ON playlist_items(playlist_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_user_id ON user_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_topic ON user_progress(user_id, topic);
CREATE INDEX IF NOT EXISTS idx_user_progress_next_review ON user_progress(next_review);
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_id ON study_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_study_sessions_module_id ON study_sessions(module_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_item ON bookmarks(user_id, item_type, item_id);

-- Create triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_study_modules_updated_at BEFORE UPDATE ON study_modules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_study_page_content_updated_at BEFORE UPDATE ON study_page_content FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_flashcard_decks_updated_at BEFORE UPDATE ON flashcard_decks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_flashcards_updated_at BEFORE UPDATE ON flashcards FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_quizzes_updated_at BEFORE UPDATE ON quizzes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_audio_lessons_updated_at BEFORE UPDATE ON audio_lessons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_playlists_updated_at BEFORE UPDATE ON playlists FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_playlist_items_updated_at BEFORE UPDATE ON playlist_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_progress_updated_at BEFORE UPDATE ON user_progress FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_study_sessions_updated_at BEFORE UPDATE ON study_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_bookmarks_updated_at BEFORE UPDATE ON bookmarks FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create functions for common operations

-- Function to calculate next review date based on difficulty
CREATE OR REPLACE FUNCTION calculate_next_review(difficulty integer)
RETURNS timestamptz AS $$
DECLARE
  next_date timestamptz;
  intervals integer[] := ARRAY[1, 3, 7, 14, 30, 60]; -- days for each difficulty level
  interval_days integer;
BEGIN
  -- Get the appropriate interval based on difficulty (0-5)
  interval_days := intervals[difficulty + 1];
  
  -- Calculate next review date
  next_date := now() + (interval_days || ' days')::interval;
  
  RETURN next_date;
END;
$$ LANGUAGE plpgsql;

-- Function to update user progress when a study session is completed
CREATE OR REPLACE FUNCTION update_user_progress_on_study_session()
RETURNS TRIGGER AS $$
DECLARE
  topic_name text;
  current_mastery integer;
  mastery_increase integer;
BEGIN
  -- Get the topic name from the study module
  SELECT title INTO topic_name FROM study_modules WHERE id = NEW.module_id;
  
  IF topic_name IS NULL THEN
    RETURN NEW;
  END IF;
  
  -- Calculate mastery increase based on session duration
  -- 10 minutes (600 seconds) = 5% increase, with diminishing returns
  mastery_increase := LEAST(20, GREATEST(1, NEW.duration / 120));
  
  -- Get current mastery level if exists
  SELECT mastery_level INTO current_mastery 
  FROM user_progress 
  WHERE user_id = NEW.user_id AND topic = topic_name;
  
  -- Insert or update user progress
  IF current_mastery IS NULL THEN
    -- Create new progress record
    INSERT INTO user_progress (
      user_id, 
      topic, 
      mastery_level, 
      last_reviewed, 
      next_review,
      study_time
    ) VALUES (
      NEW.user_id,
      topic_name,
      mastery_increase,
      NEW.completed_at,
      calculate_next_review(mastery_increase / 20), -- Convert mastery to difficulty level
      NEW.duration / 60 -- Convert seconds to minutes
    );
  ELSE
    -- Update existing progress record
    UPDATE user_progress
    SET 
      mastery_level = LEAST(100, current_mastery + mastery_increase),
      last_reviewed = NEW.completed_at,
      next_review = calculate_next_review(LEAST(5, (current_mastery + mastery_increase) / 20)),
      study_time = study_time + (NEW.duration / 60)
    WHERE user_id = NEW.user_id AND topic = topic_name;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update user progress when study session is added
CREATE TRIGGER update_progress_on_study_session
AFTER INSERT ON study_sessions
FOR EACH ROW
EXECUTE FUNCTION update_user_progress_on_study_session();

-- Function to update study module progress when page content is accessed
CREATE OR REPLACE FUNCTION update_module_last_accessed()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the last_accessed timestamp on the study module
  UPDATE study_modules
  SET last_accessed = now()
  WHERE id = NEW.module_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update module last_accessed when page content is accessed
CREATE TRIGGER update_module_on_content_access
AFTER INSERT OR UPDATE ON study_page_content
FOR EACH ROW
EXECUTE FUNCTION update_module_last_accessed();