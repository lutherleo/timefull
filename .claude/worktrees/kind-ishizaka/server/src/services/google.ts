import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';

export function createOAuth2Client(): OAuth2Client {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_CALLBACK_URL
  );
}

export async function getCalendarBusyTimes(
  accessToken: string,
  refreshToken: string,
  timeMin: string,
  timeMax: string
): Promise<{ start: string; end: string }[]> {
  const auth = createOAuth2Client();
  auth.setCredentials({ access_token: accessToken, refresh_token: refreshToken });

  const calendar = google.calendar({ version: 'v3', auth });

  const response = await calendar.freebusy.query({
    requestBody: {
      timeMin,
      timeMax,
      items: [{ id: 'primary' }],
    },
  });

  const busy = response.data.calendars?.primary?.busy ?? [];
  return busy.map((b) => ({ start: b.start!, end: b.end! }));
}
