import { useState, useRef, useCallback, useEffect } from 'react';
import type { DateRange, UserAvailability, BusyBlock } from '../../types';
import { saveAvailability, getCalendarBusy } from '../../api';

interface Props {
  meetingId: string;
  dateRanges: DateRange[];
  availabilities: UserAvailability[];
  overlapMap: Record<string, number>;
  currentUserId: string;
  totalInvitees: number;
  onSaved: () => void;
}

// Generate 30-min slots for a date between startHour and endHour
function generateSlots(date: Date, startHour: number, endHour: number): Date[] {
  const slots: Date[] = [];
  for (let h = startHour; h < endHour; h++) {
    for (const m of [0, 30]) {
      const d = new Date(date);
      d.setHours(h, m, 0, 0);
      slots.push(d);
    }
  }
  return slots;
}

// Generate all (date, slot) pairs from dateRanges
function buildGrid(dateRanges: DateRange[]): { date: Date; slots: Date[] }[] {
  const columns: { date: Date; slots: Date[] }[] = [];
  for (const dr of dateRanges) {
    const start = new Date(dr.startDate);
    const end = new Date(dr.endDate);
    const cur = new Date(start);
    while (cur <= end) {
      columns.push({ date: new Date(cur), slots: generateSlots(new Date(cur), dr.startHour, dr.endHour) });
      cur.setDate(cur.getDate() + 1);
    }
  }
  return columns;
}

function heatColor(count: number, total: number): string {
  if (count === 0 || total === 0) return 'bg-white';
  const ratio = count / total;
  if (ratio >= 1) return 'bg-green-500';
  if (ratio >= 0.75) return 'bg-green-400';
  if (ratio >= 0.5) return 'bg-green-300';
  if (ratio >= 0.25) return 'bg-green-200';
  return 'bg-green-100';
}

