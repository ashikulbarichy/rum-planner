-- 003_unique_daily_blocks.sql

-- 1. First, delete any existing exact duplicates to ensure the constraint can be applied
DELETE FROM public.daily_blocks a 
USING public.daily_blocks b
WHERE a.id > b.id
AND a.user_id = b.user_id
AND a.date = b.date
AND a.title = b.title
AND a.start_h = b.start_h
AND a.start_m = b.start_m
AND a.end_h = b.end_h
AND a.end_m = b.end_m;

-- 2. Add a UNIQUE constraint to permanently prevent duplicate tasks at the database level
ALTER TABLE public.daily_blocks
ADD CONSTRAINT unique_daily_block UNIQUE (user_id, date, title, start_h, start_m, end_h, end_m);
