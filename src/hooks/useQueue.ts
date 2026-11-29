import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  callNextTicket,
  createTicket,
  CreateTicketInput,
  DEFAULT_STORE_ID,
  getActiveTicketId,
  getQueueError,
  getQueueLoading,
  getRealtimeStatus,
  getTickets,
  leaveQueue,
  MINUTES_PER_GROUP,
  normalizeStoreId,
  QueueTicket,
  refreshTickets,
  resetDailyQueue,
  setActiveTicketId,
  subscribeQueue,
  TicketStatus,
  updateTicketStatus,
} from '../lib/queueStore';

export function useQueue(rawStoreId: string = DEFAULT_STORE_ID) {
  const storeId = normalizeStoreId(rawStoreId);

  const subscribe = useCallback(
    (listener: () => void) => subscribeQueue(storeId, listener),
    [storeId]
  );

  const tickets = useSyncExternalStore(
    subscribe,
    () => getTickets(storeId),
    () => getTickets(storeId)
  );
  const loading = useSyncExternalStore(
    subscribe,
    () => getQueueLoading(storeId),
    () => true
  );
  const queueError = useSyncExternalStore(
    subscribe,
    () => getQueueError(storeId),
    () => null
  );
  const realtimeStatus = useSyncExternalStore(
    subscribe,
    () => getRealtimeStatus(storeId),
    () => 'connecting' as const
  );
  const activeTicketId = useSyncExternalStore(
    subscribe,
    () => getActiveTicketId(storeId),
    () => null
  );

  const activeTicket: QueueTicket | null = useMemo(() => {
    if (!activeTicketId) return null;
    return tickets.find((t) => t.id === activeTicketId) ?? null;
  }, [tickets, activeTicketId]);

  // Clean up stale session ID once initial load finishes if ticket was removed externally
  useEffect(() => {
    if (!loading && activeTicketId && !activeTicket) {
      setActiveTicketId(storeId, null);
    }
  }, [loading, activeTicketId, activeTicket, storeId]);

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
    storeId,
    tickets,
    waitingTickets,
    servingTickets,
    completedTickets,
    skippedTickets,
    activeTicket,
    peopleAhead,
    estimatedWaitMinutes,
    loading,
    queueError,
    realtimeStatus,
    refreshQueue: () => refreshTickets(storeId),
    joinQueue: (input: CreateTicketInput) => createTicket(storeId, input),
    cancelTicket: (ticketId: string) => leaveQueue(storeId, ticketId),
    dismissActiveTicket: () => setActiveTicketId(storeId, null),
    callNext: (counterNumber: number) => callNextTicket(storeId, counterNumber),
    resetQueue: () => resetDailyQueue(storeId),
    setTicketStatus: (
      ticketId: string,
      status: TicketStatus,
      counterNumber?: number | string | null
    ) => updateTicketStatus(storeId, ticketId, status, counterNumber ?? null),
  };
}