export function AvailabilityGrid({
  meetingId,
  dateRanges,
  availabilities,
  overlapMap,
  currentUserId,
  totalInvitees,
  onSaved,
}: Props) {
  const columns = buildGrid(dateRanges);

  // My current selections (set of ISO strings)
  const myAvailability = availabilities.find((a) => a.userId === currentUserId);
  const initialSelected = new Set<string>(
    myAvailability?.slots.map((s) => new Date(s.slotStart).toISOString()) ?? []
  );
  const [selected, setSelected] = useState<Set<string>>(initialSelected);
  const [dragging, setDragging] = useState(false);
  const [dragMode, setDragMode] = useState<'add' | 'remove'>('add');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showOverlay, setShowOverlay] = useState(false);

  const dragRef = useRef(dragging);
  dragRef.current = dragging;

  const toggleSlot = useCallback((iso: string, mode: 'add' | 'remove') => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (mode === 'add') next.add(iso);
      else next.delete(iso);
      return next;
    });
  }, []);

  const handleMouseDown = (iso: string) => {
    const mode = selected.has(iso) ? 'remove' : 'add';
    setDragMode(mode);
    setDragging(true);
    toggleSlot(iso, mode);
  };

  const handleMouseEnter = (iso: string) => {
    if (dragRef.current) toggleSlot(iso, dragMode);
  };

  useEffect(() => {
    const up = () => setDragging(false);
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const slots = Array.from(selected).map((iso) => ({
        slotStart: iso,
        slotEnd: new Date(new Date(iso).getTime() + 30 * 60 * 1000).toISOString(),
      }));
      await saveAvailability(meetingId, slots);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleCalendarSync = async () => {
    setSyncing(true);
    try {
      // Find date bounds across all columns
      const allDates = columns.flatMap((c) => c.slots);
      if (allDates.length === 0) return;
      const minDate = allDates[0];
      const maxDate = allDates[allDates.length - 1];
      const endSlot = new Date(maxDate.getTime() + 30 * 60 * 1000);

      const { busy } = await getCalendarBusy(minDate.toISOString(), endSlot.toISOString());

      // Remove slots that overlap with busy blocks
      const busyBlocks: BusyBlock[] = busy;
      setSelected((prev) => {
        const next = new Set(prev);
        for (const col of columns) {
          for (const slot of col.slots) {
            const slotEnd = new Date(slot.getTime() + 30 * 60 * 1000);
            const blocked = busyBlocks.some(
              (b) => new Date(b.end) > slot && new Date(b.start) < slotEnd
            );
            if (blocked) next.delete(slot.toISOString());
            else next.add(slot.toISOString());
          }
        }
        return next;
      });
    } catch (e) {
      alert('Could not sync calendar. Make sure you granted calendar access.');
    } finally {
      setSyncing(false);
    }
  };

  const allSlotTimes = [...new Set(columns.flatMap((c) => c.slots.map((s) => {
    const h = s.getHours().toString().padStart(2, '0');
    const m = s.getMinutes().toString().padStart(2, '0');
    return `${h}:${m}`;
  })))].sort();

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <button
          onClick={() => setShowOverlay((v) => !v)}
          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
            showOverlay
              ? 'border-brand-500 bg-brand-50 text-brand-700'
              : 'border-gray-300 text-gray-600 hover:bg-gray-50'
          }`}
        >
          {showOverlay ? '📊 Group view' : '✏️ Edit my availability'}
        </button>

        <button
          onClick={handleCalendarSync}
          disabled={syncing}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          {syncing ? 'Syncing...' : '📅 Import from Google Calendar'}
        </button>

        {!showOverlay && (
          <button
            onClick={handleSave}
            disabled={saving}
            className="ml-auto rounded-lg bg-brand-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save availability'}
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <div className="select-none" style={{ minWidth: `${columns.length * 64 + 56}px` }}>
          {/* Header row */}
          <div className="flex border-b border-gray-200">
            <div className="w-14 shrink-0" />
            {columns.map((col, ci) => (
              <div key={ci} className="w-16 shrink-0 px-1 py-2 text-center text-xs font-medium text-gray-600 border-l border-gray-100">
                <div>{col.date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                <div className="text-gray-400">
                  {col.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </div>
              </div>
            ))}
          </div>

          {/* Slot rows */}
          {allSlotTimes.map((timeLabel, ri) => (
            <div key={ri} className="flex">
              <div className="w-14 shrink-0 pr-2 text-right text-xs text-gray-400 py-0.5 leading-5 pt-1">
                {timeLabel}
              </div>
              {columns.map((col, ci) => {
                const slot = col.slots.find((s) => {
                  const h = s.getHours().toString().padStart(2, '0');
                  const m = s.getMinutes().toString().padStart(2, '0');
                  return `${h}:${m}` === timeLabel;
                });
                if (!slot) return <div key={ci} className="w-16 shrink-0 h-5 border-l border-gray-100 bg-gray-50" />;

                const iso = slot.toISOString();
                const count = overlapMap[iso] ?? 0;

                const cellClass = showOverlay
                  ? heatColor(count, totalInvitees)
                  : selected.has(iso)
                  ? 'bg-green-400'
                  : 'bg-white hover:bg-green-50';

                return (
                  <div
                    key={ci}
                    className={`w-16 shrink-0 h-5 border-l border-gray-100 cursor-pointer transition-colors ${cellClass}`}
                    onMouseDown={() => !showOverlay && handleMouseDown(iso)}
                    onMouseEnter={() => !showOverlay && handleMouseEnter(iso)}
                    title={showOverlay ? `${count}/${totalInvitees} available` : undefined}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {showOverlay && (
        <div className="flex items-center gap-3 text-xs text-gray-500">
          <span>Availability:</span>
          {['bg-green-100', 'bg-green-200', 'bg-green-300', 'bg-green-400', 'bg-green-500'].map((c, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className={`inline-block h-3 w-3 rounded-sm ${c}`} />
              {Math.round(((i + 1) / 5) * 100)}%
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
