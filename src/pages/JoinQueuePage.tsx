import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  LogOut,
  Minus,
  Plus,
  Radio,
  Sparkles,
  Ticket,
  User,
  Users,
} from 'lucide-react';
import { useQueue } from '../hooks/useQueue';
import {
  getTablesRequiredForPartyCount,
  getTicketPrefixForPartyCount,
  MINUTES_PER_GROUP,
  TicketStatus,
} from '../lib/queueStore';

function getStatusBadge(status: TicketStatus, counterNumber: number | string | null) {
  switch (status) {
    case 'serving':
      return {
        label: counterNumber ? `Now Serving • Counter ${counterNumber}` : 'Now Serving',
        className: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
        dotClass: 'bg-emerald-500 animate-ping',
        solidDotClass: 'bg-emerald-500',
      };
    case 'completed':
      return {
        label: 'Completed',
        className: 'bg-slate-100 text-slate-700 ring-slate-500/20',
        dotClass: 'bg-slate-400',
        solidDotClass: 'bg-slate-500',
      };
    case 'skipped':
      return {
        label: 'Skipped',
        className: 'bg-amber-50 text-amber-800 ring-amber-600/20',
        dotClass: 'bg-amber-400',
        solidDotClass: 'bg-amber-500',
      };
    case 'waiting':
    default:
      return {
        label: 'Waiting in Queue',
        className: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
        dotClass: 'bg-indigo-400 animate-ping',
        solidDotClass: 'bg-indigo-600',
      };
  }
}

