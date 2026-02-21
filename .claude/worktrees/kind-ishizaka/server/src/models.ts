import { Schema, model, Document, Types } from 'mongoose';

// ── User ──────────────────────────────────────────────────────────────────────
export interface IUser extends Document {
  _id: Types.ObjectId;
  email: string;
  name: string;
  avatarUrl?: string;
  googleId: string;
  accessToken?: string;
  refreshToken?: string;
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    avatarUrl: String,
    googleId: { type: String, required: true, unique: true },
    accessToken: String,
    refreshToken: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const User = model<IUser>('User', UserSchema);

// ── Meeting ───────────────────────────────────────────────────────────────────
export interface IDateRange {
  startDate: Date;
  endDate: Date;
  startHour: number;
  endHour: number;
}

export type MeetingStatus = 'POLLING' | 'SCHEDULED' | 'COMPLETED';

export interface IMeeting extends Document {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  creatorId: Types.ObjectId;
  scheduledAt?: Date;
  durationMin?: number;
  status: MeetingStatus;
  dateRanges: IDateRange[];
  createdAt: Date;
  updatedAt: Date;
}

const MeetingSchema = new Schema<IMeeting>(
  {
    title: { type: String, required: true },
    description: String,
    creatorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    scheduledAt: Date,
    durationMin: Number,
    status: { type: String, enum: ['POLLING', 'SCHEDULED', 'COMPLETED'], default: 'POLLING' },
    dateRanges: [
      {
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        startHour: { type: Number, required: true },
        endHour: { type: Number, required: true },
      },
    ],
  },
  { timestamps: true }
);

export const Meeting = model<IMeeting>('Meeting', MeetingSchema);

// ── Availability ──────────────────────────────────────────────────────────────
export interface IAvailabilitySlot {
  slotStart: Date;
  slotEnd: Date;
}

export interface IAvailability extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  meetingId: Types.ObjectId;
  slots: IAvailabilitySlot[];
}

const AvailabilitySchema = new Schema<IAvailability>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true },
  slots: [
    {
      slotStart: { type: Date, required: true },
      slotEnd: { type: Date, required: true },
    },
  ],
});

AvailabilitySchema.index({ userId: 1, meetingId: 1 }, { unique: true });

export const Availability = model<IAvailability>('Availability', AvailabilitySchema);

// ── Invitation ────────────────────────────────────────────────────────────────
export type RSVPStatus = 'PENDING' | 'YES' | 'NO';

export interface IInvitation extends Document {
  _id: Types.ObjectId;
  meetingId: Types.ObjectId;
  userId?: Types.ObjectId;
  email: string;
  token: string;
  rsvpStatus: RSVPStatus;
  rsvpAt?: Date;
  createdAt: Date;
}

const InvitationSchema = new Schema<IInvitation>(
  {
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    email: { type: String, required: true },
    token: { type: String, required: true, unique: true },
    rsvpStatus: { type: String, enum: ['PENDING', 'YES', 'NO'], default: 'PENDING' },
    rsvpAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

InvitationSchema.index({ meetingId: 1, email: 1 }, { unique: true });

export const Invitation = model<IInvitation>('Invitation', InvitationSchema);

// ── Attendance ────────────────────────────────────────────────────────────────
export interface IAttendance extends Document {
  _id: Types.ObjectId;
  meetingId: Types.ObjectId;
  userId?: Types.ObjectId;
  email: string;
  rsvp: RSVPStatus;
  attended?: boolean;
  markedAt?: Date;
  createdAt: Date;
}

const AttendanceSchema = new Schema<IAttendance>(
  {
    meetingId: { type: Schema.Types.ObjectId, ref: 'Meeting', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    email: { type: String, required: true },
    rsvp: { type: String, enum: ['PENDING', 'YES', 'NO'], required: true },
    attended: Boolean,
    markedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AttendanceSchema.index({ meetingId: 1, email: 1 }, { unique: true });

export const Attendance = model<IAttendance>('Attendance', AttendanceSchema);
