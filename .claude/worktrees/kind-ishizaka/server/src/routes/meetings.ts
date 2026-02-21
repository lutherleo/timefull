import { Router } from 'express';
import { randomBytes } from 'crypto';
import { requireAuth } from '../middleware/auth';
import { Meeting, Invitation, Attendance, User } from '../models';
import { sendRSVPEmail, sendScheduledEmail } from '../services/email';

const router = Router();

function makeToken() {
  return randomBytes(24).toString('hex');
}

// List meetings (created + invited)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const invitations = await Invitation.find({ userId }).lean();
    const invitedMeetingIds = invitations.map((i) => i.meetingId);

    const meetings = await Meeting.find({
      $or: [{ creatorId: userId }, { _id: { $in: invitedMeetingIds } }],
    })
      .populate('creatorId', 'name email avatarUrl')
      .sort({ createdAt: -1 })
      .lean();

    const withCounts = await Promise.all(
      meetings.map(async (m) => ({
        ...m,
        id: m._id,
        creator: m.creatorId,
        _count: { invitations: await Invitation.countDocuments({ meetingId: m._id }) },
      }))
    );

    res.json(withCounts);
  } catch (err) {
    next(err);
  }
});

// Get single meeting
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('creatorId', 'name email avatarUrl')
      .lean();

    if (!meeting) { res.status(404).json({ error: 'Meeting not found' }); return; }

    const [invitations, attendances] = await Promise.all([
      Invitation.find({ meetingId: meeting._id })
        .populate('userId', 'name email avatarUrl')
        .lean(),
      Attendance.find({ meetingId: meeting._id })
        .populate('userId', 'name email avatarUrl')
        .lean(),
    ]);

    res.json({
      ...meeting,
      id: meeting._id,
      creator: meeting.creatorId,
      invitations: invitations.map((i) => ({ ...i, id: i._id, user: i.userId })),
      attendances: attendances.map((a) => ({ ...a, id: a._id, user: a.userId })),
    });
  } catch (err) {
    next(err);
  }
});

// Create meeting
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const { title, description, dateRanges } = req.body;

    const meeting = await Meeting.create({
      title,
      description,
      creatorId: userId,
      dateRanges: dateRanges.map((dr: { startDate: string; endDate: string; startHour: number; endHour: number }) => ({
        startDate: new Date(dr.startDate),
        endDate: new Date(dr.endDate),
        startHour: dr.startHour,
        endHour: dr.endHour,
      })),
    });

    res.status(201).json({ ...meeting.toObject(), id: meeting._id });
  } catch (err) {
    next(err);
  }
});

// Update meeting
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) { res.status(404).json({ error: 'Meeting not found' }); return; }
    if (meeting.creatorId.toString() !== userId) { res.status(403).json({ error: 'Forbidden' }); return; }

    const { title, description, scheduledAt, durationMin, status } = req.body;
    const prevStatus = meeting.status;

    if (title !== undefined) meeting.title = title;
    if (description !== undefined) meeting.description = description;
    if (scheduledAt !== undefined) meeting.scheduledAt = new Date(scheduledAt);
    if (durationMin !== undefined) meeting.durationMin = durationMin;
    if (status !== undefined) meeting.status = status;

    await meeting.save();

    // When moving to SCHEDULED: snapshot attendance rows + notify
    if (status === 'SCHEDULED' && prevStatus !== 'SCHEDULED') {
      const invitations = await Invitation.find({ meetingId: meeting._id });

      for (const inv of invitations) {
        await Attendance.findOneAndUpdate(
          { meetingId: meeting._id, email: inv.email },
          { $setOnInsert: { meetingId: meeting._id, userId: inv.userId, email: inv.email, rsvp: inv.rsvpStatus } },
          { upsert: true, new: true }
        );

        if (meeting.scheduledAt) {
          sendScheduledEmail({
            to: inv.email,
            meetingTitle: meeting.title,
            scheduledAt: meeting.scheduledAt,
            durationMin: meeting.durationMin ?? 60,
            meetingId: meeting._id.toString(),
          }).catch(console.error);
        }
      }
    }

    res.json({ ...meeting.toObject(), id: meeting._id });
  } catch (err) {
    next(err);
  }
});

// Delete meeting
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) { res.status(404).json({ error: 'Meeting not found' }); return; }
    if (meeting.creatorId.toString() !== userId) { res.status(403).json({ error: 'Forbidden' }); return; }

    await Promise.all([
      meeting.deleteOne(),
      Invitation.deleteMany({ meetingId: meeting._id }),
      Attendance.deleteMany({ meetingId: meeting._id }),
    ]);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Invite people
router.post('/:id/invite', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as { id: string }).id;
    const meeting = await Meeting.findById(req.params.id).populate<{ creatorId: { name: string } }>('creatorId', 'name');

    if (!meeting) { res.status(404).json({ error: 'Meeting not found' }); return; }
    if ((meeting.creatorId as unknown as { _id: { toString(): string } })._id?.toString() !== userId) {
      res.status(403).json({ error: 'Forbidden' }); return;
    }

    const { emails } = req.body as { emails: string[] };
    const results: { email: string; status: string }[] = [];

    for (const email of emails) {
      const token = makeToken();

      // Link to existing user if they're in the system
      const existingUser = await User.findOne({ email }).lean();

      const inv = await Invitation.findOneAndUpdate(
        { meetingId: meeting._id, email },
        { $setOnInsert: { meetingId: meeting._id, email, token, userId: existingUser?._id } },
        { upsert: true, new: true }
      );

      sendRSVPEmail({
        to: email,
        meetingTitle: meeting.title,
        meetingId: meeting._id.toString(),
        token: inv.token,
        inviterName: (meeting.creatorId as unknown as { name: string }).name,
      }).catch(console.error);

      results.push({ email, status: 'invited' });
    }

    res.json({ invited: results });
  } catch (err) {
    next(err);
  }
});

export default router;
