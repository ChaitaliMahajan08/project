-- UniGigs Database Schema
-- Campus Skill & Micro-Gig Exchange Platform
-- MySQL 8.0+ | InnoDB | 3NF Normalized

CREATE DATABASE IF NOT EXISTS unigigs
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE unigigs;

-- ---------------------------------------------------------------------------
-- CORE TABLES
-- ---------------------------------------------------------------------------

CREATE TABLE Users (
  user_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rating_avg    DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_email_college
    CHECK (email REGEXP '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.(edu|ac\\.in|edu\\.in)$'),
  CONSTRAINT chk_users_rating
    CHECK (rating_avg >= 0.00 AND rating_avg <= 5.00)
) ENGINE=InnoDB;

CREATE TABLE Skills (
  skill_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  skill_name VARCHAR(80) NOT NULL,
  category   VARCHAR(50) NOT NULL,

  CONSTRAINT uq_skills_name UNIQUE (skill_name)
) ENGINE=InnoDB;

CREATE TABLE UserSkills (
  user_id  INT UNSIGNED NOT NULL,
  skill_id INT UNSIGNED NOT NULL,

  PRIMARY KEY (user_id, skill_id),
  CONSTRAINT fk_userskills_user
    FOREIGN KEY (user_id) REFERENCES Users(user_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_userskills_skill
    FOREIGN KEY (skill_id) REFERENCES Skills(skill_id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Gigs (
  gig_id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  poster_id       INT UNSIGNED NOT NULL,
  title           VARCHAR(120) NOT NULL,
  description     TEXT NOT NULL,
  budget          DECIMAL(10,2) NOT NULL,
  status          ENUM('OPEN', 'ASSIGNED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'OPEN',
  scheduled_start DATETIME NOT NULL,
  scheduled_end   DATETIME NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_gigs_poster
    FOREIGN KEY (poster_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_gigs_budget_positive
    CHECK (budget > 0),
  CONSTRAINT chk_gigs_schedule
    CHECK (scheduled_end > scheduled_start)
) ENGINE=InnoDB;

CREATE INDEX idx_gigs_status ON Gigs(status);
CREATE INDEX idx_gigs_poster ON Gigs(poster_id);
CREATE INDEX idx_gigs_schedule ON Gigs(scheduled_start, scheduled_end);

CREATE TABLE Applications (
  app_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  gig_id       INT UNSIGNED NOT NULL,
  applicant_id INT UNSIGNED NOT NULL,
  bid_amount   DECIMAL(10,2) NOT NULL,
  pitch        TEXT NOT NULL,
  status       ENUM('PENDING', 'ACCEPTED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_applications_gig
    FOREIGN KEY (gig_id) REFERENCES Gigs(gig_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_applications_applicant
    FOREIGN KEY (applicant_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_applications_bid_positive
    CHECK (bid_amount > 0),
  CONSTRAINT uq_applications_gig_applicant
    UNIQUE (gig_id, applicant_id)
) ENGINE=InnoDB;

CREATE INDEX idx_applications_gig ON Applications(gig_id);
CREATE INDEX idx_applications_applicant ON Applications(applicant_id);

CREATE TABLE Transactions (
  tx_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  gig_id      INT UNSIGNED NOT NULL,
  sender_id   INT UNSIGNED NOT NULL,
  receiver_id INT UNSIGNED NOT NULL,
  amount      DECIMAL(10,2) NOT NULL,
  tx_type     ENUM('ESCROW_HOLD', 'PAYOUT', 'REFUND') NOT NULL,
  status      ENUM('PENDING', 'SUCCESS') NOT NULL DEFAULT 'PENDING',
  timestamp   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_transactions_gig
    FOREIGN KEY (gig_id) REFERENCES Gigs(gig_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transactions_sender
    FOREIGN KEY (sender_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_transactions_receiver
    FOREIGN KEY (receiver_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_transactions_amount_positive
    CHECK (amount > 0)
) ENGINE=InnoDB;

CREATE INDEX idx_transactions_gig ON Transactions(gig_id);
CREATE INDEX idx_transactions_parties ON Transactions(sender_id, receiver_id);

CREATE TABLE Reviews (
  review_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  gig_id      INT UNSIGNED NOT NULL,
  reviewer_id INT UNSIGNED NOT NULL,
  reviewee_id INT UNSIGNED NOT NULL,
  rating      INT NOT NULL,
  comments    TEXT,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_reviews_gig
    FOREIGN KEY (gig_id) REFERENCES Gigs(gig_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reviews_reviewer
    FOREIGN KEY (reviewer_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reviews_reviewee
    FOREIGN KEY (reviewee_id) REFERENCES Users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_reviews_rating
    CHECK (rating BETWEEN 1 AND 5),
  CONSTRAINT uq_reviews_gig_reviewer
    UNIQUE (gig_id, reviewer_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- VIEW: Active open gigs with poster info and bid counts
-- ---------------------------------------------------------------------------

CREATE OR REPLACE VIEW v_active_gigs AS
SELECT
  g.gig_id,
  g.title,
  g.description,
  g.budget,
  g.status,
  g.scheduled_start,
  g.scheduled_end,
  g.created_at,
  u.user_id   AS poster_id,
  u.name      AS poster_name,
  u.email     AS poster_email,
  u.rating_avg AS poster_rating,
  COUNT(a.app_id) AS application_count
FROM Gigs g
INNER JOIN Users u ON u.user_id = g.poster_id
LEFT JOIN Applications a ON a.gig_id = g.gig_id
WHERE g.status = 'OPEN'
GROUP BY
  g.gig_id, g.title, g.description, g.budget, g.status,
  g.scheduled_start, g.scheduled_end, g.created_at,
  u.user_id, u.name, u.email, u.rating_avg;

-- ---------------------------------------------------------------------------
-- TRIGGER: Recalculate user rating after review insert
-- ---------------------------------------------------------------------------

DELIMITER $$

CREATE TRIGGER after_review_insert
AFTER INSERT ON Reviews
FOR EACH ROW
BEGIN
  UPDATE Users
  SET rating_avg = (
    SELECT ROUND(AVG(rating), 2)
    FROM Reviews
    WHERE reviewee_id = NEW.reviewee_id
  )
  WHERE user_id = NEW.reviewee_id;
END$$

-- ---------------------------------------------------------------------------
-- STORED PROCEDURE: Time-slot collision check for assigned gigs
-- Returns 1 if collision exists, 0 if slot is free
-- ---------------------------------------------------------------------------

CREATE PROCEDURE CheckTimeSlotCollision(
  IN p_applicant_id INT UNSIGNED,
  IN p_start        DATETIME,
  IN p_end          DATETIME,
  OUT p_collision   TINYINT
)
BEGIN
  DECLARE v_count INT DEFAULT 0;

  SELECT COUNT(*) INTO v_count
  FROM Applications ap
  INNER JOIN Gigs g ON g.gig_id = ap.gig_id
  WHERE ap.applicant_id = p_applicant_id
    AND ap.status = 'ACCEPTED'
    AND g.status = 'ASSIGNED'
    AND g.scheduled_start < p_end
    AND g.scheduled_end   > p_start;

  IF v_count > 0 THEN
    SET p_collision = 1;
  ELSE
    SET p_collision = 0;
  END IF;
END$$

DELIMITER ;
