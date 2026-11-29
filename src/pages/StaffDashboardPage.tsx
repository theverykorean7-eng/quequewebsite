import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Monitor,
  Radio,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useQueue } from '../hooks/useQueue';
import { STAFF_COUNTERS } from '../lib/queueStore';

const STAFF_COUNTER_SESSION_KEY = 'queueflow_staff_counter_v1';
const STAFF_AUTH_SESSION_KEY = 'queueflow_staff_unlocked_v1';
const STAFF_PASSCODE = (import.meta.env.VITE_STAFF_PASSWORD || '1234').trim();

function readInitialAuth(): boolean {
  if (typeof window === 'undefined') return false;
  return sessionStorage.getItem(STAFF_AUTH_SESSION_KEY) === 'true';
}

function readInitialCounter(): number {
  if (typeof window === 'undefined') return 1;
  const saved = sessionStorage.getItem(STAFF_COUNTER_SESSION_KEY);
  const parsed = saved ? parseInt(saved, 10) : 1;
  return STAFF_COUNTERS.includes(parsed as (typeof STAFF_COUNTERS)[number])
    ? parsed
    : 1;
}

function formatWaitDuration(createdAt: string, nowMs: number): string {
  const createdMs = new Date(createdAt).getTime();
  const elapsedSeconds = Math.max(0, Math.floor((nowMs - createdMs) / 1000));

  if (elapsedSeconds < 60) {
    return `${elapsedSeconds}s`;
  }

  const totalMinutes = Math.floor(elapsedSeconds / 60);
  const remainingSeconds = elapsedSeconds % 60;

  if (totalMinutes < 60) {
    return `${totalMinutes}m ${remainingSeconds}s`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  return `${hours}h ${remainingMinutes}m`;
}

export const StaffDashboardPage: React.FC = () => {
  const {
    waitingTickets,
    servingTickets,
    completedTickets,
    skippedTickets,
    queueError,
    callNext,
    setTicketStatus,
    resetQueue,
  } = useQueue();

  const [isUnlocked, setIsUnlocked] = useState<boolean>(readInitialAuth);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [selectedCounter, setSelectedCounter] = useState<number>(readInitialCounter);
  const [now, setNow] = useState<number>(() => Date.now());
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.trim() === STAFF_PASSCODE) {
      setIsUnlocked(true);
      setAuthError(null);
      setPasscodeInput('');
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(STAFF_AUTH_SESSION_KEY, 'true');
      }
    } else {
      setAuthError('비밀번호가 올바르지 않습니다. 다시 입력해 주세요.');
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setPasscodeInput('');
    setAuthError(null);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(STAFF_AUTH_SESSION_KEY);
    }
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const handleSelectCounter = (counter: number) => {
    setSelectedCounter(counter);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(STAFF_COUNTER_SESSION_KEY, String(counter));
    }
  };

  const activeServingTicket = useMemo(
    () =>
      servingTickets.find(
        (ticket) => Number(ticket.counterNumber) === selectedCounter
      ) ?? null,
    [servingTickets, selectedCounter]
  );

  const otherCountersServing = useMemo(
    () =>
      servingTickets.filter(
        (ticket) => Number(ticket.counterNumber) !== selectedCounter
      ),
    [servingTickets, selectedCounter]
  );

  const nextWaitingTicket = waitingTickets[0] ?? null;
  const canCallNext =
    !isBusy && waitingTickets.length > 0 && activeServingTicket === null;

  const callNextDisabledReason = useMemo(() => {
    if (activeServingTicket) {
      return 'Complete or skip current ticket first';
    }
    if (waitingTickets.length === 0) {
      return 'No customers currently waiting';
    }
    return null;
  }, [activeServingTicket, waitingTickets.length]);

  const handleCallNext = async () => {
    if (!canCallNext) return;
    setActionError(null);
    setIsBusy(true);
    try {
      await callNext(selectedCounter);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to call next ticket.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateStatus = async (
    ticketId: string,
    status: 'completed' | 'skipped'
  ) => {
    if (isBusy) return;
    setActionError(null);
    setIsBusy(true);
    try {
      await setTicketStatus(ticketId, status, selectedCounter);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update ticket status.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmReset = async () => {
    if (isBusy) return;
    setActionError(null);
    setIsBusy(true);
    try {
      await resetQueue();
      setIsResetModalOpen(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reset daily queue.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  if (!isUnlocked) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-slate-50 to-white px-4 py-10 flex items-center justify-center">
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 shadow-xl shadow-indigo-950/5 ring-1 ring-slate-200/80">
          <div className="text-center mb-6">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Staff Access
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              직원 전용 페이지입니다. 비밀번호를 입력해 주세요.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="staffPasscode"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                Staff Passcode
              </label>
              <div className="relative">
                <input
                  id="staffPasscode"
                  type={showPasscode ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  placeholder="Enter passcode"
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  className="block w-full rounded-2xl bg-white py-3.5 pl-4 pr-11 text-sm text-slate-900 ring-1 ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 transition"
                />
                <button
                  type="button"
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  onClick={() => setShowPasscode((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {authError && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {authError}
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 active:scale-[0.99] transition cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Unlock Dashboard</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/60 via-slate-50 to-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Header Bar */}
        <header className="rounded-3xl bg-white p-5 sm:p-6 shadow-sm ring-1 ring-slate-200/80 space-y-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 ring-1 ring-indigo-200/70 mb-2">
                <Radio className="h-3.5 w-3.5 text-indigo-600 animate-pulse" />
                <span>Live Queue Sync Active</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Staff Dashboard
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Manage counter assignments, call waiting guests, and sync updates live.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Compact Queue Metrics */}
              <div className="grid grid-cols-4 gap-2 rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200/80 text-center">
                <div className="px-2.5 py-1">
                  <p className="text-[11px] font-medium text-slate-500">Waiting</p>
                  <p
                    data-testid="metric-waiting"
                    className="text-base font-bold text-indigo-600"
                  >
                    {waitingTickets.length}
                  </p>
                </div>
                <div className="px-2.5 py-1 border-l border-slate-200">
                  <p className="text-[11px] font-medium text-slate-500">Serving</p>
                  <p
                    data-testid="metric-serving"
                    className="text-base font-bold text-emerald-600"
                  >
                    {servingTickets.length}
                  </p>
                </div>
                <div className="px-2.5 py-1 border-l border-slate-200">
                  <p className="text-[11px] font-medium text-slate-500">Done</p>
                  <p
                    data-testid="metric-completed"
                    className="text-base font-bold text-slate-700"
                  >
                    {completedTickets.length}
                  </p>
                </div>
                <div className="px-2.5 py-1 border-l border-slate-200">
                  <p className="text-[11px] font-medium text-slate-500">Skipped</p>
                  <p
                    data-testid="metric-skipped"
                    className="text-base font-bold text-amber-600"
                  >
                    {skippedTickets.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="reset-queue-btn"
                onClick={() => setIsResetModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 hover:ring-rose-300 active:scale-[0.99] transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset Daily Queue</span>
              </button>

              <button
                type="button"
                data-testid="lock-staff-btn"
                onClick={handleLock}
                title="Lock Staff Dashboard"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-3.5 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-200/80 active:scale-[0.99] transition cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>Lock</span>
              </button>
            </div>
          </div>

          {/* Counter Selector */}
          <div className="border-t border-slate-100 pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Monitor className="h-4 w-4 text-indigo-600" />
                <span>Active Counter Station</span>
              </div>

              <div
                className="grid grid-cols-3 gap-2.5 sm:flex sm:items-center"
                role="radiogroup"
                aria-label="Counter Selector"
              >
                {STAFF_COUNTERS.map((counter) => {
                  const isSelected = selectedCounter === counter;
                  const counterTicket = servingTickets.find(
                    (t) => Number(t.counterNumber) === counter
                  );

                  return (
                    <button
                      key={counter}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      data-testid={`counter-btn-${counter}`}
                      onClick={() => handleSelectCounter(counter)}
                      className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 ring-2 ring-indigo-600'
                          : 'bg-slate-50 text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <span>Counter {counter}</span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          counterTicket
                            ? isSelected
                              ? 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40'
                              : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : isSelected
                              ? 'bg-white/15 text-indigo-100'
                              : 'bg-slate-200/70 text-slate-500'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            counterTicket
                              ? isSelected
                                ? 'bg-emerald-300'
                                : 'bg-emerald-500'
                              : isSelected
                                ? 'bg-indigo-200'
                                : 'bg-slate-400'
                          }`}
                        />
                        {counterTicket ? counterTicket.ticketNumber : 'Idle'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        {/* Supabase Error Banner */}
        {(actionError || queueError) && (
          <div className="flex items-center gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Supabase error: {actionError ?? queueError}</span>
          </div>
        )}

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Call Next & Currently Serving */}
          <div className="lg:col-span-5 space-y-5">
            {/* Call Next Ticket Card */}
            <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/80 space-y-3">
              <button
                type="button"
                data-testid="call-next-btn"
                disabled={!canCallNext}
                onClick={handleCallNext}
                className={`w-full inline-flex items-center justify-center gap-3 rounded-2xl px-5 py-4 text-base font-bold transition ${
                  canCallNext
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 active:scale-[0.99] cursor-pointer'
                    : 'bg-slate-100 text-slate-400 ring-1 ring-slate-200 cursor-not-allowed'
                }`}
              >
                <BellRing className="h-5 w-5" />
                <span>
                  {nextWaitingTicket
                    ? `Call Next Ticket (${nextWaitingTicket.ticketNumber})`
                    : 'Call Next Ticket'}
                </span>
              </button>

              {callNextDisabledReason ? (
                <p className="text-center text-xs font-medium text-slate-500">
                  {callNextDisabledReason}
                </p>
              ) : (
                <p className="text-center text-xs text-slate-500">
                  Assigns oldest waiting party to{' '}
                  <span className="font-semibold text-indigo-600">
                    Counter {selectedCounter}
                  </span>
                </p>
              )}
            </div>

            {/* Currently Serving Card */}
            <section
              data-testid="currently-serving-card"
              className="overflow-hidden rounded-3xl bg-white shadow-lg shadow-indigo-950/5 ring-1 ring-slate-200/80"
            >
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-sm font-bold text-slate-900">
                    Currently Serving
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70">
                  Counter {selectedCounter}
                </span>
              </div>

              {activeServingTicket ? (
                <div className="p-6 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        Active Ticket
                      </p>
                      <p
                        data-testid="serving-ticket-number"
                        className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900"
                      >
                        {activeServingTicket.ticketNumber}
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-600/20">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                      Serving Now
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Customer
                      </p>
                      <p
                        data-testid="serving-customer-name"
                        className="mt-0.5 text-sm font-bold text-slate-900 truncate"
                      >
                        {activeServingTicket.customerName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        Party Size
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                        <Users className="h-3.5 w-3.5 text-indigo-600" />
                        {activeServingTicket.partySize}
                      </p>
                    </div>
                    <div className="col-span-2 border-t border-slate-200/70 pt-2.5 flex items-center justify-between text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        Time since join
                      </span>
                      <span className="font-semibold text-slate-700">
                        {formatWaitDuration(activeServingTicket.createdAt, now)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      data-testid="mark-completed-btn"
                      disabled={isBusy}
                      onClick={() =>
                        void handleUpdateStatus(
                          activeServingTicket.id,
                          'completed'
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-500 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Mark Completed</span>
                    </button>

                    <button
                      type="button"
                      data-testid="skip-ticket-btn"
                      disabled={isBusy}
                      onClick={() =>
                        void handleUpdateStatus(
                          activeServingTicket.id,
                          'skipped'
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-50 px-4 py-3.5 text-sm font-semibold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <UserX className="h-4 w-4" />
                      <span>No-Show / Skip</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-6 py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    Counter {selectedCounter} is Ready
                  </p>
                  <p className="mt-1 text-xs text-slate-500 max-w-xs mx-auto">
                    {waitingTickets.length > 0
                      ? 'Click "Call Next Ticket" above to call the next party in line.'
                      : 'No guests are currently waiting. New arrivals from /join will appear automatically.'}
                  </p>
                </div>
              )}
            </section>

            {/* Other Counters Overview */}
            {otherCountersServing.length > 0 && (
              <div className="rounded-2xl bg-white px-4 py-3.5 shadow-xs ring-1 ring-slate-200/80">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Active on Other Counters
                </p>
                <div className="flex flex-wrap gap-2">
                  {otherCountersServing.map((ticket) => (
                    <span
                      key={ticket.id}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200"
                    >
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Counter {ticket.counterNumber}:{' '}
                      <strong className="text-slate-900">
                        {ticket.ticketNumber}
                      </strong>{' '}
                      ({ticket.customerName})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Live Waiting List Table */}
          <div className="lg:col-span-7">
            <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/80">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Waiting List
                    </h2>
                    <p className="text-xs text-slate-500">
                      Oldest ticket is called next
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                  {waitingTickets.length}{' '}
                  {waitingTickets.length === 1 ? 'party' : 'parties'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table
                  data-testid="waiting-list-table"
                  className="min-w-full divide-y divide-slate-100 text-left"
                >
                  <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th scope="col" className="px-6 py-3.5">
                        Ticket
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Customer
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Party Size
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Waiting Time
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-right">
                        Joined At
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-sm">
                    {waitingTickets.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-6 py-14 text-center text-slate-500"
                        >
                          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                            <Users className="h-5 w-5" />
                          </div>
                          <p className="font-semibold text-slate-700">
                            No parties in the waiting queue
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Customers joining on <code className="text-indigo-600">/join</code> will appear here instantly.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      waitingTickets.map((ticket, index) => (
                        <tr
                          key={ticket.id}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">
                                {ticket.ticketNumber}
                              </span>
                              {index === 0 && (
                                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-indigo-200/80">
                                  #1 Next
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 font-medium text-slate-800">
                            {ticket.customerName}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-slate-600">
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                              <Users className="h-3.5 w-3.5 text-slate-500" />
                              {ticket.partySize}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-indigo-700 bg-indigo-50/70 px-2.5 py-1 rounded-lg">
                              <Clock className="h-3.5 w-3.5 text-indigo-500" />
                              {formatWaitDuration(ticket.createdAt, now)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-right text-xs text-slate-500">
                            {new Date(ticket.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Reset Daily Queue Confirmation Modal */}
      {isResetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsResetModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3
              id="reset-modal-title"
              className="mt-4 text-lg font-bold text-slate-900"
            >
              Reset Daily Queue?
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              This will clear all waiting, serving, completed, and skipped tickets
              across all open tabs and reset ticket numbering back to{' '}
              <span className="font-semibold text-slate-900">A-001</span>. This
              action cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                data-testid="cancel-reset-btn"
                onClick={() => setIsResetModalOpen(false)}
                className="rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-reset-btn"
                disabled={isBusy}
                onClick={() => void handleConfirmReset()}
                className="rounded-2xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-500 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isBusy ? 'Resetting...' : 'Confirm Reset'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
