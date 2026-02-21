import nodemailer from 'nodemailer';

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT ?? 587),
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
}

export async function sendRSVPEmail(params: {
  to: string;
  meetingTitle: string;
  meetingId: string;
  token: string;
  inviterName: string;
}) {
  const { to, meetingTitle, token, inviterName } = params;
  const baseUrl = process.env.CLIENT_URL ?? 'http://localhost:5173';

  const yesUrl = `${process.env.SERVER_URL ?? 'http://localhost:3000'}/rsvp/${token}/yes`;
  const noUrl = `${process.env.SERVER_URL ?? 'http://localhost:3000'}/rsvp/${token}/no`;
  const meetingUrl = `${baseUrl}/meetings/${params.meetingId}`;

  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"Timefull" <${process.env.EMAIL_USER}>`,
    to,
    subject: `${inviterName} invited you to: ${meetingTitle}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4f46e5;">You're invited to a meeting</h2>
        <p><strong>${inviterName}</strong> invited you to <strong>${meetingTitle}</strong>.</p>
        <p>Will you be able to make it?</p>
        <div style="margin: 24px 0; display: flex; gap: 12px;">
          <a href="${yesUrl}" style="
            background: #22c55e; color: white; padding: 12px 24px;
            text-decoration: none; border-radius: 6px; font-weight: bold;
            display: inline-block; margin-right: 12px;">
            ✅ Yes, I'll attend
          </a>
          <a href="${noUrl}" style="
            background: #ef4444; color: white; padding: 12px 24px;
            text-decoration: none; border-radius: 6px; font-weight: bold;
            display: inline-block;">
            ❌ No, I can't make it
          </a>
        </div>
        <p style="color: #6b7280; font-size: 14px;">
          You can also view the meeting and set your availability:
          <a href="${meetingUrl}">${meetingUrl}</a>
        </p>
      </div>
    `,
  });
}

export async function sendScheduledEmail(params: {
  to: string;
  meetingTitle: string;
  scheduledAt: Date;
  durationMin: number;
  meetingId: string;
}) {
  const { to, meetingTitle, scheduledAt, durationMin } = params;
  const meetingUrl = `${process.env.CLIENT_URL ?? 'http://localhost:5173'}/meetings/${params.meetingId}`;

  const dateStr = scheduledAt.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  });

  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"Timefull" <${process.env.EMAIL_USER}>`,
    to,
    subject: `Meeting confirmed: ${meetingTitle}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4f46e5;">Meeting Confirmed!</h2>
        <p><strong>${meetingTitle}</strong> has been scheduled.</p>
        <p><strong>When:</strong> ${dateStr}</p>
        <p><strong>Duration:</strong> ${durationMin} minutes</p>
        <a href="${meetingUrl}" style="
          background: #4f46e5; color: white; padding: 12px 24px;
          text-decoration: none; border-radius: 6px; font-weight: bold;
          display: inline-block; margin-top: 12px;">
          View Meeting
        </a>
      </div>
    `,
  });
}