export const JoinQueuePage: React.FC = () => {
  const {
    waitingTickets,
    activeTicket,
    peopleAhead,
    estimatedWaitMinutes,
    queueError,
    joinQueue,
    cancelTicket,
    dismissActiveTicket,
  } = useQueue();

  const [customerName, setCustomerName] = useState('');
  const [partyCountInput, setPartyCountInput] = useState<string>('2');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parsedPartyCount = Math.max(1, parseInt(partyCountInput, 10) || 1);
  const ticketPrefix = getTicketPrefixForPartyCount(parsedPartyCount);
  const tablesRequired = getTablesRequiredForPartyCount(parsedPartyCount);

  const adjustPartyCount = (delta: number) => {
    const next = Math.max(1, Math.min(99, parsedPartyCount + delta));
    setPartyCountInput(String(next));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customerName.trim();
    if (!trimmed) {
      setError('Please enter your name to get a ticket.');
      return;
    }
    const rawCount = parseInt(partyCountInput, 10);
    if (Number.isNaN(rawCount) || rawCount < 1) {
      setError('Please enter at least 1 person.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await joinQueue({
        customerName: trimmed,
        partyCount: rawCount,
      });
      setCustomerName('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create ticket. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLeaveQueue = async () => {
    if (!activeTicket || isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await cancelTicket(activeTicket.id);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not leave queue. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formattedCreatedAt = activeTicket
    ? new Date(activeTicket.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  const statusBadge = activeTicket
    ? getStatusBadge(activeTicket.status, activeTicket.counterNumber)
    : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-slate-50 to-white px-4 py-8 sm:py-12 flex flex-col items-center justify-center">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-medium text-indigo-700 shadow-xs ring-1 ring-slate-200/80 mb-3">
            <Radio className="h-3.5 w-3.5 text-indigo-600 animate-pulse" />
            <span>Live Queue Sync Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {activeTicket ? 'Your Digital Ticket' : 'Join the Queue'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {activeTicket
              ? 'Keep this page open — your position updates automatically in real time.'
              : 'Enter your details below to reserve your spot in line.'}
          </p>
        </div>

        {/* Main View: Digital Ticket Card OR Join Form */}
        {activeTicket && statusBadge ? (
          <div className="relative overflow-hidden rounded-3xl bg-white shadow-xl shadow-indigo-950/5 ring-1 ring-slate-200/80">
            {/* Top Accent Banner */}
            <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-indigo-100 text-xs font-medium uppercase tracking-wider">
                  <Ticket className="h-4 w-4" />
                  <span>Queue Ticket</span>
                </div>
                <span className="text-xs text-indigo-100">
                  Joined {formattedCreatedAt}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-indigo-200 font-medium">Ticket Number</p>
                  <p
                    data-testid="ticket-number"
                    className="text-4xl sm:text-5xl font-extrabold tracking-tight mt-0.5"
                  >
                    {activeTicket.ticketNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold truncate max-w-[150px]">
                    {activeTicket.customerName}
                  </p>
                  <p className="text-xs text-indigo-100 mt-0.5 inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {activeTicket.partySize}
                  </p>
                </div>
              </div>
            </div>

            {/* Ticket Perforation Divider */}
            <div className="relative flex items-center justify-between bg-white px-3">
              <div className="-ml-6 h-6 w-6 rounded-full bg-slate-50 ring-1 ring-slate-200/80" />
              <div className="w-full border-t-2 border-dashed border-slate-200 my-3" />
              <div className="-mr-6 h-6 w-6 rounded-full bg-slate-50 ring-1 ring-slate-200/80" />
            </div>

            {/* Live Status & Metrics */}
            <div className="px-6 pb-6 pt-2 space-y-5">
              {/* Status Pill */}
              <div className="flex items-center justify-center">
                <span
                  className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 ring-inset ${statusBadge.className}`}
                >
                  <span className="relative flex h-2 w-2">
                    <span
                      className={`absolute inline-flex h-full w-full rounded-full opacity-75 ${statusBadge.dotClass}`}
                    />
                    <span
                      className={`relative inline-flex h-2 w-2 rounded-full ${statusBadge.solidDotClass}`}
                    />
                  </span>
                  {statusBadge.label}
                </span>
              </div>

              {/* People Ahead & Estimated Wait Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 text-center">
                  <div className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-indigo-100 text-indigo-600 mb-2">
                    <Users className="h-4 w-4" />
                  </div>
                  <p
                    data-testid="people-ahead"
                    className="text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    {peopleAhead}
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                    Ahead of You
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {peopleAhead === 1 ? '1 group ahead' : `${peopleAhead} groups ahead`}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 text-center">
                  <div className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-violet-100 text-violet-600 mb-2">
                    <Clock className="h-4 w-4" />
                  </div>
                  <p
                    data-testid="estimated-wait"
                    className="text-2xl sm:text-3xl font-bold text-slate-900"
                  >
                    {estimatedWaitMinutes}{' '}
                    <span className="text-base font-semibold text-slate-600">
                      {estimatedWaitMinutes === 1 ? 'min' : 'mins'}
                    </span>
                  </p>
                  <p className="text-xs font-medium text-slate-600 mt-0.5">
                    Est. Wait Time
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ~{MINUTES_PER_GROUP} mins / group
                  </p>
                </div>
              </div>

              {/* Contextual Guidance Banner */}
              {activeTicket.status === 'serving' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-emerald-50/90 p-3.5 text-emerald-900 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold">It&apos;s your turn!</p>
                    <p className="text-emerald-700">
                      {activeTicket.counterNumber
                        ? `Please proceed directly to Counter ${activeTicket.counterNumber}.`
                        : 'Please head to the service counter now.'}
                    </p>
                  </div>
                </div>
              ) : activeTicket.status === 'completed' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-emerald-50/70 p-3.5 text-slate-900 ring-1 ring-emerald-200">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold">Service Complete</p>
                    <p className="text-slate-600">
                      Thank you for visiting! You can start a new ticket whenever you need.
                    </p>
                  </div>
                </div>
              ) : activeTicket.status === 'skipped' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-amber-50/90 p-3.5 text-amber-900 ring-1 ring-amber-200">
                  <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold">Ticket Skipped (No-Show)</p>
                    <p className="text-amber-700">
                      Please speak with a staff member or join the queue again.
                    </p>
                  </div>
                </div>
              ) : peopleAhead === 0 && activeTicket.status === 'waiting' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-indigo-50/80 p-3.5 text-indigo-900 ring-1 ring-indigo-200/80">
                  <Sparkles className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold">You&apos;re next in line!</p>
                    <p className="text-indigo-700">
                      There is no one ahead of you. Please stay nearby so you don&apos;t miss your call.
                    </p>
                  </div>
                </div>
              ) : null}

              {/* Leave Queue / Get a New Ticket Action */}
              {activeTicket.status === 'completed' ||
              activeTicket.status === 'skipped' ? (
                <button
                  type="button"
                  onClick={dismissActiveTicket}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 active:scale-[0.99] transition cursor-pointer"
                >
                  <Ticket className="h-4 w-4" />
                  Get a New Ticket
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleLeaveQueue()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3.5 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 hover:ring-rose-300 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <LogOut className="h-4 w-4" />
                  {isSubmitting ? 'Leaving Queue...' : 'Leave Queue'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-white p-6 sm:p-7 shadow-xl shadow-indigo-950/5 ring-1 ring-slate-200/80">
            {/* Current Queue Quick Summary */}
            <div className="mb-6 flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500">Currently Waiting</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {waitingTickets.length}{' '}
                    {waitingTickets.length === 1 ? 'party in line' : 'parties in line'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-slate-500">Est. Wait</p>
                <p className="text-sm font-semibold text-indigo-600">
                  ~{waitingTickets.length * MINUTES_PER_GROUP} mins
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Customer Name Field */}
              <div>
                <label
                  htmlFor="customerName"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Your Name
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                  <input
                    id="customerName"
                    name="customerName"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Alex Morgan"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      if (error) setError(null);
                    }}
                    className="block w-full rounded-2xl bg-white py-3.5 pl-10 pr-4 text-sm text-slate-900 ring-1 ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 transition"
                  />
                </div>
                {(error || queueError) && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {error ?? queueError}
                  </p>
                )}
              </div>

              {/* Party Size Input (Exact Number of People) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="partyCount"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Number of People
                  </label>
                  <span className="text-xs font-medium text-slate-500">
                    1–2: A • 3–4: B • 5+: C
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Decrease party size"
                    onClick={() => adjustPartyCount(-1)}
                    disabled={parsedPartyCount <= 1}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200/80 active:scale-95 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <div className="relative flex-1">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <Users className="h-4 w-4" />
                    </div>
                    <input
                      id="partyCount"
                      name="partyCount"
                      type="number"
                      min={1}
                      max={99}
                      inputMode="numeric"
                      value={partyCountInput}
                      onChange={(e) => {
                        setPartyCountInput(e.target.value);
                        if (error) setError(null);
                      }}
                      className="block w-full rounded-2xl bg-white py-3 pl-10 pr-16 text-center text-base font-bold text-slate-900 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 transition"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-xs font-medium text-slate-500">
                      {parsedPartyCount === 1 ? 'person' : 'people'}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label="Increase party size"
                    onClick={() => adjustPartyCount(1)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200/80 active:scale-95 transition cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Live Category & Table Allocation Preview */}
                <div className="mt-3 flex items-center justify-between rounded-2xl bg-indigo-50/70 px-4 py-2.5 text-xs ring-1 ring-indigo-200/70">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-xs font-extrabold text-white">
                      {ticketPrefix}
                    </span>
                    <span className="font-semibold text-slate-800">
                      Ticket Prefix{' '}
                      <span className="text-indigo-700">{ticketPrefix}-xxx</span>
                    </span>
                  </div>
                  <span className="font-bold text-indigo-700">
                    {tablesRequired} {tablesRequired === 1 ? 'table' : 'tables'}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:ring-offset-2 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Ticket className="h-4 w-4" />
                <span>{isSubmitting ? 'Issuing Ticket...' : 'Get Queue Ticket'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Footer Note */}
        <p className="mt-6 text-center text-xs text-slate-400">
          Powered by QueueFlow • Real-time sync via Supabase Realtime
        </p>
      </div>
    </div>
  );
};
