import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMeetings } from '../hooks/useMeetings';
import { MeetingCard } from '../components/meetings/MeetingCard';
import { CreateMeetingModal } from '../components/meetings/CreateMeetingModal';
import { Spinner } from '../components/ui/Spinner';
import type { User } from '../types';

interface Props {
  user: User;
  onLogout: () => void;
}

export function Home({ user, onLogout }: Props) {
  const { meetings, loading, refresh } = useMeetings();
  const [showCreate, setShowCreate] = useState(false);
  const navigate = useNavigate();

  const myMeetings = meetings.filter((m) => m.creatorId === user.id);
  const invitedMeetings = meetings.filter((m) => m.creatorId !== user.id);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-brand-600">Timefull</h1>
          <div className="flex items-center gap-3">
            {user.avatarUrl && (
              <img src={user.avatarUrl} alt="" className="h-8 w-8 rounded-full" />
            )}
            <span className="text-sm text-gray-700 hidden sm:block">{user.name}</span>
            <button
              onClick={onLogout}
              className="text-xs text-gray-500 hover:text-gray-700 border border-gray-300 rounded-lg px-3 py-1.5"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-8">
        {/* My meetings */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">My Meetings</h2>
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              New Meeting
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : myMeetings.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-gray-300 py-12 text-center">
              <p className="text-gray-400">No meetings yet.</p>
              <button
                onClick={() => setShowCreate(true)}
                className="mt-3 text-sm text-brand-600 hover:text-brand-700 font-medium"
              >
                Create your first meeting →
              </button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {myMeetings.map((m) => <MeetingCard key={m.id} meeting={m} />)}
            </div>
          )}
        </section>

        {/* Invited meetings */}
        {invitedMeetings.length > 0 && (
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Invited</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {invitedMeetings.map((m) => <MeetingCard key={m.id} meeting={m} />)}
            </div>
          </section>
        )}
      </main>

      {showCreate && (
        <CreateMeetingModal
          onCreated={(m) => {
            setShowCreate(false);
            refresh();
            navigate(`/meetings/${m.id}`);
          }}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}
