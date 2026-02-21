import { Router } from 'express';
import passport from 'passport';

const router = Router();

// Kick off Google OAuth - request calendar scope too
router.get(
  '/google',
  passport.authenticate('google', {
    scope: [
      'profile',
      'email',
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    accessType: 'offline',
    prompt: 'consent',
  } as object)
);

// Google OAuth callback
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: `${process.env.CLIENT_URL}/login?error=1` }),
  (_req, res) => {
    res.redirect(`${process.env.CLIENT_URL ?? 'http://localhost:5173'}/`);
  }
);

// Logout
router.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.json({ ok: true });
  });
});

// Current user
router.get('/me', (req, res) => {
  if (!req.user) {
    res.status(401).json({ user: null });
    return;
  }
  res.json({ user: req.user });
});

export default router;
