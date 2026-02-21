import type { RSVPStatus, MeetingStatus } from '../../types';

const rsvpColors: Record<RSVPStatus, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  YES: 'bg-green-100 text-green-800',
  NO: 'bg-red-100 text-red-800',
};

const statusColors: Record<MeetingStatus, string> = {
  POLLING: 'bg-blue-100 text-blue-800',
  SCHEDULED: 'bg-indigo-100 text-indigo-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
};

export function RSVPBadge({ status }: { status: RSVPStatus }) {
  const labels: Record<RSVPStatus, string> = { PENDING: 'Pending', YES: 'Yes', NO: 'No' };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${rsvpColors[status]}`}>
      {labels[status]}
    </span>
  );
}

export function MeetingStatusBadge({ status }: { status: MeetingStatus }) {
  const labels: Record<MeetingStatus, string> = {
    POLLING: 'Polling',
    SCHEDULED: 'Scheduled',
    COMPLETED: 'Completed',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusColors[status]}`}>
      {labels[status]}
    </span>
  );
}
