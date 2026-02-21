import { Router } from 'express';
import { Invitation } from '../models';

const router = Router();

// Public — GET /rsvp/:token/yes  or  /rsvp/:token/no
router.get('/:token/:response', async (req, res, next) => {
  try {
    const { token, response } = req.params;

    if (response !== 'yes' && response !== 'no') {
      res.status(400).send('<h1>Invalid response</h1>');
      return;
    }

    const invitation = await Invitation.findOne({ token }).populate('meetingId').lean();

    if (!invitation) {
      res.status(404).send('<h1>Invitation not found or link expired.</h1>');
      return;
    }

    const rsvpStatus = response === 'yes' ? 'YES' : 'NO';

    await Invitation.findOneAndUpdate({ token }, { rsvpStatus, rsvpAt: new Date() });

    const clientUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';
    const emoji = response === 'yes' ? '✅' : '❌';
    const label = response === 'yes' ? "You're in!" : "Got it, you can't make it.";
    const color = response === 'yes' ? '#22c55e' : '#ef4444';
    const meeting = invitation.meetingId as unknown as { _id: string; title: string };

    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>RSVP - Timefull</title>
        <style>
          body { font-family: sans-serif; display: flex; align-items: center; justify-content: center;
                 min-height: 100vh; margin: 0; background: #f9fafb; }
          .card { background: white; border-radius: 12px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,.1);
                  text-align: center; max-width: 400px; }
          .emoji { font-size: 64px; margin-bottom: 16px; }
          h1 { color: ${color}; margin: 0 0 8px; }
          p { color: #6b7280; }
          a { display: inline-block; margin-top: 20px; background: #4f46e5; color: white;
              padding: 10px 22px; border-radius: 6px; text-decoration: none; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="emoji">${emoji}</div>
          <h1>${label}</h1>
          <p>Meeting: <strong>${meeting.title}</strong></p>
          <p>Your RSVP has been recorded.</p>
          <a href="${clientUrl}/meetings/${meeting._id}">View Meeting</a>
        </div>
      </body>
      </html>
    `);
  } catch (err) {
    next(err);
  }
});

export default router;
