import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { Meeting, Attendance } from '../models';

const router = Router({ mergeParams: true });

// GET /api/meetings/:id/attendance
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const attendances = await Attendance.find({ meetingId: req.params.id })
      .populate('userId', 'name email avatarUrl')
      .sort({ email: 1 })
      .lean();

    const total = attendances.length;
    const rsvpYes = attendances.filter((a) => a.rsvp === 'YES').length;
    const attended = attendances.filter((a) => a.attended === true).length;
    const noShows = attendances.filter((a) => a.rsvp === 'YES' && a.attended === false).length;

    res.json({
      attendances: attendances.map((a) => ({ ...a, id: a._id, user: a.userId })),
      stats: { total, rsvpYes, attended, noShows },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/meetings/:id/attendance/:email
router.patch('/:email', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const meeting = await Meeting.findById(req.params.id).lean();

    if (!meeting) { res.status(404).json({ error: 'Meeting not found' }); return; }
    if (meeting.creatorId.toString() !== userId) {
      res.status(403).json({ error: 'Only the meeting creator can mark attendance' }); return;
    }

    const { attended } = req.body as { attended: boolean };
    const email = decodeURIComponent(req.params.email);

    const updated = await Attendance.findOneAndUpdate(
      { meetingId: req.params.id, email },
      { attended, markedAt: new Date() },
      { new: true }
    );

    res.json({ ...updated?.toObject(), id: updated?._id });
  } catch (err) {
    next(err);
  }
});

export default router;
