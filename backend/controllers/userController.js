import pool from '../config/db.js';

export async function getDashboard(req, res, next) {
  try {
    const userId = req.user.userId;

    const [[earnings]] = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM Transactions
       WHERE receiver_id = ? AND tx_type = 'PAYOUT' AND status = 'SUCCESS'`,
      [userId]
    );

    const [[spent]] = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) AS total
       FROM Transactions
       WHERE sender_id = ? AND tx_type IN ('ESCROW_HOLD', 'PAYOUT') AND status = 'SUCCESS'`,
      [userId]
    );

    const [[activePosted]] = await pool.query(
      `SELECT COUNT(*) AS count FROM Gigs
       WHERE poster_id = ? AND status IN ('OPEN', 'ASSIGNED')`,
      [userId]
    );

    const [[activeAssigned]] = await pool.query(
      `SELECT COUNT(*) AS count
       FROM Applications a
       JOIN Gigs g ON g.gig_id = a.gig_id
       WHERE a.applicant_id = ? AND a.status = 'ACCEPTED' AND g.status = 'ASSIGNED'`,
      [userId]
    );

    const [[completed]] = await pool.query(
      `SELECT COUNT(*) AS count FROM Gigs
       WHERE (poster_id = ? OR gig_id IN (
         SELECT gig_id FROM Applications WHERE applicant_id = ? AND status = 'ACCEPTED'
       )) AND status = 'COMPLETED'`,
      [userId, userId]
    );

    const [monthlyEarnings] = await pool.query(
      `SELECT DATE_FORMAT(timestamp, '%Y-%m') AS month, SUM(amount) AS total
       FROM Transactions
       WHERE receiver_id = ? AND tx_type = 'PAYOUT' AND status = 'SUCCESS'
       GROUP BY DATE_FORMAT(timestamp, '%Y-%m')
       ORDER BY month ASC
       LIMIT 12`,
      [userId]
    );

    const [completionStats] = await pool.query(
      `SELECT status, COUNT(*) AS count
       FROM (
         SELECT g.status FROM Gigs g WHERE g.poster_id = ?
         UNION ALL
         SELECT g.status FROM Applications a
         JOIN Gigs g ON g.gig_id = a.gig_id
         WHERE a.applicant_id = ? AND a.status = 'ACCEPTED'
       ) combined
       GROUP BY status`,
      [userId, userId]
    );

    const [postedGigs] = await pool.query(
      `SELECT g.*, COUNT(a.app_id) AS application_count
       FROM Gigs g
       LEFT JOIN Applications a ON a.gig_id = g.gig_id
       WHERE g.poster_id = ?
       GROUP BY g.gig_id
       ORDER BY g.created_at DESC`,
      [userId]
    );

    const [myApplications] = await pool.query(
      `SELECT a.*, g.title, g.status AS gig_status, g.scheduled_start, g.scheduled_end,
              u.name AS poster_name
       FROM Applications a
       JOIN Gigs g ON g.gig_id = a.gig_id
       JOIN Users u ON u.user_id = g.poster_id
       WHERE a.applicant_id = ?
       ORDER BY a.created_at DESC`,
      [userId]
    );

    const [completedGigs] = await pool.query(
      `SELECT g.*,
              CASE WHEN g.poster_id = ? THEN 'poster' ELSE 'worker' END AS role,
              u_poster.name AS poster_name,
              u_worker.user_id AS worker_id,
              u_worker.name AS worker_name
       FROM Gigs g
       JOIN Users u_poster ON u_poster.user_id = g.poster_id
       LEFT JOIN Applications a ON a.gig_id = g.gig_id AND a.status = 'ACCEPTED'
       LEFT JOIN Users u_worker ON u_worker.user_id = a.applicant_id
       WHERE g.status = 'COMPLETED'
         AND (g.poster_id = ? OR a.applicant_id = ?)
       ORDER BY g.scheduled_end DESC`,
      [userId, userId, userId]
    );

    res.json({
      summary: {
        earnings: Number(earnings.total),
        spent: Number(spent.total),
        activeGigs: Number(activePosted.count) + Number(activeAssigned.count),
        completedGigs: Number(completed.count),
      },
      charts: {
        monthlyEarnings,
        completionStats,
      },
      postedGigs,
      myApplications,
      completedGigs,
    });
  } catch (err) {
    next(err);
  }
}

export async function createReview(req, res, next) {
  try {
    const { gig_id, reviewee_id, rating, comments } = req.body;
    const reviewerId = req.user.userId;

    if (!gig_id || !reviewee_id || !rating) {
      return res.status(400).json({ error: 'gig_id, reviewee_id, and rating are required' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5' });
    }

    if (Number(reviewee_id) === reviewerId) {
      return res.status(400).json({ error: 'You cannot review yourself' });
    }

    const [gigs] = await pool.query(
      'SELECT * FROM Gigs WHERE gig_id = ? AND status = \'COMPLETED\'',
      [gig_id]
    );

    if (!gigs.length) {
      return res.status(400).json({ error: 'Can only review completed gigs' });
    }

    const gig = gigs[0];
    const [accepted] = await pool.query(
      'SELECT applicant_id FROM Applications WHERE gig_id = ? AND status = \'ACCEPTED\'',
      [gig_id]
    );

    const participants = new Set([gig.poster_id, accepted[0]?.applicant_id].filter(Boolean));

    if (!participants.has(reviewerId) || !participants.has(Number(reviewee_id))) {
      return res.status(403).json({ error: 'You can only review the other party on this gig' });
    }

    const [result] = await pool.query(
      `INSERT INTO Reviews (gig_id, reviewer_id, reviewee_id, rating, comments)
       VALUES (?, ?, ?, ?, ?)`,
      [gig_id, reviewerId, reviewee_id, rating, comments || null]
    );

    const [review] = await pool.query('SELECT * FROM Reviews WHERE review_id = ?', [result.insertId]);

    const [reviewee] = await pool.query(
      'SELECT user_id, name, rating_avg FROM Users WHERE user_id = ?',
      [reviewee_id]
    );

    res.status(201).json({
      review: review[0],
      updatedRating: reviewee[0]?.rating_avg,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { skill_ids } = req.body;
    const userId = req.user.userId;

    if (!Array.isArray(skill_ids)) {
      return res.status(400).json({ error: 'skill_ids must be an array' });
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.query('DELETE FROM UserSkills WHERE user_id = ?', [userId]);

      for (const skillId of skill_ids) {
        await connection.query(
          'INSERT INTO UserSkills (user_id, skill_id) VALUES (?, ?)',
          [userId, skillId]
        );
      }

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

    const [skills] = await pool.query(
      `SELECT s.skill_id, s.skill_name, s.category
       FROM UserSkills us JOIN Skills s ON s.skill_id = us.skill_id
       WHERE us.user_id = ?`,
      [userId]
    );

    res.json({ skills });
  } catch (err) {
    next(err);
  }
}

export async function getAllSkills(_req, res, next) {
  try {
    const [rows] = await pool.query('SELECT * FROM Skills ORDER BY category, skill_name');
    res.json(rows);
  } catch (err) {
    next(err);
  }
}
