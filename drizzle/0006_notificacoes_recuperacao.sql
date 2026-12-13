-- Contact verification, password recovery and notification preferences.
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at timestamptz;
--> statement-breakpoint
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  in_app_enabled boolean NOT NULL DEFAULT true,
  push_enabled boolean NOT NULL DEFAULT false,
  email_enabled boolean NOT NULL DEFAULT false,
  sms_enabled boolean NOT NULL DEFAULT false,
  sound_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS account_recovery_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('verify_contact', 'password_reset')),
  channel text NOT NULL CHECK (channel IN ('email', 'sms')),
  provider text NOT NULL CHECK (provider IN ('resend', 'interweb')),
  provider_challenge_id text,
  token_hash text,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 10),
  CHECK ((provider_challenge_id IS NOT NULL) <> (token_hash IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS account_recovery_user_idx ON account_recovery_challenges (user_id, purpose, created_at DESC);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS account_recovery_token_hash_idx ON account_recovery_challenges (token_hash) WHERE token_hash IS NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE CHECK (char_length(endpoint) BETWEEN 1 AND 2048),
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  CHECK (char_length(p256dh) BETWEEN 32 AND 256 AND char_length(auth) BETWEEN 16 AND 128)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx ON push_subscriptions (user_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS communication_attempts (
  id bigserial PRIMARY KEY,
  identifier_hash text NOT NULL,
  ip_hash text NOT NULL,
  action text NOT NULL CHECK (action IN ('phone_verification', 'password_reset')),
  created_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS communication_attempt_identifier_idx ON communication_attempts (identifier_hash, action, created_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS communication_attempt_ip_idx ON communication_attempts (ip_hash, action, created_at);
