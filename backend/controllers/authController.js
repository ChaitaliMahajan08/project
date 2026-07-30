import bcrypt from 'bcrypt';
import pool from '../config/db.js';
import { signToken } from '../config/jwt.js';
import { validateCollegeEmail } from '../middleware/auth.js';

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    if (!validateCollegeEmail(email)) {
      return res.status(400).json({
        error: 'Email must be a valid college address (@*.edu, @*.ac.in, or @*.edu.in)',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO Users (name, email, password_hash) VALUES (?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), passwordHash]
    );

    const userId = result.insertId;
    const token = signToken({ userId, email: email.trim().toLowerCase() });

    res.status(201).json({
      token,
      user: { user_id: userId, name: name.trim(), email: email.trim().toLowerCase(), rating_avg: 0 },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [rows] = await pool.query(
      'SELECT user_id, name, email, password_hash, rating_avg FROM Users WHERE email = ?',
      [email.trim().toLowerCase()]
    );

    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signToken({ userId: user.user_id, email: user.email });

    res.json({
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        rating_avg: user.rating_avg,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT user_id, name, email, rating_avg, created_at FROM Users WHERE user_id = ?',
      [req.user.userId]
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    const [skills] = await pool.query(
      `SELECT s.skill_id, s.skill_name, s.category
       FROM UserSkills us
       JOIN Skills s ON s.skill_id = us.skill_id
       WHERE us.user_id = ?`,
      [req.user.userId]
    );

    res.json({ ...rows[0], skills });
  } catch (err) {
    next(err);
  }
}
