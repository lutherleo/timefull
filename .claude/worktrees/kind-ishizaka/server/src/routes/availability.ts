import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { Availability } from '../models';

const router = Router({ mergeParams: true });

// GET /api/meetings/:id/availability
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const availabilities = await Availability.find({ meetingId: req.params.id })
      .populate('userId', 'name email avatarUrl')
      .lean();

    const overlapMap: Record<string, number> = {};
    for (const av of availabilities) {
      for (const slot of av.slots) {
        const key = new Date(slot.slotStart).toISOString();
        overlapMap[key] = (overlapMap[key] ?? 0) + 1;
      }
    }

    res.json({
      availabilities: availabilities.map((a) => ({ ...a, id: a._id, user: a.userId })),
      overlapMap,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/meetings/:id/availability
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const { slots } = req.body as { slots: { slotStart: string; slotEnd: string }[] };

    await Availability.findOneAndUpdate(
      { userId, meetingId: req.params.id },
      {
        $set: {
          slots: slots.map((s) => ({
            slotStart: new Date(s.slotStart),
            slotEnd: new Date(s.slotEnd),
          })),
        },
      },
      { upsert: true, new: true }
    );

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
