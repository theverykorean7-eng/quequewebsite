import { useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  callNextTicket,
  createTicket,
  CreateTicketInput,
  getActiveTicketId,
  getTickets,
  leaveQueue,
  MINUTES_PER_GROUP,
  QueueTicket,
  resetDailyQueue,
  setActiveTicketId,
  subscribeQueue,
  TicketStatus,
  updateTicketStatus,
} from '../lib/queueStore';

export function useQueue() {
  const tickets = useSyncExternalStore(subscribeQueue, getTickets, getTickets);
  const activeTicketId = useSyncExternalStore(
    subscribeQueue,
    getActiveTicketId,
    () => null
  );

  const activeTicket: QueueTicket | null = useMemo(() => {
    if (!activeTicketId) return null;
    return tickets.find((t) => t.id === activeTicketId) ?? null;
  }, [tickets, activeTicketId]);

  // Clean up stale session ID if ticket was removed externally
  useEffect(() => {
    if (activeTicketId && !activeTicket) {
      setActiveTicketId(null);
    }
  }, [activeTicketId, activeTicket]);

  const waitingTickets = useMemo(
    () =>
      tickets
        .filter((t) => t.status === 'waiting')
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        ),
    [tickets]
  );

  const servingTickets = useMemo(
    () => tickets.filter((t) => t.status === 'serving'),
    [tickets]
  );

  const completedTickets = useMemo(
    () => tickets.filter((t) => t.status === 'completed'),
    [tickets]
  );

  const skippedTickets = useMemo(
    () => tickets.filter((t) => t.status === 'skipped'),
    [tickets]
  );

  const peopleAhead = useMemo(() => {
    if (!activeTicket || activeTicket.status !== 'waiting') {
      return 0;
    }
    const index = waitingTickets.findIndex((t) => t.id === activeTicket.id);
    return index === -1 ? 0 : index;
  }, [activeTicket, waitingTickets]);

  const estimatedWaitMinutes = peopleAhead * MINUTES_PER_GROUP;

  return {
    tickets,
    waitingTickets,
    servingTickets,
    completedTickets,
    skippedTickets,
    activeTicket,
    peopleAhead,
    estimatedWaitMinutes,
    joinQueue: (input: CreateTicketInput) => createTicket(input),
    cancelTicket: (ticketId: string) => leaveQueue(ticketId),
    dismissActiveTicket: () => setActiveTicketId(null),
    callNext: (counterNumber: number) => callNextTicket(counterNumber),
    resetQueue: () => resetDailyQueue(),
    setTicketStatus: (
      ticketId: string,
      status: TicketStatus,
      counterNumber?: number | string | null
    ) => updateTicketStatus(ticketId, status, counterNumber ?? null),
  };
}
