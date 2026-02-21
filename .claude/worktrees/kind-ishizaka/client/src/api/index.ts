import type {
  Meeting,
  UserAvailability,
  Attendance,
  AttendanceStats,
  BusyBlock,
} from '../types';

const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

// Auth
export const getMe = () =>
  fetch('/auth/me', { credentials: 'include' }).then((r) => r.json());

export const logout = () =>
  fetch('/auth/logout', { method: 'POST', credentials: 'include' }).then((r) => r.json());

// Meetings
export const listMeetings = () => request<Meeting[]>('/meetings');

export const getMeeting = (id: string) => request<Meeting>(`/meetings/${id}`);

export const createMeeting = (data: {
  title: string;
  description?: string;
  dateRanges: { startDate: string; endDate: string; startHour: number; endHour: number }[];
}) => request<Meeting>('/meetings', { method: 'POST', body: JSON.stringify(data) });

export const updateMeeting = (id: string, data: Partial<Meeting & { scheduledAt: string }>) =>
  request<Meeting>(`/meetings/${id}`, { method: 'PATCH', body: JSON.stringify(data) });

export const deleteMeeting = (id: string) =>
  request<{ ok: boolean }>(`/meetings/${id}`, { method: 'DELETE' });

export const inviteToMeeting = (id: string, emails: string[]) =>
  request<{ invited: { email: string; status: string }[] }>(`/meetings/${id}/invite`, {
    method: 'POST',
    body: JSON.stringify({ emails }),
  });

// Availability
export const getAvailability = (meetingId: string) =>
  request<{ availabilities: UserAvailability[]; overlapMap: Record<string, number> }>(
    `/meetings/${meetingId}/availability`
  );

export const saveAvailability = (
  meetingId: string,
  slots: { slotStart: string; slotEnd: string }[]
) =>
  request<{ ok: boolean }>(`/meetings/${meetingId}/availability`, {
    method: 'POST',
    body: JSON.stringify({ slots }),
  });

// Attendance
export const getAttendance = (meetingId: string) =>
  request<{ attendances: Attendance[]; stats: AttendanceStats }>(
    `/meetings/${meetingId}/attendance`
  );

export const markAttendance = (meetingId: string, email: string, attended: boolean) =>
  request<Attendance>(
    `/meetings/${meetingId}/attendance/${encodeURIComponent(email)}`,
    { method: 'PATCH', body: JSON.stringify({ attended }) }
  );

// Google Calendar
export const getCalendarBusy = (start: string, end: string) =>
  request<{ busy: BusyBlock[] }>(`/calendar/busy?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
