import pool from '../config/db.js';

export async function applyToGig(req, res, next) {
  try {
    const { id: gigId } = req.params;
    const { bid_amount, pitch } = req.body;
    const applicantId = req.user.userId;

    if (!bid_amount || !pitch?.trim()) {
      return res.status(400).json({ error: 'Bid amount and pitch are required' });
    }

    if (Number(bid_amount) <= 0) {
      return res.status(400).json({ error: 'Bid amount must be greater than zero' });
    }

    const [gigs] = await pool.query('SELECT * FROM Gigs WHERE gig_id = ?', [gigId]);

    if (!gigs.length) {
      return res.status(404).json({ error: 'Gig not found' });
    }

    const gig = gigs[0];

    if (gig.status !== 'OPEN') {
      return res.status(400).json({ error: 'This gig is no longer accepting applications' });
    }

    if (gig.poster_id === applicantId) {
      return res.status(400).json({ error: 'You cannot apply to your own gig' });
    }

    const [result] = await pool.query(
      `INSERT INTO Applications (gig_id, applicant_id, bid_amount, pitch)
       VALUES (?, ?, ?, ?)`,
      [gigId, applicantId, Number(bid_amount), pitch.trim()]
    );

    const [rows] = await pool.query('SELECT * FROM Applications WHERE app_id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

export async function acceptApplication(req, res, next) {
  const connection = await pool.getConnection();

  try {
    const { appId } = req.params;
    const posterId = req.user.userId;

    await connection.beginTransaction();

    const [apps] = await connection.query(
      `SELECT a.*, g.poster_id, g.status AS gig_status, g.scheduled_start, g.scheduled_end
       FROM Applications a
       JOIN Gigs g ON g.gig_id = a.gig_id
       WHERE a.app_id = ?
       FOR UPDATE`,
      [appId]
    );

    if (!apps.length) {
      await connection.rollback();
      return res.status(404).json({ error: 'Application not found' });
    }

    const app = apps[0];

    if (app.poster_id !== posterId) {
      await connection.rollback();
      return res.status(403).json({ error: 'Only the gig poster can accept bids' });
    }

    if (app.gig_status !== 'OPEN') {
      await connection.rollback();
      return res.status(400).json({ error: 'Gig is not open for assignment' });
    }

    if (app.status !== 'PENDING') {
      await connection.rollback();
      return res.status(400).json({ error: 'Application is not pending' });
    }

    // Stored procedure: time-slot collision check
    const [collisionResult] = await connection.query(
      'CALL CheckTimeSlotCollision(?, ?, ?, @collision)',
      [app.applicant_id, app.scheduled_start, app.scheduled_end]
    );
    void collisionResult;

    const [[{ collision }]] = await connection.query('SELECT @collision AS collision');

    if (collision === 1) {
      await connection.rollback();
      return res.status(409).json({
        error: 'Applicant has a scheduling conflict with another assigned gig',
      });
    }

    // Pessimistic lock on gig row
    const [lockedGigs] = await connection.query(
      'SELECT * FROM Gigs WHERE gig_id = ? FOR UPDATE',
      [app.gig_id]
    );

    if (lockedGigs[0].status !== 'OPEN') {
      await connection.rollback();
      return res.status(409).json({ error: 'Gig was already assigned by another transaction' });
    }

    await connection.query(
      `UPDATE Applications SET status = 'ACCEPTED' WHERE app_id = ?`,
      [appId]
    );

    await connection.query(
      `UPDATE Applications SET status = 'REJECTED'
       WHERE gig_id = ? AND app_id != ? AND status = 'PENDING'`,
      [app.gig_id, appId]
    );

    await connection.query(
      `UPDATE Gigs SET status = 'ASSIGNED' WHERE gig_id = ?`,
      [app.gig_id]
    );

    await connection.query(
      `INSERT INTO Transactions (gig_id, sender_id, receiver_id, amount, tx_type, status)
       VALUES (?, ?, ?, ?, 'ESCROW_HOLD', 'SUCCESS')`,
      [app.gig_id, posterId, app.applicant_id, app.bid_amount]
    );

    await connection.commit();

    const [updated] = await pool.query(
      `SELECT a.*, u.name AS applicant_name
       FROM Applications a
       JOIN Users u ON u.user_id = a.applicant_id
       WHERE a.app_id = ?`,
      [appId]
    );

    res.json({ application: updated[0], message: 'Bid accepted — escrow hold created' });
  } catch (err) {
    await connection.rollback();
    next(err);
  } finally {
    connection.release();
  }
}
