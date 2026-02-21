import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getCalendarBusyTimes } from '../services/google';
import { User } from '../models';

const router = Router();

// GET /api/calendar/busy?start=ISO&end=ISO
router.get('/busy', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const user = await User.findById(userId).lean();

    if (!user?.accessToken || !user?.refreshToken) {
      res.status(400).json({ error: 'No Google Calendar access. Please re-login.' });
      return;
    }

    const { start, end } = req.query as { start: string; end: string };
    if (!start || !end) {
      res.status(400).json({ error: 'start and end query params required' });
      return;
    }

    const busy = await getCalendarBusyTimes(user.accessToken, user.refreshToken, start, end);
    res.json({ busy });
  } catch (err) {
    next(err);
  }
});

export default router;
