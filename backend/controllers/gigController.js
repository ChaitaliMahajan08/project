import pool from '../config/db.js';

export async function listGigs(req, res, next) {
  try {
    const {
      q,
      category,
      minBudget,
      maxBudget,
      sort = 'newest',
      status = 'OPEN',
    } = req.query;

    let sql = `
      SELECT
        g.gig_id, g.title, g.description, g.budget, g.status,
        g.scheduled_start, g.scheduled_end, g.created_at,
        u.user_id AS poster_id, u.name AS poster_name, u.rating_avg AS poster_rating,
        COUNT(DISTINCT a.app_id) AS application_count,
        GROUP_CONCAT(DISTINCT s.category) AS categories
      FROM Gigs g
      JOIN Users u ON u.user_id = g.poster_id
      LEFT JOIN Applications a ON a.gig_id = g.gig_id
      LEFT JOIN UserSkills us ON us.user_id = u.user_id
      LEFT JOIN Skills s ON s.skill_id = us.skill_id
      WHERE g.status = ?
    `;
    const params = [status];

    if (q) {
      sql += ' AND (g.title LIKE ? OR g.description LIKE ?)';
      const term = `%${q}%`;
      params.push(term, term);
    }

    if (category) {
      sql += ' AND s.category = ?';
      params.push(category);
    }

    if (minBudget) {
      sql += ' AND g.budget >= ?';
      params.push(Number(minBudget));
    }

    if (maxBudget) {
      sql += ' AND g.budget <= ?';
      params.push(Number(maxBudget));
    }

    sql += `
      GROUP BY g.gig_id, g.title, g.description, g.budget, g.status,
               g.scheduled_start, g.scheduled_end, g.created_at,
               u.user_id, u.name, u.rating_avg
    `;

    const sortMap = {
      newest: 'g.created_at DESC',
      oldest: 'g.created_at ASC',
      budget_high: 'g.budget DESC',
      budget_low: 'g.budget ASC',
      date_soon: 'g.scheduled_start ASC',
    };
    sql += ` ORDER BY ${sortMap[sort] || sortMap.newest}`;

    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

export async function getGig(req, res, next) {
  try {
    const { id } = req.params;

    const [gigs] = await pool.query(
      `SELECT g.*, u.name AS poster_name, u.email AS poster_email, u.rating_avg AS poster_rating
       FROM Gigs g
       JOIN Users u ON u.user_id = g.poster_id
       WHERE g.gig_id = ?`,
      [id]
    );

    if (!gigs.length) {
      return res.status(404).json({ error: 'Gig not found' });
    }

    const [applications] = await pool.query(
      `SELECT a.*, u.name AS applicant_name, u.rating_avg AS applicant_rating
       FROM Applications a
       JOIN Users u ON u.user_id = a.applicant_id
       WHERE a.gig_id = ?
       ORDER BY a.created_at DESC`,
      [id]
    );

    res.json({ ...gigs[0], applications });
  } catch (err) {
    next(err);
  }
}

export async function createGig(req, res, next) {
  try {
    const { title, description, budget, scheduled_start, scheduled_end } = req.body;
    const posterId = req.user.userId;

    if (!title?.trim() || !description?.trim() || budget == null || !scheduled_start || !scheduled_end) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (Number(budget) <= 0) {
      return res.status(400).json({ error: 'Budget must be greater than zero' });
    }

    const start = new Date(scheduled_start);
    const end = new Date(scheduled_end);
    const now = new Date();

    if (start <= now) {
      return res.status(400).json({ error: 'Scheduled start must be in the future' });
    }

    if (end <= start) {
      return res.status(400).json({ error: 'Scheduled end must be after start' });
    }

    const [result] = await pool.query(
      `INSERT INTO Gigs (poster_id, title, description, budget, scheduled_start, scheduled_end)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [posterId, title.trim(), description.trim(), Number(budget), scheduled_start, scheduled_end]
    );

    const [rows] = await pool.query('SELECT * FROM Gigs WHERE gig_id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

export async function completeGig(req, res, next) {
  const connection = await pool.getConnection();

  try {
    const { id } = req.params;
    const userId = req.user.userId;

    await connection.beginTransaction();

    const [gigs] = await connection.query(
      'SELECT * FROM Gigs WHERE gig_id = ? FOR UPDATE',
      [id]
    );

    if (!gigs.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Gig not found' });
    }

    const gig = gigs[0];

    if (gig.poster_id !== userId) {
      await connection.rollback();
      return res.status(403).json({ error: 'Only the poster can mark this gig complete' });
    }

    if (gig.status !== 'ASSIGNED') {
      await connection.rollback();
      return res.status(400).json({ error: 'Gig must be in ASSIGNED status to complete' });
    }

    const [accepted] = await connection.query(
      `SELECT a.applicant_id, a.bid_amount
       FROM Applications a
       WHERE a.gig_id = ? AND a.status = 'ACCEPTED'
       LIMIT 1`,
      [id]
    );

    if (!accepted.length) {
      await connection.rollback();
      return res.status(400).json({ error: 'No accepted applicant found' });
    }

    const worker = accepted[0];

    await connection.query(
      `UPDATE Gigs SET status = 'COMPLETED' WHERE gig_id = ?`,
      [id]
    );

    await connection.query(
      `INSERT INTO Transactions (gig_id, sender_id, receiver_id, amount, tx_type, status)
       VALUES (?, ?, ?, ?, 'PAYOUT', 'SUCCESS')`,
      [id, userId, worker.applicant_id, worker.bid_amount]
    );

    await connection.commit();

    const [updated] = await pool.query('SELECT * FROM Gigs WHERE gig_id = ?', [id]);
    res.json({ gig: updated[0], message: 'Gig completed and payout recorded' });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}

export async function getCategories(_req, res, next) {
  try {
    const [rows] = await pool.query('SELECT DISTINCT category FROM Skills ORDER BY category');
    res.json(rows.map((r) => r.category));
  } catch (err) {
    next(err);
  }
}
