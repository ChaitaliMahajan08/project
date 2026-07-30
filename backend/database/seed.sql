-- UniGigs Seed Data
-- Default password for all demo users: Password@123
-- bcrypt hash (10 rounds) of Password@123

USE unigigs;

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE Reviews;
TRUNCATE TABLE Transactions;
TRUNCATE TABLE Applications;
TRUNCATE TABLE Gigs;
TRUNCATE TABLE UserSkills;
TRUNCATE TABLE Skills;
TRUNCATE TABLE Users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------------

INSERT INTO Users (user_id, name, email, password_hash, rating_avg, created_at) VALUES
(1, 'Arjun Mehta',    'arjun.mehta@college.edu.in',    '$2b$10$FD2d2PTfv1ngwzaYQ0zLCOvWTsugytzYB9wEXTFquKFfJXYv8guuO', 4.50, '2025-08-01 10:00:00'),
(2, 'Priya Sharma',   'priya.sharma@college.edu.in',   '$2b$10$FD2d2PTfv1ngwzaYQ0zLCOvWTsugytzYB9wEXTFquKFfJXYv8guuO', 4.75, '2025-08-02 11:30:00'),
(3, 'Rohan Kapoor',   'rohan.kapoor@college.edu.in',   '$2b$10$FD2d2PTfv1ngwzaYQ0zLCOvWTsugytzYB9wEXTFquKFfJXYv8guuO', 4.20, '2025-08-03 09:15:00'),
(4, 'Sneha Iyer',     'sneha.iyer@college.edu.in',     '$2b$10$FD2d2PTfv1ngwzaYQ0zLCOvWTsugytzYB9wEXTFquKFfJXYv8guuO', 4.90, '2025-08-04 14:00:00'),
(5, 'Vikram Singh',   'vikram.singh@college.edu.in',   '$2b$10$FD2d2PTfv1ngwzaYQ0zLCOvWTsugytzYB9wEXTFquKFfJXYv8guuO', 3.80, '2025-08-05 16:45:00'),
(6, 'Ananya Patel',   'ananya.patel@college.edu.in',   '$2b$10$FD2d2PTfv1ngwzaYQ0zLCOvWTsugytzYB9wEXTFquKFfJXYv8guuO', 0.00, '2025-09-01 08:00:00');

-- Note: Run backend/scripts/hashPassword.js to regenerate valid bcrypt hashes before login testing.

-- ---------------------------------------------------------------------------
-- SKILLS
-- ---------------------------------------------------------------------------

INSERT INTO Skills (skill_id, skill_name, category) VALUES
(1,  'JavaScript',       'Development'),
(2,  'React',            'Development'),
(3,  'Node.js',          'Development'),
(4,  'Python',           'Development'),
(5,  'UI/UX Design',     'Design'),
(6,  'Graphic Design',   'Design'),
(7,  'Data Structures',  'Tutoring'),
(8,  'Calculus',         'Tutoring'),
(9,  'Technical Writing','Writing'),
(10, 'Video Editing',    'Media');

-- ---------------------------------------------------------------------------
-- USER SKILLS
-- ---------------------------------------------------------------------------

INSERT INTO UserSkills (user_id, skill_id) VALUES
(1, 1), (1, 2), (1, 3),
(2, 5), (2, 6),
(3, 1), (3, 4), (3, 7),
(4, 7), (4, 8),
(5, 2), (5, 3), (5, 10),
(6, 4), (6, 9);

-- ---------------------------------------------------------------------------
-- GIGS
-- ---------------------------------------------------------------------------

INSERT INTO Gigs (gig_id, poster_id, title, description, budget, status, scheduled_start, scheduled_end, created_at) VALUES
(1, 1, 'Build a React landing page',
   'Need a responsive landing page for our college fest registration. Must include hero section, event timeline, and contact form. Clean, modern aesthetic.',
   2500.00, 'OPEN', '2026-02-10 14:00:00', '2026-02-12 18:00:00', '2026-01-15 10:00:00'),

(2, 2, 'Logo redesign for robotics club',
   'Our robotics club needs a fresh logo — minimalist, tech-forward, works on dark backgrounds. Deliverables: SVG + PNG in 3 sizes.',
   1200.00, 'OPEN', '2026-02-08 10:00:00', '2026-02-09 16:00:00', '2026-01-18 11:00:00'),

