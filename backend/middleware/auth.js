import jwt from 'jsonwebtoken';
import pool from '../config/db.js';

const COLLEGE_EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.(edu|ac\.in|edu\.in)$/;

export { COLLEGE_EMAIL_REGEX };

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export async function loadUser(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email, rating_avg, created_at FROM Users WHERE user_id = ?',
      [req.user.userId]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }
    req.dbUser = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

export function validateCollegeEmail(email) {
  return COLLEGE_EMAIL_REGEX.test(email);
}
