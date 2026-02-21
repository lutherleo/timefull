import { useState, useEffect } from 'react';
import type { Attendance, AttendanceStats } from '../../types';
import { getAttendance, markAttendance } from '../../api';
import { RSVPBadge } from '../ui/Badge';
import { Spinner } from '../ui/Spinner';

interface Props {
  meetingId: string;
  isCreator: boolean;
}

export function AttendanceTable({ meetingId, isCreator }: Props) {
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    getAttendance(meetingId)
      .then(({ attendances: a, stats: s }) => {
        setAttendances(a);
        setStats(s);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [meetingId]);

  const toggle = async (email: string, current?: boolean) => {
    const next = current !== true;
    await markAttendance(meetingId, email, next);
    load();
  };

  if (loading) return <div className="flex justify-center py-8"><Spinner /></div>;
  if (attendances.length === 0) return (
    <p className="text-center text-gray-500 py-8">
      No attendance records yet. Schedule the meeting first.
    </p>
  );

  return (
    <div className="space-y-4">
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total invited', value: stats.total, color: 'text-gray-900' },
            { label: 'Said YES', value: stats.rsvpYes, color: 'text-green-700' },
            { label: 'Attended', value: stats.attended, color: 'text-brand-700' },
            { label: 'No-shows', value: stats.noShows, color: 'text-red-600' },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border border-gray-200 bg-white p-3 text-center">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-500 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name / Email
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                RSVP
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Attended
              </th>
              {isCreator && (
                <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {attendances.map((a) => {
              const isNoShow = a.rsvp === 'YES' && a.attended === false;
              return (
                <tr key={a.id} className={isNoShow ? 'bg-red-50' : ''}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {a.user?.avatarUrl && (
                        <img src={a.user.avatarUrl} alt="" className="h-7 w-7 rounded-full" />
                      )}
                      <div>
                        <div className="font-medium text-gray-900">
                          {a.user?.name ?? '—'}
                        </div>
                        <div className="text-xs text-gray-500">{a.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <RSVPBadge status={a.rsvp} />
                  </td>
                  <td className="px-4 py-3 text-center">
                    {a.attended === null || a.attended === undefined ? (
                      <span className="text-gray-400 text-xs">Not marked</span>
                    ) : a.attended ? (
                      <span className="text-green-600 font-medium">✓ Yes</span>
                    ) : (
                      <span className="text-red-500 font-medium">✗ No</span>
                    )}
                  </td>
                  {isCreator && (
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => toggle(a.email, a.attended ?? undefined)}
                        className="rounded border border-gray-300 px-2 py-1 text-xs text-gray-600 hover:bg-gray-50"
                      >
                        {a.attended ? 'Mark absent' : 'Mark present'}
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
