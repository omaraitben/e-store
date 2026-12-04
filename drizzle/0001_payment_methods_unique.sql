-- Merge duplicate payment methods created before names were unique.
WITH ranked AS (
  SELECT
    id,
    first_value(id) OVER (PARTITION BY name ORDER BY created_at, id) AS keep_id,
    row_number() OVER (PARTITION BY name ORDER BY created_at, id) AS rn
  FROM "payment_methods"
)
UPDATE "payments" AS p
SET "payment_method_id" = ranked.keep_id
FROM ranked
WHERE p."payment_method_id" = ranked.id AND ranked.rn > 1;
--> statement-breakpoint
WITH ranked AS (
  SELECT
    id,
    row_number() OVER (PARTITION BY name ORDER BY created_at, id) AS rn
  FROM "payment_methods"
)
DELETE FROM "payment_methods" AS pm
USING ranked
WHERE pm.id = ranked.id AND ranked.rn > 1;
--> statement-breakpoint
CREATE UNIQUE INDEX "payment_methods_name_unique" ON "payment_methods" USING btree ("name");