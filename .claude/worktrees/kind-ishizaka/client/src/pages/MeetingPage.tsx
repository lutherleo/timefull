import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMeeting } from '../hooks/useMeetings';
import { getAvailability, updateMeeting } from '../api';
import { AvailabilityGrid } from '../components/availability/AvailabilityGrid';
import { AttendanceTable } from '../components/attendance/AttendanceTable';
import { InviteModal } from '../components/meetings/InviteModal';
import { RSVPBadge, MeetingStatusBadge } from '../components/ui/Badge';
import { Spinner } from '../components/ui/Spinner';
import type { User, UserAvailability } from '../types';

interface Props {
  currentUser: User;
}

export function MeetingPage({ currentUser }: Props) {
  const { id } = useParams<{ id: string }>();
  const { meeting, loading, error, refresh } = useMeeting(id!);
  const [availabilities, setAvailabilities] = useState<UserAvailability[]>([]);
  const [overlapMap, setOverlapMap] = useState<Record<string, number>>({});
  const [showInvite, setShowInvite] = useState(false);
  const [tab, setTab] = useState<'availability' | 'attendance' | 'invites'>('availability');
  const [scheduling, setScheduling] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({ scheduledAt: '', durationMin: 60 });

  const loadAvailability = () => {
    if (!id) return;
    getAvailability(id).then(({ availabilities: a, overlapMap: o }) => {
      setAvailabilities(a);
      setOverlapMap(o);
    });
  };

  useEffect(() => { loadAvailability(); }, [id]);

  const isCreator = meeting?.creatorId === currentUser.id;

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !scheduleForm.scheduledAt) return;
    setScheduling(true);
    try {
      await updateMeeting(id, {
        scheduledAt: scheduleForm.scheduledAt,
        durationMin: scheduleForm.durationMin,
        status: 'SCHEDULED' as const,
      });
      refresh();
    } finally {
      setScheduling(false);
    }
  };

  const handleComplete = async () => {
    if (!id) return;
    await updateMeeting(id, { status: 'COMPLETED' as const });
    refresh();
  };

  if (loading) return <div className="flex h-screen items-center justify-center"><Spinner size="lg" /></div>;
  if (error || !meeting) return <div className="p-8 text-center text-red-600">{error ?? 'Meeting not found'}</div>;

  const totalInvitees = (meeting.invitations?.length ?? 0) + 1; // +1 for creator

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link to="/" className="text-gray-400 hover:text-gray-600">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-xl font-bold text-brand-600">Timefull</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* Meeting header */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold text-gray-900">{meeting.title}</h2>
                <MeetingStatusBadge status={meeting.status} />
              </div>
              {meeting.description && (
                <p className="text-gray-500 text-sm">{meeting.description}</p>
              )}
              <p className="text-xs text-gray-400 mt-2">
                Created by {meeting.creator.name}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {isCreator && meeting.status === 'POLLING' && (
                <button
                  onClick={() => setShowInvite(true)}
                  className="rounded-lg border border-brand-500 px-3 py-1.5 text-sm font-medium text-brand-700 hover:bg-brand-50"
                >
                  ✉️ Invite people
                </button>
              )}
              {isCreator && meeting.status === 'SCHEDULED' && (
                <button
                  onClick={handleComplete}
                  className="rounded-lg bg-gray-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-900"
                >
                  ✓ Mark Completed
                </button>
              )}
            </div>
          </div>

          {/* Scheduled time display */}
          {meeting.scheduledAt && (
            <div className="mt-4 rounded-xl bg-brand-50 border border-brand-100 px-4 py-3">
              <p className="text-sm font-medium text-brand-800">
                📅 Scheduled: {new Date(meeting.scheduledAt).toLocaleString('en-US', {
                  weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                  hour: '2-digit', minute: '2-digit',
                })}
                {meeting.durationMin && ` · ${meeting.durationMin} min`}
              </p>
            </div>
          )}

          {/* Schedule form (creator only, POLLING status) */}
          {isCreator && meeting.status === 'POLLING' && (
            <form onSubmit={handleSchedule} className="mt-4 flex flex-wrap items-end gap-3 border-t border-gray-100 pt-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Finalize time</label>
                <input
                  type="datetime-local"
                  value={scheduleForm.scheduledAt}
                  onChange={(e) => setScheduleForm((f) => ({ ...f, scheduledAt: e.target.value }))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Duration (min)</label>
                <input
                  type="number"
                  min={15}
                  step={15}
                  value={scheduleForm.durationMin}
                  onChange={(e) => setScheduleForm((f) => ({ ...f, durationMin: Number(e.target.value) }))}
                  className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
                />
              </div>
              <button
                type="submit"
                disabled={scheduling || !scheduleForm.scheduledAt}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {scheduling ? 'Scheduling...' : 'Schedule & notify'}
              </button>
            </form>
          )}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-gray-200">
          {(['availability', 'invites', 'attendance'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium capitalize border-b-2 transition-colors ${
                tab === t
                  ? 'border-brand-600 text-brand-700'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === 'availability' && (
          <AvailabilityGrid
            meetingId={meeting.id}
            dateRanges={meeting.dateRanges}
            availabilities={availabilities}
            overlapMap={overlapMap}
            currentUserId={currentUser.id}
            totalInvitees={totalInvitees}
            onSaved={loadAvailability}
          />
        )}

        {tab === 'invites' && (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">RSVP</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Responded</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(meeting.invitations ?? []).map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 text-gray-700">{inv.email}</td>
                    <td className="px-4 py-3 text-gray-500">{inv.user?.name ?? '—'}</td>
                    <td className="px-4 py-3 text-center"><RSVPBadge status={inv.rsvpStatus} /></td>
                    <td className="px-4 py-3 text-gray-400 text-xs">
                      {inv.rsvpAt ? new Date(inv.rsvpAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(meeting.invitations ?? []).length === 0 && (
              <p className="text-center text-gray-400 py-8">No invitations sent yet.</p>
            )}
          </div>
        )}

        {tab === 'attendance' && (
          <AttendanceTable meetingId={meeting.id} isCreator={isCreator} />
        )}
      </main>

      {showInvite && (
        <InviteModal
          meetingId={meeting.id}
          onClose={() => { setShowInvite(false); refresh(); }}
        />
      )}
    </div>
  );
}
