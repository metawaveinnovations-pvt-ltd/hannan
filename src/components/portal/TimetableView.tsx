import { useMemo, useState } from 'react';
import {
  Calendar,
  Clock,
  ExternalLink,
  Filter,
  LayoutGrid,
  List,
  Video,
} from 'lucide-react';
import type { PktClock, PortalRole, ScheduleItem } from '../../types/portal';

interface TimetableViewProps {
  schedules: ScheduleItem[];
  pkt?: PktClock;
  role: PortalRole;
  joinWindowMinutes?: number;
  emptyMessage?: string;
}

const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

function getStatusBadge(status: ScheduleItem['status']) {
  if (status === 'Completed') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  if (status === 'Cancelled') {
    return 'bg-red-50 text-red-700 border-red-200';
  }
  return 'bg-[#F5F5F3] text-[#414340] border-[#414340]/30';
}

export function TimetableView({
  schedules,
  pkt,
  role,
  joinWindowMinutes = 15,
  emptyMessage = 'No classes have been scheduled yet.',
}: TimetableViewProps) {
  const [viewMode, setViewMode] = useState<'weekly' | 'daily' | 'list'>('weekly');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(pkt?.date || '');

  const coursesList = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of schedules) {
      map.set(item.course_id, item.course_title);
    }
    return Array.from(map.entries());
  }, [schedules]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter((s) => {
      if (courseFilter !== 'all' && String(s.course_id) !== courseFilter) {
        return false;
      }
      if (statusFilter !== 'all' && s.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [schedules, courseFilter, statusFilter]);

  const nextUpcoming = useMemo(
    () => schedules.find((s) => s.isNextUpcoming) ?? null,
    [schedules]
  );

  const dailyTargetDate =
    selectedDate || pkt?.date || filteredSchedules[0]?.class_date || '';

  const dailySchedules = useMemo(
    () =>
      filteredSchedules.filter((s) =>
        dailyTargetDate ? s.class_date === dailyTargetDate : true
      ),
    [filteredSchedules, dailyTargetDate]
  );

  const renderJoinButton = (item: ScheduleItem) => {
    if (!item.zoom_link || item.status === 'Cancelled') return null;

    if (role === 'student') {
      if (item.canJoin) {
        return (
          <a
            href={item.zoom_link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#414340] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#414340] transition-colors"
          >
            <Video className="h-3.5 w-3.5" />
            <span>Join Class</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        );
      }
      return (
        <span
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8B8B5]/60 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-[#414340]"
          title={`Join button opens ${joinWindowMinutes} minutes before start time (PKT)`}
        >
          <Video className="h-3 w-3" />
          <span>Opens {joinWindowMinutes}m before class</span>
        </span>
      );
    }

    return (
      <a
        href={item.zoom_link}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#414340] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#414340] transition-colors"
      >
        <Video className="h-3.5 w-3.5" />
        <span>Meeting Link</span>
        <ExternalLink className="h-3 w-3" />
      </a>
    );
  };

  return (
    <div className="space-y-5">
      {/* Next Upcoming Class Highlight */}
      {nextUpcoming && (
        <div className="rounded-xl bg-[#080808] text-white p-5 border border-[#414340]/40 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-md bg-[#414340]/40 border border-[#B8B8B5]/40 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B8B8B5]">
                <Clock className="h-3.5 w-3.5" />
                <span>Next Upcoming Class (PKT)</span>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                {nextUpcoming.course_title} — {nextUpcoming.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#B8B8B5]">
                {nextUpcoming.day_of_week}, {nextUpcoming.class_date} ·{' '}
                <span className="font-semibold text-white tabular-nums">
                  {formatTime12h(nextUpcoming.start_time)} –{' '}
                  {formatTime12h(nextUpcoming.end_time)} PKT
                </span>
                {nextUpcoming.teacher_name
                  ? ` · Instructor: ${nextUpcoming.teacher_name}`
                  : ''}
                {nextUpcoming.student_group
                  ? ` · ${nextUpcoming.student_group}`
                  : ''}
              </p>
            </div>
            <div className="shrink-0">{renderJoinButton(nextUpcoming)}</div>
          </div>
        </div>
      )}

      {/* Controls Bar */}
      <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('weekly')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              viewMode === 'weekly'
                ? 'bg-[#080808] text-white'
                : 'bg-[#F5F5F3] text-[#080808] hover:bg-[#B8B8B5]/35'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Weekly Grid</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('daily')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              viewMode === 'daily'
                ? 'bg-[#080808] text-white'
                : 'bg-[#F5F5F3] text-[#080808] hover:bg-[#B8B8B5]/35'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Daily View</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              viewMode === 'list'
                ? 'bg-[#080808] text-white'
                : 'bg-[#F5F5F3] text-[#080808] hover:bg-[#B8B8B5]/35'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>List View</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-[#414340]">
            <Filter className="h-3.5 w-3.5" />
          </div>
          {viewMode === 'daily' && (
            <input
              type="date"
              value={dailyTargetDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-2.5 py-1.5 text-xs font-medium text-[#080808]"
            />
          )}
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-2.5 py-1.5 text-xs font-medium text-[#080808]"
          >
            <option value="all">All Courses</option>
            {coursesList.map(([id, title]) => (
              <option key={id} value={String(id)}>
                {title}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-2.5 py-1.5 text-xs font-medium text-[#080808]"
          >
            <option value="all">All Statuses</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Empty State */}
      {filteredSchedules.length === 0 ? (
        <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-10 text-center">
          <Calendar className="h-9 w-9 text-[#414340] mx-auto mb-2 opacity-80" />
          <p className="font-display text-base font-semibold text-[#080808]">
            {emptyMessage}
          </p>
          <p className="text-xs text-[#414340] mt-1">
            All class timings follow Pakistan Standard Time (PKT, UTC+5).
          </p>
        </div>
      ) : viewMode === 'weekly' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7 gap-3">
          {WEEK_DAYS.map((day) => {
            const items = filteredSchedules.filter((s) => s.day_of_week === day);
            return (
              <div
                key={day}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 flex flex-col overflow-hidden"
              >
                <div className="bg-[#080808] px-3.5 py-2.5 flex items-center justify-between text-white">
                  <span className="font-display text-xs font-bold uppercase tracking-wider">
                    {day}
                  </span>
                  <span className="text-[11px] font-semibold text-[#B8B8B5] tabular-nums">
                    {items.length}
                  </span>
                </div>
                <div className="p-2.5 space-y-2.5 flex-1 bg-[#F5F5F3]/60">
                  {items.length === 0 ? (
                    <p className="text-[11px] text-[#414340] text-center py-6">
                      No sessions
                    </p>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-lg bg-white border p-3 shadow-2xs space-y-2 ${
                          item.isNextUpcoming
                            ? 'border-[#414340] ring-1 ring-[#414340]/30'
                            : 'border-[#B8B8B5]/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#414340] tabular-nums">
                            {formatTime12h(item.start_time)} –{' '}
                            {formatTime12h(item.end_time)}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getStatusBadge(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#080808] leading-snug">
                            {item.course_title}
                          </p>
                          <p className="text-[11px] font-medium text-[#414340] mt-0.5">
                            {item.title}
                          </p>
                        </div>
                        <div className="text-[11px] text-[#414340] space-y-0.5">
                          <p className="tabular-nums">Date: {item.class_date}</p>
                          {item.teacher_name && <p>Faculty: {item.teacher_name}</p>}
                          <p>Group: {item.student_group}</p>
                        </div>
                        {renderJoinButton(item)}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'daily' ? (
        <div className="space-y-3">
          {dailySchedules.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-8 text-center text-sm text-[#414340]">
              No classes scheduled for {dailyTargetDate}.
            </div>
          ) : (
            dailySchedules.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#414340] tabular-nums">
                      {formatTime12h(item.start_time)} – {formatTime12h(item.end_time)}{' '}
                      PKT
                    </span>
                    <span
                      className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                    {item.isNextUpcoming && (
                      <span className="rounded bg-[#414340]/15 px-2 py-0.5 text-[11px] font-bold text-[#080808]">
                        Next Up
                      </span>
                    )}
                  </div>
                  <h4 className="font-display text-base font-bold text-[#080808]">
                    {item.course_title} — {item.title}
                  </h4>
                  <p className="text-xs text-[#414340]">
                    {item.day_of_week}, {item.class_date}
                    {item.teacher_name ? ` · ${item.teacher_name}` : ''} · Group:{' '}
                    {item.student_group}
                  </p>
                  {item.description && (
                    <p className="text-xs text-[#414340] pt-1">{item.description}</p>
                  )}
                </div>
                <div className="shrink-0">{renderJoinButton(item)}</div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#080808] text-white">
                <th className="px-4 py-3 font-semibold">Date & Day</th>
                <th className="px-4 py-3 font-semibold">Timing (PKT)</th>
                <th className="px-4 py-3 font-semibold">Course & Topic</th>
                <th className="px-4 py-3 font-semibold">Faculty / Group</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Session Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSchedules.map((item) => (
                <tr key={item.id} className="hover:bg-[#F5F5F3]/70">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-semibold text-[#080808] tabular-nums">
                      {item.class_date}
                    </p>
                    <p className="text-xs text-[#414340]">{item.day_of_week}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-semibold text-[#414340] tabular-nums">
                    {formatTime12h(item.start_time)} – {formatTime12h(item.end_time)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#080808]">{item.course_title}</p>
                    <p className="text-xs text-[#414340]">{item.title}</p>
                  </td>
                  <td className="px-4 py-3">
                    {item.teacher_name && (
                      <p className="font-medium text-[#080808]">
                        {item.teacher_name}
                      </p>
                    )}
                    <p className="text-xs text-[#414340]">{item.student_group}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${getStatusBadge(
                        item.status
                      )}`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    {renderJoinButton(item) || (
                      <span className="text-xs text-[#414340]">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