(3, 3, 'DSA doubt-clearing session',
   '2-hour tutoring on trees, graphs, and dynamic programming. Prep for upcoming internal exam. Prefer whiteboard-style explanation on Google Meet.',
   800.00, 'ASSIGNED', '2026-02-05 17:00:00', '2026-02-05 19:00:00', '2026-01-10 09:00:00'),

(4, 4, 'Calculus II assignment help',
   'Help with integration techniques and series convergence problems. 90-minute session, share screen with worked examples.',
   600.00, 'COMPLETED', '2026-01-20 15:00:00', '2026-01-20 16:30:00', '2026-01-05 12:00:00'),

(5, 5, 'Edit promo video for hackathon',
   'Raw footage (~8 min) needs cuts, transitions, background music, and lower-thirds for speaker names. Final export 1080p MP4.',
   1800.00, 'OPEN', '2026-02-15 11:00:00', '2026-02-17 20:00:00', '2026-01-22 14:30:00'),

(6, 1, 'Node.js API for attendance tracker',
   'REST API with JWT auth, MySQL persistence, endpoints for marking and querying attendance. Include basic unit tests.',
   3500.00, 'OPEN', '2026-02-20 09:00:00', '2026-02-25 17:00:00', '2026-01-25 08:00:00');

-- ---------------------------------------------------------------------------
-- APPLICATIONS
-- ---------------------------------------------------------------------------

INSERT INTO Applications (app_id, gig_id, applicant_id, bid_amount, pitch, status, created_at) VALUES
(1, 1, 5, 2300.00, 'Built 3 fest websites last semester. Can deliver pixel-perfect responsive layout with Tailwind in 2 days.', 'PENDING',  '2026-01-16 09:00:00'),
(2, 1, 3, 2400.00, 'Strong React + CSS Modules experience. Happy to iterate on design until you are satisfied.', 'PENDING',  '2026-01-16 11:30:00'),
(3, 2, 2, 1100.00, 'I designed logos for E-Cell and Coding Club — can share portfolio link. Quick turnaround.', 'PENDING',  '2026-01-19 10:00:00'),
(4, 3, 4, 750.00,  'Topped DSA internal last year. Structured notes + live problem-solving approach.', 'ACCEPTED', '2026-01-11 08:00:00'),
(5, 3, 5, 800.00,  'Can cover all topics but slightly higher rate due to schedule.', 'REJECTED', '2026-01-11 09:00:00'),
(6, 4, 3, 550.00,  'Calculus TA for MTH201. Patient explanations with step-by-step derivations.', 'ACCEPTED', '2026-01-06 14:00:00'),
(7, 5, 5, 1700.00, 'Edited 12 event recap videos. Use DaVinci Resolve, can match your brand colors.', 'PENDING',  '2026-01-23 16:00:00'),
(8, 6, 3, 3200.00, 'Shipped 2 production Node APIs with MySQL. Will follow your schema conventions.', 'PENDING',  '2026-01-26 10:00:00'),
(9, 6, 5, 3400.00, 'Full-stack dev — can also scaffold a simple React admin panel if needed.', 'PENDING',  '2026-01-26 12:00:00');

-- ---------------------------------------------------------------------------
-- TRANSACTIONS
-- ---------------------------------------------------------------------------

INSERT INTO Transactions (tx_id, gig_id, sender_id, receiver_id, amount, tx_type, status, timestamp) VALUES
(1, 3, 3, 3, 750.00,  'ESCROW_HOLD', 'SUCCESS', '2026-01-12 10:00:00'),
(2, 4, 4, 3, 550.00,  'ESCROW_HOLD', 'SUCCESS', '2026-01-07 09:00:00'),
(3, 4, 4, 3, 550.00,  'PAYOUT',      'SUCCESS', '2026-01-21 10:00:00');

-- ---------------------------------------------------------------------------
-- REVIEWS
-- ---------------------------------------------------------------------------

INSERT INTO Reviews (review_id, gig_id, reviewer_id, reviewee_id, rating, comments, created_at) VALUES
(1, 4, 4, 3, 5, 'Excellent session — cleared all my doubts on series convergence. Highly recommend!', '2026-01-21 11:00:00'),
(2, 4, 3, 4, 5, 'Great student, came prepared with specific problems. Smooth session.', '2026-01-21 11:30:00');

-- Recalculate ratings (trigger handles new inserts; seed uses pre-set values for demo)
UPDATE Users SET rating_avg = (SELECT ROUND(AVG(rating), 2) FROM Reviews WHERE reviewee_id = Users.user_id)
WHERE user_id IN (SELECT DISTINCT reviewee_id FROM Reviews);
