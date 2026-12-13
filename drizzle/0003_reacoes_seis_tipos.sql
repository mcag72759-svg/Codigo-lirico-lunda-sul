ALTER TABLE "post_reactions" DROP CONSTRAINT IF EXISTS "post_reactions_kind_values";
--> statement-breakpoint
ALTER TABLE "post_reactions"
  ADD CONSTRAINT "post_reactions_kind_values"
  CHECK ("kind" IN ('gostei', 'adoro', 'apoio', 'haha', 'uau', 'triste'));
