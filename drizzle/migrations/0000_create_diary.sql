CREATE TABLE public.diary_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  her_name text NOT NULL DEFAULT 'mi princesa',
  his_name text NOT NULL DEFAULT 'tu amor',
  start_date date,
  theme text NOT NULL DEFAULT 'rosa',
  her_pin_hash text,
  her_pin_salt text,
  secret_question text,
  secret_answer_hash text,
  secret_answer_salt text,
  his_pass_hash text,
  his_pass_salt text,
  failed_attempts integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.diary_settings TO service_role;
ALTER TABLE public.diary_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.diary_settings (id) VALUES (true);

CREATE TABLE public.diary_sessions (
  token_hash text PRIMARY KEY,
  role text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.diary_sessions TO service_role;
ALTER TABLE public.diary_sessions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.diary_entries (
  entry_date date PRIMARY KEY,
  content text NOT NULL DEFAULT '',
  mood text,
  paper text NOT NULL DEFAULT 'rosa',
  stickers jsonb NOT NULL DEFAULT '[]'::jsonb,
  photos jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.diary_entries TO service_role;
ALTER TABLE public.diary_entries ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.diary_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  text text NOT NULL DEFAULT '',
  done boolean NOT NULL DEFAULT false,
  item_date date,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX diary_items_kind_idx ON public.diary_items (kind, created_at);
GRANT ALL ON public.diary_items TO service_role;
ALTER TABLE public.diary_items ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.diary_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'fecha',
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  unlock_date date,
  audio_path text,
  opened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.diary_letters TO service_role;
ALTER TABLE public.diary_letters ENABLE ROW LEVEL SECURITY;