import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  BellRing,
  Clock,
  Radio,
  Sparkles,
  Store,
  Tv,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useQueue } from '../hooks/useQueue';
import { enableDoorbellSound, playDoorbellChime } from '../lib/chime';
import {
  formatBranchLabel,
  formatPartySizeForDisplay,
  LanguageSwitcher,
  useI18n,
} from '../lib/i18n';
import { MINUTES_PER_GROUP } from '../lib/queueStore';

const HIGHLIGHT_DURATION_MS = 4500;
const NEXT_IN_LINE_LIMIT = 5;

export const DisplayBoardPage: React.FC = () => {
  const { storeId: routeStoreId } = useParams<{ storeId?: string }>();
  const { lang, t } = useI18n();
  const { storeId, servingTickets, waitingTickets } = useQueue(routeStoreId);

  const [now, setNow] = useState<Date>(() => new Date());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [newlyCalledIds, setNewlyCalledIds] = useState<Set<string>>(
    () => new Set()
  );

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const prevServingIdsRef = useRef<Set<string> | null>(null);
  const highlightTimersRef = useRef<Map<string, number>>(new Map());

  // Live clock tick
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Clean up highlight timers on unmount
  useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  // Detect tickets newly moved into 'serving'
  useEffect(() => {
    const currentIds = new Set(servingTickets.map((ticket) => ticket.id));

    if (prevServingIdsRef.current === null) {
      prevServingIdsRef.current = currentIds;
      return;
    }

    const addedIds: string[] = [];
    currentIds.forEach((id) => {
      if (!prevServingIdsRef.current?.has(id)) {
        addedIds.push(id);
      }
    });

    prevServingIdsRef.current = currentIds;

    if (addedIds.length === 0) {
      return;
    }

    setNewlyCalledIds((prev) => {
      const next = new Set(prev);
      addedIds.forEach((id) => next.add(id));
      return next;
    });

    addedIds.forEach((id) => {
      const existingTimer = highlightTimersRef.current.get(id);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }
      const timerId = window.setTimeout(() => {
        highlightTimersRef.current.delete(id);
        setNewlyCalledIds((prev) => {
          if (!prev.has(id)) return prev;
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, HIGHLIGHT_DURATION_MS);

      highlightTimersRef.current.set(id, timerId);
    });

    if (soundEnabledRef.current) {
      playDoorbellChime();
    }
  }, [servingTickets]);

  const handleToggleSound = async () => {
    if (soundEnabled) {
      setSoundEnabled(false);
      return;
    }
    await enableDoorbellSound();
    setSoundEnabled(true);
  };

  const sortedServingTickets = useMemo(() => {
    return [...servingTickets].sort((a, b) => {
      const counterA = Number(a.counterNumber ?? 999);
      const counterB = Number(b.counterNumber ?? 999);
      if (counterA !== counterB) {
        return counterA - counterB;
      }
      return (
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
    });
  }, [servingTickets]);

  const nextFiveWaiting = useMemo(
    () => waitingTickets.slice(0, NEXT_IN_LINE_LIMIT),
    [waitingTickets]
  );

  const remainingWaitingCount = Math.max(
    0,
    waitingTickets.length - NEXT_IN_LINE_LIMIT
  );

  const dateLocale =
    lang === 'ko' ? 'ko-KR' : lang === 'th' ? 'th-TH' : undefined;

  const formattedTime = now.toLocaleTimeString(dateLocale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = now.toLocaleDateString(dateLocale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#050914] bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.12),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(30,58,138,0.25),_transparent_60%)] text-white flex flex-col p-5 sm:p-6 lg:p-8 select-none">
      {/* Top TV Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-400/20 pb-5 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
            <Tv className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {t.queueStatusBoard}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
                <Store className="h-3.5 w-3.5" />
                {formatBranchLabel(storeId, lang)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/30">
                <Radio className="h-3.5 w-3.5 text-amber-400 animate-pulse" />
                {t.liveSyncShort}
              </span>
            </div>
            <p className="text-sm text-slate-300 mt-0.5">{t.displaySubtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <LanguageSwitcher compact />

          <div className="text-right rounded-2xl bg-[#0b1329] px-4 py-2 ring-1 ring-amber-400/20">
            <p
              data-testid="display-clock"
              className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-amber-300"
            >
              {formattedTime}
            </p>
            <p className="text-xs font-medium text-slate-300">{formattedDate}</p>
          </div>

          <button
            type="button"
            data-testid="sound-toggle-btn"
            onClick={() => void handleToggleSound()}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30'
                : 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 shadow-lg shadow-amber-500/20 hover:from-amber-300 hover:to-yellow-400'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4" />
                <span>{t.soundOn}</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4" />
                <span>{t.enableSound}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main TV Board Grid */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* NOW SERVING Section */}
        <section
          data-testid="now-serving-section"
          className="lg:col-span-8 flex flex-col rounded-3xl bg-[#0b1329]/90 p-6 sm:p-7 ring-1 ring-amber-400/20"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-amber-300">
                  {t.nowServingHeading}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  {t.nowServingSub}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#070d1f] px-3.5 py-1.5 text-sm font-bold text-amber-200 ring-1 ring-amber-400/25">
              {sortedServingTickets.length}{' '}
              {sortedServingTickets.length === 1
                ? t.counterActive
                : t.countersActive}
            </span>
          </div>

          {sortedServingTickets.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-3xl border border-dashed border-amber-400/25 bg-[#070d1f]/70 px-6 py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#0b1329] text-amber-300 ring-1 ring-amber-400/25">
                <Sparkles className="h-8 w-8" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-white">
                {t.standByTitle}
              </p>
              <p className="mt-2 text-base text-slate-300">
                {waitingTickets.length === 0
                  ? t.noCustomersInQueue
                  : `${waitingTickets.length} ${
                      waitingTickets.length === 1
                        ? t.partySingular
                        : t.partyPlural
                    } ${t.waitingInLineSuffix}`}
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-5 flex-1 content-start ${
                sortedServingTickets.length === 1
                  ? 'grid-cols-1'
                  : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {sortedServingTickets.map((ticket) => {
                const isNewlyCalled = newlyCalledIds.has(ticket.id);
                return (
                  <div
                    key={ticket.id}
                    data-testid={`serving-card-${ticket.ticketNumber}`}
                    className={`relative overflow-hidden rounded-3xl p-6 sm:p-8 transition-all ${
                      isNewlyCalled
                        ? 'animate-newly-called bg-gradient-to-br from-[#162447] via-[#0d1733] to-[#070d1f] ring-2 ring-amber-400'
                        : 'bg-[#070d1f]/90 ring-1 ring-amber-400/25'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span className="text-xs font-bold uppercase tracking-widest text-amber-200/70">
                        {t.ticketNumber}
                      </span>

                      {isNewlyCalled ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950 animate-pulse">
                          <BellRing className="h-3.5 w-3.5" />
                          {t.justCalled}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/30">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          {t.servingBadge}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <p className="text-6xl sm:text-7xl xl:text-8xl font-black tracking-tight tabular-nums text-white leading-none">
                        {ticket.ticketNumber}
                      </p>

                      <div className="rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-500 px-5 py-3.5 text-slate-950 shadow-lg shadow-amber-500/20 text-center min-w-[140px]">
                        <p className="text-[11px] font-black uppercase tracking-widest opacity-80">
                          {t.proceedToLabel}
                        </p>
                        <p className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                          {ticket.counterNumber
                            ? `${t.counterLabel} ${ticket.counterNumber}`
                            : t.counterLabel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800/90 pt-4 text-sm text-slate-300">
                      <span className="font-semibold text-base text-white truncate max-w-[65%]">
                        {ticket.customerName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1329] px-3 py-1 text-xs font-semibold text-slate-200 ring-1 ring-amber-400/20">
                        <Users className="h-3.5 w-3.5 text-amber-400" />
                        {formatPartySizeForDisplay(ticket.partySize, lang)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* NEXT IN LINE Sidebar */}
        <aside
          data-testid="next-in-line-sidebar"
          className="lg:col-span-4 flex flex-col rounded-3xl bg-[#0b1329]/90 p-6 sm:p-7 ring-1 ring-amber-400/20"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/30">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-amber-300">
                  {t.nextInLineHeading}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300">
                  {t.upcomingTicketsSub}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-amber-400/15 px-3 py-1 text-sm font-bold text-amber-200 ring-1 ring-amber-400/30">
              {waitingTickets.length}
            </span>
          </div>

          {nextFiveWaiting.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-3xl border border-dashed border-amber-400/25 bg-[#070d1f]/70 px-6 py-12 text-center">
              <Users className="h-10 w-10 text-amber-400/50 mb-3" />
              <p className="text-lg font-bold text-slate-200">
                {t.noTicketsWaiting}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {t.joinAnytimeAt}{' '}
                <span className="text-amber-300">/{storeId}/join</span>
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-3.5">
              {nextFiveWaiting.map((ticket, index) => {
                const isUpNext = index === 0;
                const estWaitMins = (index + 1) * MINUTES_PER_GROUP;
                return (
                  <div
                    key={ticket.id}
                    data-testid={`next-ticket-${ticket.ticketNumber}`}
                    className={`flex items-center justify-between rounded-2xl px-5 py-4 transition ${
                      isUpNext
                        ? 'bg-amber-400/15 ring-2 ring-amber-400/70'
                        : 'bg-[#070d1f]/90 ring-1 ring-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black ${
                          isUpNext
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-[#111c3a] text-amber-200'
                        }`}
                      >
                        #{index + 1}
                      </span>

                      <div>
                        <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white leading-none">
                          {ticket.ticketNumber}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-300">
                          {formatPartySizeForDisplay(ticket.partySize, lang)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      {isUpNext ? (
                        <span className="inline-block rounded-full bg-amber-400/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-amber-200 ring-1 ring-amber-300/35">
                          {t.upNext}
                        </span>
                      ) : (
                        <span className="text-sm font-bold text-slate-300 tabular-nums">
                          ~{estWaitMins} {t.mins}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {remainingWaitingCount > 0 && (
                <div className="mt-auto rounded-2xl bg-[#070d1f]/80 px-4 py-3 text-center text-sm font-semibold text-amber-200/80 ring-1 ring-amber-400/20">
                  +{remainingWaitingCount} {t.moreWaitingSuffix}
                </div>
              )}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
