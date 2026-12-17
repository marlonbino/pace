CREATE TABLE IF NOT EXISTS pace_factors(
 owner_id text primary key,
 secret text NOT NULL,
 recovery text NOT NULL,
 last_step bigint NOT NULL
);
CREATE TABLE IF NOT EXISTS pace_verified_sessions(
 fingerprint text primary key,
 owner_id text NOT NULL,
 expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS pace_attempts(
 subject text primary key, attempts integer NOT NULL, until_at timestamptz NOT NULL
);
REVOKE ALL ON pace_factors,pace_verified_sessions,pace_attempts FROM PUBLIC;
