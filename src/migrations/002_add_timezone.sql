-- 002_add_timezone.sql

-- Add timezone column to profiles table
ALTER TABLE public.profiles ADD COLUMN timezone TEXT;
