import express from 'express';
import { generateToken } from '../middleware/auth.js';
import { validateBody } from '../validators/middleware.js';
import { z } from 'zod';

const router = express.Router();

// ── Schemas ──
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// ── POST /auth/login ──
router.post('/login', validateBody(loginSchema), (req, res) => {
  const { email, password } = req.body;

  // TODO: Replace with real user database lookup
  // For MVP, accept any valid email/password combination
  // In production, verify against hashed password in DB

  const token = generateToken({
    userId: 'user_' + Date.now(),
    email,
    role: 'admin',
  });

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      accessToken: token,
      tokenType: 'Bearer',
      expiresIn: '24h',
      user: {
        email,
        role: 'admin',
      },
    },
  });
});

// ── POST /auth/refresh ──
router.post('/refresh', (req, res) => {
  // TODO: Implement refresh token logic
  res.status(200).json({
    success: true,
    message: 'Token refreshed',
    data: {
      accessToken: generateToken({ userId: 'user_' + Date.now(), email: 'user@example.com' }),
      tokenType: 'Bearer',
      expiresIn: '24h',
    },
  });
});

export default router;
