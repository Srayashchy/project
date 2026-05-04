const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

function generateToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function register(req, res) {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  try {
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0)
      return res.status(409).json({ error: 'Email already registered.' });
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO users (name, email, password, phone, role)
       VALUES ($1, $2, $3, $4, 'patient') RETURNING id, name, email, phone, role`,
      [name, email, hashedPassword, phone || null]
    );
    const user = result.rows[0];
    res.status(201).json({ message: 'Registration successful.', token: generateToken(user), user });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });
  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0)
      return res.status(401).json({ error: 'Invalid email or password.' });
    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ error: 'Invalid email or password.' });
    res.json({ message: 'Login successful.', token: generateToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

async function googleAuth(req, res) {
  const { access_token } = req.body || {};
  if (!access_token)
    return res.status(400).json({ error: 'Google access token is required.' });
  try {
    const googleRes = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${access_token}`);
    if (!googleRes.ok)
      return res.status(401).json({ error: 'Invalid Google token.' });
    const { sub: googleId, email, name } = await googleRes.json();
    if (!email)
      return res.status(400).json({ error: 'Could not get email from Google.' });
    let userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    let user;
    if (userResult.rows.length > 0) {
      user = userResult.rows[0];
      if (!user.google_id)
        await pool.query('UPDATE users SET google_id = $1 WHERE id = $2', [googleId, user.id]);
    } else {
      const insert = await pool.query(
        `INSERT INTO users (name, email, password, google_id, role)
         VALUES ($1, $2, '', $3, 'patient') RETURNING id, name, email, role`,
        [name || email.split('@')[0], email, googleId]
      );
      user = insert.rows[0];
    }
    res.json({ message: 'Google login successful.', token: generateToken(user), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error('Google auth error:', err.message);
    res.status(500).json({ error: 'Google authentication failed.' });
  }
}

async function getMe(req, res) {
  try {
    const result = await pool.query('SELECT id, name, email, phone, role FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found.' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
}

module.exports = { register, login, googleAuth, getMe };