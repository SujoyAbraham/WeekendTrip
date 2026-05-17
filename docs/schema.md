# WeekendTrip — TiDB Database Schema

**Cluster**: SAADB (existing TiDB Serverless cluster)  
**Database**: `weekendtrip` (create new)  
**Engine**: TiDB (MySQL 8.0 compatible)  
**Connection Port**: 4000 (TLS required)

---

## Step 1 — Create the Database

```sql
CREATE DATABASE IF NOT EXISTS weekendtrip
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE weekendtrip;
```

---

## Table: `trips`

```sql
CREATE TABLE trips (
  id           CHAR(36)     NOT NULL DEFAULT (UUID()),
  name         VARCHAR(120) NOT NULL,
  destination  VARCHAR(200) NOT NULL,
  start_date   DATE         NOT NULL,
  end_date     DATE         NOT NULL,
  description  TEXT,
  invite_code  CHAR(8)      NOT NULL,
  created_by   CHAR(36)     NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_trips_invite_code (invite_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Table: `participants`

```sql
CREATE TABLE participants (
  id           CHAR(36)     NOT NULL DEFAULT (UUID()),
  trip_id      CHAR(36)     NOT NULL,
  name         VARCHAR(80)  NOT NULL,
  email        VARCHAR(200) NOT NULL,
  role         ENUM('organizer','member') NOT NULL DEFAULT 'member',
  joined_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_participant_trip_email (trip_id, email),
  INDEX idx_participants_trip_id (trip_id),
  INDEX idx_participants_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Table: `otp_codes`

```sql
CREATE TABLE otp_codes (
  id           CHAR(36)     NOT NULL DEFAULT (UUID()),
  email        VARCHAR(200) NOT NULL,
  code         CHAR(64)     NOT NULL,
  trip_id      CHAR(36),
  purpose      ENUM('login','join') NOT NULL DEFAULT 'login',
  used         BOOLEAN      NOT NULL DEFAULT FALSE,
  expires_at   TIMESTAMP    NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_otp_email_code (email, code(20)),
  INDEX idx_otp_expires_at (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Table: `sessions`

```sql
CREATE TABLE sessions (
  id              CHAR(36)     NOT NULL DEFAULT (UUID()),
  jti             CHAR(36)     NOT NULL,
  participant_id  CHAR(36)     NOT NULL,
  trip_id         CHAR(36)     NOT NULL,
  expires_at      TIMESTAMP    NOT NULL,
  created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_sessions_jti (jti),
  INDEX idx_sessions_participant (participant_id),
  INDEX idx_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Table: `packing_items`

```sql
CREATE TABLE packing_items (
  id           CHAR(36)     NOT NULL DEFAULT (UUID()),
  trip_id      CHAR(36)     NOT NULL,
  name         VARCHAR(200) NOT NULL,
  category     VARCHAR(80)  NOT NULL DEFAULT 'General',
  quantity     SMALLINT     NOT NULL DEFAULT 1,
  assigned_to  CHAR(36),
  is_packed    BOOLEAN      NOT NULL DEFAULT FALSE,
  added_by     CHAR(36)     NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_packing_trip_id (trip_id),
  INDEX idx_packing_assigned (assigned_to)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Table: `daily_plans`

```sql
CREATE TABLE daily_plans (
  id           CHAR(36)     NOT NULL DEFAULT (UUID()),
  trip_id      CHAR(36)     NOT NULL,
  plan_date    DATE         NOT NULL,
  time_slot    VARCHAR(20),
  title        VARCHAR(200) NOT NULL,
  description  TEXT,
  location     VARCHAR(200),
  updated_by   CHAR(36)     NOT NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_daily_trip_date (trip_id, plan_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Table: `bot_messages`

```sql
CREATE TABLE bot_messages (
  id              CHAR(36)    NOT NULL DEFAULT (UUID()),
  trip_id         CHAR(36)    NOT NULL,
  participant_id  CHAR(36)    NOT NULL,
  role            ENUM('user','assistant') NOT NULL,
  content         TEXT        NOT NULL,
  created_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  INDEX idx_bot_trip_participant (trip_id, participant_id),
  INDEX idx_bot_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Cleanup

```sql
DELETE FROM otp_codes WHERE expires_at < NOW();
DELETE FROM sessions WHERE expires_at < NOW();
```

---

## Entity Relationships

```
trips ──< participants   (one trip, many participants)
trips ──< packing_items  (one trip, many items)
trips ──< daily_plans    (one trip, many plan entries)
trips ──< bot_messages   (one trip, many messages)
trips ──< otp_codes      (one trip, many OTP attempts)
participants >── packing_items.assigned_to
participants >── packing_items.added_by
participants >── daily_plans.updated_by
participants >── sessions.participant_id
```
