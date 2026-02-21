import { useState } from 'react';
import { createMeeting } from '../../api';
import type { Meeting } from '../../types';

interface Props {
  onCreated: (meeting: Meeting) => void;
  onClose: () => void;
}

interface DateRangeInput {
  startDate: string;
  endDate: string;
  startHour: number;
  endHour: number;
}

export function CreateMeetingModal({ onCreated, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateRanges, setDateRanges] = useState<DateRangeInput[]>([
    { startDate: '', endDate: '', startHour: 9, endHour: 18 },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const addDateRange = () =>
    setDateRanges((prev) => [...prev, { startDate: '', endDate: '', startHour: 9, endHour: 18 }]);

  const removeDateRange = (i: number) =>
    setDateRanges((prev) => prev.filter((_, idx) => idx !== i));

  const updateDateRange = (i: number, field: keyof DateRangeInput, value: string | number) =>
    setDateRanges((prev) =>
      prev.map((dr, idx) => (idx === i ? { ...dr, [field]: value } : dr))
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    setError('');
    try {
      const meeting = await createMeeting({ title, description, dateRanges });
      onCreated(meeting);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">New Meeting</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Weekly standup"
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="What's this meeting about?"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Date Ranges</label>
              <button
                type="button"
                onClick={addDateRange}
                className="text-xs text-brand-600 hover:text-brand-700 font-medium"
              >
                + Add range
              </button>
            </div>
            <div className="space-y-3">
              {dateRanges.map((dr, i) => (
                <div key={i} className="rounded-lg border border-gray-200 p-3 space-y-2">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-xs text-gray-500">Start date</label>
                      <input
                        type="date"
                        value={dr.startDate}
                        onChange={(e) => updateDateRange(i, 'startDate', e.target.value)}
                        required
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-gray-500">End date</label>
                      <input
                        type="date"
                        value={dr.endDate}
                        onChange={(e) => updateDateRange(i, 'endDate', e.target.value)}
                        required
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div className="flex-1">
                      <label className="text-xs text-gray-500">From hour</label>
                      <input
                        type="number"
                        min={0}
                        max={23}
                        value={dr.startHour}
                        onChange={(e) => updateDateRange(i, 'startHour', Number(e.target.value))}
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="text-xs text-gray-500">To hour</label>
                      <input
                        type="number"
                        min={0}
                        max={24}
                        value={dr.endHour}
                        onChange={(e) => updateDateRange(i, 'endHour', Number(e.target.value))}
                        className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-brand-500"
                      />
                    </div>
                    {dateRanges.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDateRange(i)}
                        className="mt-4 text-red-400 hover:text-red-600"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Meeting'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
