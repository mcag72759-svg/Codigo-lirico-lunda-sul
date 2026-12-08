-- Additive admin-control tables; existing user data is preserved.
CREATE TABLE IF NOT EXISTS public.artist_warnings (
  id text PRIMARY KEY,
  artist_id text NOT NULL REFERENCES public.artist_applications(id) ON DELETE CASCADE,
  admin_id text REFERENCES public.platform_admins(id) ON DELETE SET NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS artist_warnings_artist_created_idx ON public.artist_warnings (artist_id, created_at DESC);
CREATE INDEX IF NOT EXISTS artist_warnings_created_idx ON public.artist_warnings (created_at DESC);
CREATE TABLE IF NOT EXISTS public.platform_runtime_settings (
  key text PRIMARY KEY, value text NOT NULL,
  updated_by text REFERENCES public.platform_admins(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.platform_runtime_settings (key,value) VALUES
('maintenance_mode','false'),('maintenance_message','Estamos a preparar melhorias. Voltamos em breve.')
ON CONFLICT (key) DO NOTHING;
