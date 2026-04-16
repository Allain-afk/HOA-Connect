-- Normalize resident emails before linking them to auth users.
ALTER TABLE residents
ADD COLUMN IF NOT EXISTS requires_password_change BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE residents
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

UPDATE residents
SET email = lower(trim(email))
WHERE email IS NOT NULL
  AND email <> lower(trim(email));

-- Clear duplicate resident -> auth links so a unique constraint can be enforced safely.
WITH ranked_links AS (
  SELECT
    r.id,
    ROW_NUMBER() OVER (
      PARTITION BY r.user_id
      ORDER BY
        CASE
          WHEN lower(trim(COALESCE(r.email, ''))) = lower(trim(COALESCE(u.email, ''))) THEN 0
          ELSE 1
        END,
        r.created_at,
        r.id
    ) AS link_rank
  FROM residents r
  LEFT JOIN auth.users u
    ON u.id = r.user_id
  WHERE r.user_id IS NOT NULL
)
UPDATE residents r
SET user_id = NULL
FROM ranked_links rl
WHERE r.id = rl.id
  AND rl.link_rank > 1;

-- Backfill resident auth links for existing resident users by exact email match only.
WITH candidate_matches AS (
  SELECT
    r.id AS resident_id,
    u.id AS user_id,
    r.hoa_id,
    r.owner_name,
    lower(trim(r.email)) AS normalized_email,
    COUNT(*) OVER (PARTITION BY lower(trim(r.email))) AS resident_email_matches,
    COUNT(*) OVER (PARTITION BY u.id) AS user_matches
  FROM residents r
  JOIN auth.users u
    ON lower(trim(u.email)) = lower(trim(r.email))
  JOIN profiles p
    ON p.id = u.id
  WHERE r.user_id IS NULL
    AND r.email IS NOT NULL
    AND p.role = 'resident'
),
unique_matches AS (
  SELECT resident_id, user_id, hoa_id, owner_name, normalized_email
  FROM candidate_matches
  WHERE resident_email_matches = 1
    AND user_matches = 1
)
UPDATE residents r
SET user_id = um.user_id,
    email = um.normalized_email
FROM unique_matches um
WHERE r.id = um.resident_id;

-- Keep linked resident profiles aligned with the resident record they own.
INSERT INTO profiles (id, hoa_id, full_name, role)
SELECT
  r.user_id,
  r.hoa_id,
  r.owner_name,
  'resident'
FROM residents r
WHERE r.user_id IS NOT NULL
ON CONFLICT (id) DO UPDATE
SET hoa_id = EXCLUDED.hoa_id,
    role = 'resident',
    full_name = COALESCE(NULLIF(profiles.full_name, ''), EXCLUDED.full_name);

CREATE UNIQUE INDEX IF NOT EXISTS residents_user_id_unique
  ON residents(user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_residents_hoa_status
  ON residents(hoa_id, status);

CREATE INDEX IF NOT EXISTS idx_residents_email_normalized
  ON residents (lower(trim(email)))
  WHERE email IS NOT NULL;
