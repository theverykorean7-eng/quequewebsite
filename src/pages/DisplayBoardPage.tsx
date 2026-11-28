import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Clock,
  Radio,
  Sparkles,
  Tv,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useQueue } from '../hooks/useQueue';
import { enableDoorbellSound, playDoorbellChime } from '../lib/chime';
import { MINUTES_PER_GROUP } from '../lib/queueStore';

const HIGHLIGHT_DURATION_MS = 4500;
const NEXT_IN_LINE_LIMIT = 5;

export const DisplayBoardPage: React.FC = () => {
  const { servingTickets, waitingTickets } = useQueue();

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

  const formattedTime = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const formattedDate = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col p-5 sm:p-6 lg:p-8 select-none">
      {/* Top TV Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-400/30">
            <Tv className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Queue Status Board
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/30">
                <Radio className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                Live Sync
              </span>
            </div>
            <p className="text-sm text-slate-400 mt-0.5">
              Please watch for your ticket number and proceed to the assigned counter
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="text-right rounded-2xl bg-slate-900 px-4 py-2 ring-1 ring-slate-800">
            <p
              data-testid="display-clock"
              className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums text-white"
            >
              {formattedTime}
            </p>
            <p className="text-xs font-medium text-slate-400">{formattedDate}</p>
          </div>

          <button
            type="button"
            data-testid="sound-toggle-btn"
            onClick={() => void handleToggleSound()}
            className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition cursor-pointer ${
              soundEnabled
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40 hover:bg-emerald-500/30'
                : 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-300'
            }`}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="h-4 w-4" />
                <span>Sound On</span>
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4" />
                <span>Enable Sound</span>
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
          className="lg:col-span-8 flex flex-col rounded-3xl bg-slate-900/90 p-6 sm:p-7 ring-1 ring-slate-800"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/30">
                <BellRing className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-emerald-400">
                  Now Serving
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Active tickets called to service counters
                </p>
              </div>
            </div>

            <span className="rounded-full bg-slate-800 px-3.5 py-1.5 text-sm font-bold text-slate-200 ring-1 ring-slate-700">
              {sortedServingTickets.length}{' '}
              {sortedServingTickets.length === 1 ? 'Counter Active' : 'Counters Active'}
            </span>
          </div>

          {sortedServingTickets.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-950/60 px-6 py-16 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-900 text-slate-500 ring-1 ring-slate-800">
                <Sparkles className="h-8 w-8" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-200">
                Stand By — Waiting for Next Call
              </p>
              <p className="mt-2 text-base text-slate-400">
                {waitingTickets.length === 0
                  ? 'No customers currently in the queue.'
                  : `${waitingTickets.length} ${
                      waitingTickets.length === 1 ? 'party is' : 'parties are'
                    } waiting in line.`}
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
                        ? 'animate-newly-called bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-900 ring-2 ring-emerald-400'
                        : 'bg-slate-950/90 ring-1 ring-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-5">
                      <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                        Ticket Number
                      </span>

                      {isNewlyCalled ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950 animate-pulse">
                          <BellRing className="h-3.5 w-3.5" />
                          Just Called
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/30">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                          Serving
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <p className="text-6xl sm:text-7xl xl:text-8xl font-black tracking-tight tabular-nums text-white leading-none">
                        {ticket.ticketNumber}
                      </p>

                      <div className="rounded-2xl bg-emerald-500 px-5 py-3.5 text-slate-950 shadow-lg shadow-emerald-500/20 text-center min-w-[140px]">
                        <p className="text-[11px] font-black uppercase tracking-widest opacity-80">
                          Proceed To
                        </p>
                        <p className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                          {ticket.counterNumber
                            ? `Counter ${ticket.counterNumber}`
                            : 'Counter'}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-between border-t border-slate-800/90 pt-4 text-sm text-slate-300">
                      <span className="font-semibold text-base text-slate-100 truncate max-w-[65%]">
                        {ticket.customerName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1 text-xs font-semibold text-slate-300 ring-1 ring-slate-800">
                        <Users className="h-3.5 w-3.5 text-indigo-400" />
                        {ticket.partySize}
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
          className="lg:col-span-4 flex flex-col rounded-3xl bg-slate-900/90 p-6 sm:p-7 ring-1 ring-slate-800"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-400 ring-1 ring-indigo-400/30">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black uppercase tracking-wider text-indigo-300">
                  Next in Line
                </h2>
                <p className="text-xs sm:text-sm text-slate-400">
                  Upcoming waiting tickets
                </p>
              </div>
            </div>

            <span className="rounded-full bg-indigo-500/20 px-3 py-1 text-sm font-bold text-indigo-200 ring-1 ring-indigo-400/30">
              {waitingTickets.length}
            </span>
          </div>

          {nextFiveWaiting.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-800 bg-slate-950/60 px-6 py-12 text-center">
              <Users className="h-10 w-10 text-slate-600 mb-3" />
              <p className="text-lg font-bold text-slate-300">No tickets waiting</p>
              <p className="mt-1 text-sm text-slate-500">
                Guests can join anytime at <span className="text-indigo-400">/join</span>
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
                        ? 'bg-indigo-500/20 ring-2 ring-indigo-400/70'
                        : 'bg-slate-950/85 ring-1 ring-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black ${
                          isUpNext
                            ? 'bg-indigo-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        #{index + 1}
                      </span>

                      <div>
                        <p className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white leading-none">
                          {ticket.ticketNumber}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-400">
                          {ticket.partySize}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      {isUpNext ? (
                        <span className="inline-block rounded-full bg-indigo-400/20 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-indigo-200 ring-1 ring-indigo-300/30">
                          Up Next
                        </span>
                      ) : (
                        <span className="text-sm font-bold text-slate-400 tabular-nums">
                          ~{estWaitMins}m
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {remainingWaitingCount > 0 && (
                <div className="mt-auto rounded-2xl bg-slate-950/70 px-4 py-3 text-center text-sm font-semibold text-slate-400 ring-1 ring-slate-800">
                  +{remainingWaitingCount} more{' '}
                  {remainingWaitingCount === 1 ? 'ticket' : 'tickets'} waiting in
                  queue
                </div>
              )}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
