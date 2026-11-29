import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
  Store,
  Ticket,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useQueue } from '../hooks/useQueue';
import {
  formatBranchLabel,
  formatPartySizeForDisplay,
  LanguageSwitcher,
  useI18n,
} from '../lib/i18n';
import { STAFF_COUNTERS } from '../lib/queueStore';

const STAFF_COUNTER_SESSION_KEY = 'queueflow_staff_counter_v1';
const STAFF_AUTH_SESSION_KEY = 'queueflow_staff_unlocked_v1';
const STAFF_PASSCODE = (import.meta.env.VITE_STAFF_PASSWORD || '1110').trim();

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
  const { storeId: routeStoreId } = useParams<{ storeId?: string }>();
  const navigate = useNavigate();
  const { lang, t } = useI18n();
  const {
    storeId,
    waitingTickets,
    servingTickets,
    completedTickets,
    skippedTickets,
    queueError,
    callNext,
    setTicketStatus,
    resetQueue,
  } = useQueue(routeStoreId);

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
      setAuthError(t.wrongPasscode);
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
      return t.completeOrSkipFirst;
    }
    if (waitingTickets.length === 0) {
      return t.noCustomersWaiting;
    }
    return null;
  }, [activeServingTicket, waitingTickets.length, t]);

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
      <div className="min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(30,58,138,0.25),_transparent_60%)] px-4 py-10 flex flex-col items-center justify-center">
        <div className="w-full max-w-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-[#0b1329] px-3 py-1.5 text-xs font-bold text-amber-300 ring-1 ring-amber-400/25">
              <Store className="h-3.5 w-3.5 text-amber-400" />
              {formatBranchLabel(storeId, lang)}
            </span>
            <LanguageSwitcher compact />
          </div>
          <div className="rounded-3xl bg-[#0b1329]/95 p-7 shadow-2xl shadow-black/50 ring-1 ring-amber-400/25">
            <div className="text-center mb-6">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
                <Lock className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {t.staffAccess}
              </h1>
              <p className="mt-1 text-sm text-slate-300">{t.staffAccessDesc}</p>
            </div>

            <form onSubmit={handleUnlock} className="space-y-4">
              <div>
                <label
                  htmlFor="staffPasscode"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  {t.staffPasscode}
                </label>
                <div className="relative">
                  <input
                    id="staffPasscode"
                    type={showPasscode ? 'text' : 'password'}
                    autoFocus
                    autoComplete="current-password"
                    placeholder={t.enterPasscode}
                    value={passcodeInput}
                    onChange={(e) => {
                      setPasscodeInput(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    className="block w-full rounded-2xl bg-[#070d1f] py-3.5 pl-4 pr-11 text-sm text-white ring-1 ring-slate-700 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-400 transition"
                  />
                  <button
                    type="button"
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    onClick={() => setShowPasscode((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-amber-300 cursor-pointer"
                  >
                    {showPasscode ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {authError && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-400">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {authError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-400 active:scale-[0.99] transition cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{t.unlockDashboard}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(30,58,138,0.25),_transparent_60%)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top Header Bar */}
        <header className="rounded-3xl bg-[#0b1329]/95 p-5 sm:p-6 shadow-xl shadow-black/40 ring-1 ring-amber-400/20 space-y-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/10 px-3 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-400/25">
                  <Radio className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
                  <span>{t.liveSyncActive}</span>
                </div>
                <div className="inline-flex items-center gap-1 rounded-full bg-[#070d1f] p-1 ring-1 ring-amber-400/25">
                  <Store className="h-3.5 w-3.5 text-amber-400 ml-1.5 mr-0.5" />
                  {['1', '2', '3'].map((branch) => {
                    const active = storeId === branch;
                    return (
                      <button
                        key={branch}
                        type="button"
                        onClick={() => navigate(`/${branch}/staff`)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold transition cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-amber-200'
                        }`}
                      >
                        {formatBranchLabel(branch, lang)}
                      </button>
                    );
                  })}
                  {!['1', '2', '3'].includes(storeId) && (
                    <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-bold text-slate-950">
                      {formatBranchLabel(storeId, lang)}
                    </span>
                  )}
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                {t.staffDashboard} · {formatBranchLabel(storeId, lang)}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                {t.staffDashboardDesc}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LanguageSwitcher compact />

              {/* Compact Queue Metrics */}
              <div className="grid grid-cols-4 gap-2 rounded-2xl bg-[#070d1f] p-2 ring-1 ring-amber-400/15 text-center">
                <div className="px-2.5 py-1">
                  <p className="text-[11px] font-medium text-slate-400">
                    {t.waitingMetric}
                  </p>
                  <p
                    data-testid="metric-waiting"
                    className="text-base font-bold text-amber-300"
                  >
                    {waitingTickets.length}
                  </p>
                </div>
                <div className="px-2.5 py-1 border-l border-slate-800">
                  <p className="text-[11px] font-medium text-slate-400">
                    {t.servingMetric}
                  </p>
                  <p
                    data-testid="metric-serving"
                    className="text-base font-bold text-emerald-400"
                  >
                    {servingTickets.length}
                  </p>
                </div>
                <div className="px-2.5 py-1 border-l border-slate-800">
                  <p className="text-[11px] font-medium text-slate-400">
                    {t.doneMetric}
                  </p>
                  <p
                    data-testid="metric-completed"
                    className="text-base font-bold text-slate-200"
                  >
                    {completedTickets.length}
                  </p>
                </div>
                <div className="px-2.5 py-1 border-l border-slate-800">
                  <p className="text-[11px] font-medium text-slate-400">
                    {t.skippedMetric}
                  </p>
                  <p
                    data-testid="metric-skipped"
                    className="text-base font-bold text-rose-400"
                  >
                    {skippedTickets.length}
                  </p>
                </div>
              </div>

              <button
                type="button"
                data-testid="reset-queue-btn"
                onClick={() => setIsResetModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#070d1f] px-4 py-3 text-sm font-semibold text-rose-300 ring-1 ring-rose-400/30 hover:bg-rose-500/15 hover:ring-rose-400/50 active:scale-[0.99] transition cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.resetDailyQueue}</span>
              </button>

              <button
                type="button"
                data-testid="lock-staff-btn"
                onClick={handleLock}
                title={t.lock}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#070d1f] px-3.5 py-3 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 hover:ring-amber-400/40 hover:text-amber-200 active:scale-[0.99] transition cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>{t.lock}</span>
              </button>
            </div>
          </div>

          {/* Counter Selector */}
          <div className="border-t border-slate-800/80 pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300/80">
                <Monitor className="h-4 w-4 text-amber-400" />
                <span>{t.activeCounterStation}</span>
              </div>

              <div
                className="grid grid-cols-3 gap-2.5 sm:flex sm:items-center"
                role="radiogroup"
                aria-label="Counter Selector"
              >
                {STAFF_COUNTERS.map((counter) => {
                  const isSelected = selectedCounter === counter;
                  const counterTicket = servingTickets.find(
                    (tk) => Number(tk.counterNumber) === counter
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
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold shadow-md shadow-amber-500/20 ring-2 ring-amber-300'
                          : 'bg-[#070d1f] text-slate-200 ring-1 ring-slate-700/80 hover:ring-amber-400/40'
                      }`}
                    >
                      <span>
                        {t.counterLabel} {counter}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          counterTicket
                            ? isSelected
                              ? 'bg-slate-950/20 text-slate-950 ring-1 ring-slate-950/20'
                              : 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                            : isSelected
                              ? 'bg-slate-950/15 text-slate-900'
                              : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            counterTicket
                              ? isSelected
                                ? 'bg-slate-950'
                                : 'bg-emerald-400'
                              : isSelected
                                ? 'bg-slate-900/60'
                                : 'bg-slate-500'
                          }`}
                        />
                        {counterTicket ? counterTicket.ticketNumber : t.idle}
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
          <div className="flex items-center gap-3 rounded-2xl bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200 ring-1 ring-rose-400/30">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>Supabase error: {actionError ?? queueError}</span>
          </div>
        )}

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Call Next & Currently Serving */}
          <div className="lg:col-span-5 space-y-5">
            {/* Call Next Ticket Card */}
            <div className="rounded-3xl bg-[#0b1329]/95 p-5 shadow-xl shadow-black/40 ring-1 ring-amber-400/20 space-y-3">
              <button
                type="button"
                data-testid="call-next-btn"
                disabled={!canCallNext}
                onClick={() => void handleCallNext()}
                className={`w-full inline-flex items-center justify-center gap-3 rounded-2xl px-5 py-4 text-base font-bold transition ${
                  canCallNext
                    ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-400 active:scale-[0.99] cursor-pointer'
                    : 'bg-[#070d1f] text-slate-500 ring-1 ring-slate-800 cursor-not-allowed'
                }`}
              >
                <BellRing className="h-5 w-5" />
                <span>
                  {nextWaitingTicket
                    ? `${t.callNextTicket} (${nextWaitingTicket.ticketNumber})`
                    : t.callNextTicket}
                </span>
              </button>

              {callNextDisabledReason ? (
                <p className="text-center text-xs font-medium text-slate-400">
                  {callNextDisabledReason}
                </p>
              ) : (
                <p className="text-center text-xs text-slate-300">
                  {t.assignsOldestTo}{' '}
                  <span className="font-semibold text-amber-300">
                    {t.counterLabel} {selectedCounter}
                  </span>
                </p>
              )}
            </div>

            {/* Currently Serving Card */}
            <section
              data-testid="currently-serving-card"
              className="overflow-hidden rounded-3xl bg-[#0b1329]/95 shadow-xl shadow-black/40 ring-1 ring-amber-400/20"
            >
              <div className="flex items-center justify-between border-b border-slate-800/80 bg-[#070d1f]/80 px-6 py-4">
                <div className="flex items-center gap-2">
                  <Ticket className="h-4 w-4 text-amber-400" />
                  <h2 className="text-sm font-bold text-white">
                    {t.currentlyServing}
                  </h2>
                </div>
                <span className="inline-flex items-center rounded-full bg-amber-400/15 px-2.5 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30">
                  {t.counterLabel} {selectedCounter}
                </span>
              </div>

              {activeServingTicket ? (
                <div className="p-6 space-y-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                        {t.activeTicket}
                      </p>
                      <p
                        data-testid="serving-ticket-number"
                        className="mt-1 text-4xl font-extrabold tracking-tight text-amber-300"
                      >
                        {activeServingTicket.ticketNumber}
                      </p>
                    </div>

                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                      </span>
                      {t.servingNow}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#070d1f] p-4 ring-1 ring-amber-400/15">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {t.customer}
                      </p>
                      <p
                        data-testid="serving-customer-name"
                        className="mt-0.5 text-sm font-bold text-white truncate"
                      >
                        {activeServingTicket.customerName}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                        {t.partySize}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                        <Users className="h-3.5 w-3.5 text-amber-400" />
                        {formatPartySizeForDisplay(
                          activeServingTicket.partySize,
                          lang
                        )}
                      </p>
                    </div>
                    <div className="col-span-2 border-t border-slate-800 pt-2.5 flex items-center justify-between text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-amber-400/80" />
                        {t.timeSinceJoin}
                      </span>
                      <span className="font-semibold text-slate-200">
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
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3.5 text-sm font-bold text-slate-950 shadow-sm hover:bg-emerald-400 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{t.markCompleted}</span>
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
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400/15 px-4 py-3.5 text-sm font-semibold text-amber-200 ring-1 ring-amber-400/35 hover:bg-amber-400/25 active:scale-[0.99] transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <UserX className="h-4 w-4" />
                      <span>{t.noShowSkip}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="px-6 py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#070d1f] text-amber-300 ring-1 ring-amber-400/20">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    {t.counterLabel} {selectedCounter} {t.counterReadySuffix}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 max-w-xs mx-auto">
                    {waitingTickets.length > 0
                      ? t.counterReadyWithWaiting
                      : t.counterReadyEmpty}
                  </p>
                </div>
              )}
            </section>

            {/* Other Counters Overview */}
            {otherCountersServing.length > 0 && (
              <div className="rounded-2xl bg-[#0b1329]/95 px-4 py-3.5 shadow-xs ring-1 ring-amber-400/20">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300/80 mb-2">
                  {t.activeOnOtherCounters}
                </p>
                <div className="flex flex-wrap gap-2">
                  {otherCountersServing.map((ticket) => (
                    <span
                      key={ticket.id}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#070d1f] px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700"
                    >
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      {t.counterLabel} {ticket.counterNumber}:{' '}
                      <strong className="text-amber-300">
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
            <section className="overflow-hidden rounded-3xl bg-[#0b1329]/95 shadow-xl shadow-black/40 ring-1 ring-amber-400/20">
              <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/25">
                    <Users className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">
                      {t.waitingList}
                    </h2>
                    <p className="text-xs text-slate-400">{t.oldestCalledNext}</p>
                  </div>
                </div>
                <span className="rounded-full bg-[#070d1f] px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/25">
                  {waitingTickets.length}{' '}
                  {waitingTickets.length === 1 ? t.partySingular : t.partyPlural}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table
                  data-testid="waiting-list-table"
                  className="min-w-full divide-y divide-slate-800/80 text-left"
                >
                  <thead className="bg-[#070d1f]/80 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th scope="col" className="px-6 py-3.5">
                        {t.colTicket}
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        {t.colCustomer}
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        {t.colPartySize}
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        {t.colWaitingTime}
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-right">
                        {t.colJoinedAt}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {waitingTickets.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-6 py-14 text-center text-slate-400"
                        >
                          <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#070d1f] text-amber-300/70 ring-1 ring-amber-400/20">
                            <Users className="h-5 w-5" />
                          </div>
                          <p className="font-semibold text-slate-200">
                            {t.noWaitingParties}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {t.waitingEmptyHint}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      waitingTickets.map((ticket, index) => (
                        <tr
                          key={ticket.id}
                          className="hover:bg-[#111c3a]/70 transition-colors"
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-amber-300">
                                {ticket.ticketNumber}
                              </span>
                              {index === 0 && (
                                <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30">
                                  {t.nextTag}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-4 font-medium text-white">
                            {ticket.customerName}
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-slate-300">
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#070d1f] px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-slate-700/80">
                              <Users className="h-3.5 w-3.5 text-amber-400" />
                              {formatPartySizeForDisplay(ticket.partySize, lang)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4">
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-300 bg-amber-400/10 px-2.5 py-1 rounded-lg ring-1 ring-amber-400/20">
                              <Clock className="h-3.5 w-3.5 text-amber-400" />
                              {formatWaitDuration(ticket.createdAt, now)}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-right text-xs text-slate-400">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="w-full max-w-md rounded-3xl bg-[#0b1329] p-6 shadow-2xl ring-1 ring-amber-400/30">
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400 ring-1 ring-rose-400/30">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsResetModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3
              id="reset-modal-title"
              className="mt-4 text-lg font-bold text-white"
            >
              {t.resetModalTitle}
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              {t.resetModalDesc}
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                data-testid="cancel-reset-btn"
                onClick={() => setIsResetModalOpen(false)}
                className="rounded-2xl bg-[#070d1f] px-4 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-slate-700 hover:ring-amber-400/40 transition cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                data-testid="confirm-reset-btn"
                disabled={isBusy}
                onClick={() => void handleConfirmReset()}
                className="rounded-2xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-500 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isBusy ? t.resetting : t.confirmReset}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
