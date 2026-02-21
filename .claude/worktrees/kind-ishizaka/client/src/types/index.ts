export type RSVPStatus = 'PENDING' | 'YES' | 'NO';
export type MeetingStatus = 'POLLING' | 'SCHEDULED' | 'COMPLETED';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

export interface DateRange {
  id: string;
  meetingId: string;
  startDate: string;
  endDate: string;
  startHour: number;
  endHour: number;
}

export interface Meeting {
  id: string;
  title: string;
  description?: string;
  creatorId: string;
  creator: User;
  scheduledAt?: string;
  durationMin?: number;
  status: MeetingStatus;
  dateRanges: DateRange[];
  invitations?: Invitation[];
  attendances?: Attendance[];
  createdAt: string;
  updatedAt: string;
  _count?: { invitations: number };
}

export interface Invitation {
  id: string;
  meetingId: string;
  userId?: string;
  user?: User;
  email: string;
  token: string;
  rsvpStatus: RSVPStatus;
  rsvpAt?: string;
  createdAt: string;
}

export interface AvailabilitySlot {
  slotStart: string;
  slotEnd: string;
}

export interface UserAvailability {
  id: string;
  userId: string;
  user: User;
  meetingId: string;
  slots: (AvailabilitySlot & { id: string; availabilityId: string })[];
}

export interface Attendance {
  id: string;
  meetingId: string;
  userId?: string;
  user?: User;
  email: string;
  rsvp: RSVPStatus;
  attended?: boolean;
  markedAt?: string;
}

export interface AttendanceStats {
  total: number;
  rsvpYes: number;
  attended: number;
  noShows: number;
}

export interface BusyBlock {
  start: string;
  end: string;
}
