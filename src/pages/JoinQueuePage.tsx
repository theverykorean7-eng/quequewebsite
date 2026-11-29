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
        className: 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/30',
        dotClass: 'bg-emerald-400 animate-ping',
        solidDotClass: 'bg-emerald-400',
      };
    case 'completed':
      return {
        label: 'Completed',
        className: 'bg-slate-800 text-slate-300 ring-slate-600/40',
        dotClass: 'bg-slate-400',
        solidDotClass: 'bg-slate-400',
      };
    case 'skipped':
      return {
        label: 'Skipped',
        className: 'bg-rose-500/15 text-rose-300 ring-rose-400/30',
        dotClass: 'bg-rose-400',
        solidDotClass: 'bg-rose-400',
      };
    case 'waiting':
    default:
      return {
        label: 'Waiting in Queue',
        className: 'bg-amber-400/15 text-amber-300 ring-amber-400/30',
        dotClass: 'bg-amber-400 animate-ping',
        solidDotClass: 'bg-amber-400',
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
    <div className="min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(30,58,138,0.25),_transparent_60%)] px-4 py-8 sm:py-12 flex flex-col items-center justify-center">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0b1329] px-3.5 py-1.5 text-xs font-medium text-amber-300 shadow-xs ring-1 ring-amber-400/25 mb-3">
            <Radio className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
            <span>Live Queue Sync Active</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {activeTicket ? 'Your Digital Ticket' : 'Join the Queue'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-300">
            {activeTicket
              ? 'Keep this page open — your position updates automatically in real time.'
              : 'Enter your details below to reserve your spot in line.'}
          </p>
        </div>

        {/* Main View: Digital Ticket Card OR Join Form */}
        {activeTicket && statusBadge ? (
          <div className="relative overflow-hidden rounded-3xl bg-[#0b1329]/95 shadow-2xl shadow-black/50 ring-1 ring-amber-400/25">
            {/* Top Accent Banner */}
            <div className="bg-gradient-to-r from-[#0e1b3d] via-[#13234d] to-[#1a2c5b] border-b border-amber-400/20 px-6 py-5 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider">
                  <Ticket className="h-4 w-4" />
                  <span>Queue Ticket</span>
                </div>
                <span className="text-xs text-slate-300">
                  Joined {formattedCreatedAt}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-amber-200/80 font-medium">Ticket Number</p>
                  <p
                    data-testid="ticket-number"
                    className="text-4xl sm:text-5xl font-extrabold tracking-tight text-amber-300 mt-0.5"
                  >
                    {activeTicket.ticketNumber}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-white truncate max-w-[150px]">
                    {activeTicket.customerName}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5 inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5 text-amber-400" />
                    {activeTicket.partySize}
                  </p>
                </div>
              </div>
            </div>

            {/* Ticket Perforation Divider */}
            <div className="relative flex items-center justify-between bg-[#0b1329] px-3">
              <div className="-ml-6 h-6 w-6 rounded-full bg-[#050914] ring-1 ring-amber-400/20" />
              <div className="w-full border-t-2 border-dashed border-amber-400/20 my-3" />
              <div className="-mr-6 h-6 w-6 rounded-full bg-[#050914] ring-1 ring-amber-400/20" />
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
                <div className="rounded-2xl bg-[#070d1f] p-4 ring-1 ring-amber-400/15 text-center">
                  <div className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-amber-400/15 text-amber-300 mb-2">
                    <Users className="h-4 w-4" />
                  </div>
                  <p
                    data-testid="people-ahead"
                    className="text-2xl sm:text-3xl font-bold text-white"
                  >
                    {peopleAhead}
                  </p>
                  <p className="text-xs font-medium text-slate-300 mt-0.5">
                    Ahead of You
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {peopleAhead === 1 ? '1 group ahead' : `${peopleAhead} groups ahead`}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#070d1f] p-4 ring-1 ring-amber-400/15 text-center">
                  <div className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-amber-400/15 text-amber-300 mb-2">
                    <Clock className="h-4 w-4" />
                  </div>
                  <p
                    data-testid="estimated-wait"
                    className="text-2xl sm:text-3xl font-bold text-white"
                  >
                    {estimatedWaitMinutes}{' '}
                    <span className="text-base font-semibold text-slate-300">
                      {estimatedWaitMinutes === 1 ? 'min' : 'mins'}
                    </span>
                  </p>
                  <p className="text-xs font-medium text-slate-300 mt-0.5">
                    Est. Wait Time
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ~{MINUTES_PER_GROUP} mins / group
                  </p>
                </div>
              </div>

              {/* Contextual Guidance Banner */}
              {activeTicket.status === 'serving' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-emerald-500/15 p-3.5 text-emerald-200 ring-1 ring-emerald-400/30">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-white">It&apos;s your turn!</p>
                    <p className="text-emerald-200">
                      {activeTicket.counterNumber
                        ? `Please proceed directly to Counter ${activeTicket.counterNumber}.`
                        : 'Please head to the service counter now.'}
                    </p>
                  </div>
                </div>
              ) : activeTicket.status === 'completed' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-emerald-500/10 p-3.5 text-slate-200 ring-1 ring-emerald-400/25">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-white">Service Complete</p>
                    <p className="text-slate-300">
                      Thank you for visiting! You can start a new ticket whenever you need.
                    </p>
                  </div>
                </div>
              ) : activeTicket.status === 'skipped' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-rose-500/15 p-3.5 text-rose-200 ring-1 ring-rose-400/30">
                  <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-white">Ticket Skipped (No-Show)</p>
                    <p className="text-rose-200">
                      Please speak with a staff member or join the queue again.
                    </p>
                  </div>
                </div>
              ) : peopleAhead === 0 && activeTicket.status === 'waiting' ? (
                <div className="flex items-start gap-3 rounded-2xl bg-amber-400/15 p-3.5 text-amber-100 ring-1 ring-amber-400/30">
                  <Sparkles className="h-5 w-5 text-amber-300 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-semibold text-amber-300">You&apos;re next in line!</p>
                    <p className="text-amber-100/90">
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
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-4 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-400 active:scale-[0.99] transition cursor-pointer"
                >
                  <Ticket className="h-4 w-4" />
                  Get a New Ticket
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleLeaveQueue()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#070d1f] px-4 py-3.5 text-sm font-semibold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/15 hover:ring-rose-400/50 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <LogOut className="h-4 w-4" />
                  {isSubmitting ? 'Leaving Queue...' : 'Leave Queue'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-3xl bg-[#0b1329]/95 p-6 sm:p-7 shadow-2xl shadow-black/50 ring-1 ring-amber-400/25">
            {/* Current Queue Quick Summary */}
            <div className="mb-6 flex items-center justify-between rounded-2xl bg-[#070d1f] px-4 py-3 ring-1 ring-amber-400/15">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-400">Currently Waiting</p>
                  <p className="text-sm font-semibold text-white">
                    {waitingTickets.length}{' '}
                    {waitingTickets.length === 1 ? 'party in line' : 'parties in line'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-slate-400">Est. Wait</p>
                <p className="text-sm font-semibold text-amber-300">
                  ~{waitingTickets.length * MINUTES_PER_GROUP} mins
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              {/* Customer Name Field */}
              <div>
                <label
                  htmlFor="customerName"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Your Name
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-amber-300/70">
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
                    className="block w-full rounded-2xl bg-[#070d1f] py-3.5 pl-10 pr-4 text-sm text-white ring-1 ring-slate-700 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                  />
                </div>
                {(error || queueError) && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-400">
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
                    className="block text-sm font-semibold text-slate-200"
                  >
                    Number of People
                  </label>
                  <span className="text-xs font-medium text-amber-300/80">
                    1–2: A • 3–4: B • 5+: C
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Decrease party size"
                    onClick={() => adjustPartyCount(-1)}
                    disabled={parsedPartyCount <= 1}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#070d1f] text-amber-300 ring-1 ring-amber-400/25 hover:bg-amber-400/10 active:scale-95 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Minus className="h-4 w-4" />
                  </button>

                  <div className="relative flex-1">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-amber-300/70">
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
                      className="block w-full rounded-2xl bg-[#070d1f] py-3 pl-10 pr-16 text-center text-base font-bold text-white ring-1 ring-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-xs font-medium text-slate-400">
                      {parsedPartyCount === 1 ? 'person' : 'people'}
                    </span>
                  </div>

                  <button
                    type="button"
                    aria-label="Increase party size"
                    onClick={() => adjustPartyCount(1)}
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#070d1f] text-amber-300 ring-1 ring-amber-400/25 hover:bg-amber-400/10 active:scale-95 transition cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {/* Live Category & Table Allocation Preview */}
                <div className="mt-3 flex items-center justify-between rounded-2xl bg-amber-400/10 px-4 py-2.5 text-xs ring-1 ring-amber-400/25">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-amber-300 to-yellow-500 text-xs font-extrabold text-slate-950">
                      {ticketPrefix}
                    </span>
                    <span className="font-semibold text-slate-200">
                      Ticket Prefix{' '}
                      <span className="text-amber-300">{ticketPrefix}-xxx</span>
                    </span>
                  </div>
                  <span className="font-bold text-amber-300">
                    {tablesRequired} {tablesRequired === 1 ? 'table' : 'tables'}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-4 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-400 focus:outline-none focus:ring-2 focus:ring-amber-400 focus:ring-offset-2 focus:ring-offset-[#0b1329] active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Ticket className="h-4 w-4" />
                <span>{isSubmitting ? 'Issuing Ticket...' : 'Get Queue Ticket'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}

        {/* Footer Note */}
        <p className="mt-6 text-center text-xs text-slate-500">
          Powered by QueueFlow • Real-time sync via Supabase Realtime
        </p>
      </div>
    </div>
  );
};
