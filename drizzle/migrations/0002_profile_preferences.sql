ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferences jsonb NOT NULL DEFAULT '{}'::jsonb;
GRANT UPDATE (preferences) ON public.profiles TO authenticated;