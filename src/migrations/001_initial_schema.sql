-- 001_initial_schema.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own profile." ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile." ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile." ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Table: someday_tasks
CREATE TABLE IF NOT EXISTS public.someday_tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  text TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: someday_tasks
ALTER TABLE public.someday_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own someday tasks." ON public.someday_tasks 
FOR ALL USING (auth.uid() = user_id);

-- Table: daily_blocks
CREATE TABLE IF NOT EXISTS public.daily_blocks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  date DATE NOT NULL,
  title TEXT NOT NULL,
  start_h INT NOT NULL,
  start_m INT NOT NULL,
  end_h INT NOT NULL,
  end_m INT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: daily_blocks
ALTER TABLE public.daily_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own daily blocks." ON public.daily_blocks 
FOR ALL USING (auth.uid() = user_id);

-- Table: weekly_days
CREATE TABLE IF NOT EXISTS public.weekly_days (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  week_start_date DATE NOT NULL,
  day_index INT NOT NULL,
  major_focus JSONB NOT NULL DEFAULT '{"text": "", "completed": false}'::jsonb,
  key_tasks JSONB NOT NULL DEFAULT '[{"text": "", "completed": false}, {"text": "", "completed": false}, {"text": "", "completed": false}]'::jsonb,
  minor_tasks JSONB NOT NULL DEFAULT '[{"text": ""}, {"text": ""}, {"text": ""}, {"text": ""}, {"text": ""}]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, week_start_date, day_index)
);

-- RLS: weekly_days
ALTER TABLE public.weekly_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can CRUD own weekly days." ON public.weekly_days 
FOR ALL USING (auth.uid() = user_id);

-- Helper function to automatically update updated_at on profiles
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_profile_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE PROCEDURE public.handle_updated_at();

-- Trigger to create a profile automatically on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (new.id, 'Rum planner', '');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
