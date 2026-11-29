import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type TicketStatus = 'waiting' | 'serving' | 'completed' | 'skipped';
export type TicketPrefix = 'A' | 'B' | 'C';

export interface QueueTicket {
  id: string;
  storeId: string;
  ticketNumber: string; // e.g., 'A-001', 'B-001', 'C-001'
  customerName: string;
  partySize: string; // e.g., '2 people (1 table)', '6 people (2 tables)'
  status: TicketStatus;
  counterNumber: number | string | null;
  createdAt: string; // ISO timestamp
}

export type RealtimeConnectionStatus = 'connecting' | 'live' | 'error';

export const DEFAULT_STORE_ID = '1';
export const MINUTES_PER_GROUP = 5;
export const STAFF_COUNTERS = [1, 2, 3] as const;

export function normalizeStoreId(raw?: string | null): string {
  const cleaned = (raw ?? '').trim().toLowerCase();
  return cleaned || DEFAULT_STORE_ID;
}

function getActiveTicketSessionKey(storeId: string): string {
  return `queueflow_active_ticket_id_${storeId}_v1`;
}

interface RawTicketRow {
  id: string | number;
  store_id?: string | number | null;
  storeId?: string | number | null;
  ticket_number?: string;
  ticketNumber?: string;
  customer_name?: string;
  customerName?: string;
  party_size?: string | number;
  partySize?: string | number;
  status?: string;
  counter_number?: number | string | null;
  counterNumber?: number | string | null;
  created_at?: string;
  createdAt?: string;
}

type Listener = () => void;

interface StoreRuntime {
  storeId: string;
  listeners: Set<Listener>;
  ticketsSnapshot: QueueTicket[];
  loading: boolean;
  error: string | null;
  realtimeStatus: RealtimeConnectionStatus;
  activeTicketId: string | null;
  activeTicketInitialized: boolean;
  realtimeChannel: RealtimeChannel | null;
  initialized: boolean;
}

const storeRuntimes = new Map<string, StoreRuntime>();

function getStoreRuntime(rawStoreId?: string | null): StoreRuntime {
  const storeId = normalizeStoreId(rawStoreId);
  let runtime = storeRuntimes.get(storeId);
  if (!runtime) {
    runtime = {
      storeId,
      listeners: new Set<Listener>(),
      ticketsSnapshot: [],
      loading: true,
      error: null,
      realtimeStatus: 'connecting',
      activeTicketId: null,
      activeTicketInitialized: false,
      realtimeChannel: null,
      initialized: false,
    };
    storeRuntimes.set(storeId, runtime);
  }
  return runtime;
}

function notifyStoreListeners(runtime: StoreRuntime): void {
  runtime.listeners.forEach((listener) => listener());
}

function mapRowToTicket(row: RawTicketRow, fallbackStoreId: string): QueueTicket {
  const rawStatus = row.status;
  const status: TicketStatus =
    rawStatus === 'waiting' ||
    rawStatus === 'serving' ||
    rawStatus === 'completed' ||
    rawStatus === 'skipped'
      ? rawStatus
      : 'waiting';

  const rawCounter =
    row.counter_number !== undefined ? row.counter_number : row.counterNumber;

  const rawStore =
    row.store_id !== undefined && row.store_id !== null
      ? String(row.store_id)
      : row.storeId !== undefined && row.storeId !== null
        ? String(row.storeId)
        : fallbackStoreId;

  return {
    id: String(row.id),
    storeId: normalizeStoreId(rawStore),
    ticketNumber: row.ticket_number ?? row.ticketNumber ?? 'A-000',
    customerName: row.customer_name ?? row.customerName ?? 'Guest',
    partySize: String(row.party_size ?? row.partySize ?? '2 people (1 table)'),
    status,
    counterNumber: rawCounter ?? null,
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString(),
  };
}

function sortTicketsByCreatedAt(tickets: QueueTicket[]): QueueTicket[] {
  return [...tickets].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}

function setTicketsSnapshot(runtime: StoreRuntime, tickets: QueueTicket[]): void {
  runtime.ticketsSnapshot = sortTicketsByCreatedAt(tickets);
  notifyStoreListeners(runtime);
}

function upsertTicketInSnapshot(runtime: StoreRuntime, ticket: QueueTicket): void {
  if (ticket.storeId !== runtime.storeId) return;
  const exists = runtime.ticketsSnapshot.some((t) => t.id === ticket.id);
  const next = exists
    ? runtime.ticketsSnapshot.map((t) => (t.id === ticket.id ? ticket : t))
    : [...runtime.ticketsSnapshot, ticket];
  setTicketsSnapshot(runtime, next);
}

function removeTicketFromSnapshot(runtime: StoreRuntime, id: string): void {
  const next = runtime.ticketsSnapshot.filter((t) => t.id !== id);
  if (next.length !== runtime.ticketsSnapshot.length) {
    setTicketsSnapshot(runtime, next);
  }
}

export function getTicketPrefixForPartyCount(partyCount: number): TicketPrefix {
  if (partyCount <= 2) return 'A';
  if (partyCount <= 4) return 'B';
  return 'C';
}

export function getTablesRequiredForPartyCount(partyCount: number): number {
  const safeCount = Math.max(1, Math.floor(partyCount));
  return 1 + Math.floor(safeCount / 5);
}

export function formatPartySizeLabel(partyCount: number): string {
  const safeCount = Math.max(1, Math.floor(partyCount));
  const tables = getTablesRequiredForPartyCount(safeCount);
  const peopleLabel = safeCount === 1 ? '1 person' : `${safeCount} people`;
  const tableLabel = tables === 1 ? '1 table' : `${tables} tables`;
  return `${peopleLabel} (${tableLabel})`;
}

function formatTicketNumber(prefix: TicketPrefix, seq: number): string {
  return `${prefix}-${String(seq).padStart(3, '0')}`;
}

function getNextSequenceFromTickets(
  tickets: QueueTicket[],
  prefix: TicketPrefix
): number {
  let maxSeq = 0;
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  for (const ticket of tickets) {
    const match = ticket.ticketNumber.match(pattern);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }
  return maxSeq + 1;
}

export async function refreshTickets(
  rawStoreId: string = DEFAULT_STORE_ID
): Promise<QueueTicket[]> {
  const runtime = getStoreRuntime(rawStoreId);
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .eq('store_id', runtime.storeId)
    .order('created_at', { ascending: true });

  runtime.loading = false;

  if (error) {
    runtime.error = error.message;
    runtime.realtimeStatus = 'error';
    notifyStoreListeners(runtime);
    return runtime.ticketsSnapshot;
  }

  runtime.error = null;
  const mapped = (data ?? []).map((row) =>
    mapRowToTicket(row as RawTicketRow, runtime.storeId)
  );
  setTicketsSnapshot(runtime, mapped);
  return runtime.ticketsSnapshot;
}

function ensureRealtimeInitialized(runtime: StoreRuntime): void {
  if (typeof window === 'undefined' || runtime.initialized) {
    return;
  }
  runtime.initialized = true;

  void refreshTickets(runtime.storeId);

  const channelName = `public:tickets:store=${runtime.storeId}`;
  runtime.realtimeChannel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'tickets',
        filter: `store_id=eq.${runtime.storeId}`,
      },
      (payload) => {
        if (payload.new) {
          upsertTicketInSnapshot(
            runtime,
            mapRowToTicket(payload.new as RawTicketRow, runtime.storeId)
          );
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'tickets',
        filter: `store_id=eq.${runtime.storeId}`,
      },
      (payload) => {
        if (payload.new) {
          upsertTicketInSnapshot(
            runtime,
            mapRowToTicket(payload.new as RawTicketRow, runtime.storeId)
          );
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'tickets',
      },
      (payload) => {
        const oldRow = payload.old as {
          id?: string | number;
          store_id?: string | number;
        } | null;
        if (
          oldRow?.store_id !== undefined &&
          normalizeStoreId(String(oldRow.store_id)) !== runtime.storeId
        ) {
          return;
        }
        if (oldRow?.id !== undefined) {
          removeTicketFromSnapshot(runtime, String(oldRow.id));
        } else {
          void refreshTickets(runtime.storeId);
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        runtime.realtimeStatus = runtime.error ? 'error' : 'live';
        notifyStoreListeners(runtime);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        runtime.realtimeStatus = 'error';
        notifyStoreListeners(runtime);
      }
    });
}

export function getTickets(rawStoreId: string = DEFAULT_STORE_ID): QueueTicket[] {
  return getStoreRuntime(rawStoreId).ticketsSnapshot;
}

export function getQueueLoading(rawStoreId: string = DEFAULT_STORE_ID): boolean {
  return getStoreRuntime(rawStoreId).loading;
}

export function getQueueError(
  rawStoreId: string = DEFAULT_STORE_ID
): string | null {
  return getStoreRuntime(rawStoreId).error;
}

export function getRealtimeStatus(
  rawStoreId: string = DEFAULT_STORE_ID
): RealtimeConnectionStatus {
  return getStoreRuntime(rawStoreId).realtimeStatus;
}

export function getActiveTicketId(
  rawStoreId: string = DEFAULT_STORE_ID
): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const runtime = getStoreRuntime(rawStoreId);
  if (!runtime.activeTicketInitialized) {
    runtime.activeTicketId = sessionStorage.getItem(
      getActiveTicketSessionKey(runtime.storeId)
    );
    runtime.activeTicketInitialized = true;
  }
  return runtime.activeTicketId;
}

export function setActiveTicketId(
  rawStoreId: string = DEFAULT_STORE_ID,
  id: string | null = null
): void {
  if (typeof window === 'undefined') {
    return;
  }
  const runtime = getStoreRuntime(rawStoreId);
  runtime.activeTicketId = id;
  runtime.activeTicketInitialized = true;
  const key = getActiveTicketSessionKey(runtime.storeId);
  if (id) {
    sessionStorage.setItem(key, id);
  } else {
    sessionStorage.removeItem(key);
  }
  notifyStoreListeners(runtime);
}

export function subscribeQueue(
  rawStoreId: string,
  listener: Listener
): () => void {
  const runtime = getStoreRuntime(rawStoreId);
  ensureRealtimeInitialized(runtime);
  runtime.listeners.add(listener);
  return () => {
    runtime.listeners.delete(listener);
    if (runtime.listeners.size === 0 && runtime.realtimeChannel) {
      void supabase.removeChannel(runtime.realtimeChannel);
      runtime.realtimeChannel = null;
      runtime.initialized = false;
    }
  };
}

export interface CreateTicketInput {
  customerName: string;
  partyCount: number;
}

export async function createTicket(
  rawStoreId: string,
  input: CreateTicketInput
): Promise<QueueTicket> {
  const runtime = getStoreRuntime(rawStoreId);
  const latest = await refreshTickets(runtime.storeId);
  const safeCount = Math.max(1, Math.floor(input.partyCount));
  const prefix = getTicketPrefixForPartyCount(safeCount);
  const nextSeq = getNextSequenceFromTickets(latest, prefix);
  const ticketNumber = formatTicketNumber(prefix, nextSeq);
  const partySize = formatPartySizeLabel(safeCount);

  const { data, error } = await supabase
    .from('tickets')
    .insert({
      store_id: runtime.storeId,
      ticket_number: ticketNumber,
      customer_name: input.customerName.trim(),
      party_size: partySize,
      status: 'waiting',
      counter_number: null,
    })
    .select('*')
    .single();

  if (error || !data) {
    const message = error?.message ?? 'Failed to create queue ticket.';
    runtime.error = message;
    notifyStoreListeners(runtime);
    throw new Error(message);
  }

  runtime.error = null;
  const created = mapRowToTicket(data as RawTicketRow, runtime.storeId);
  runtime.activeTicketId = created.id;
  runtime.activeTicketInitialized = true;
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(
      getActiveTicketSessionKey(runtime.storeId),
      created.id
    );
  }

  upsertTicketInSnapshot(runtime, created);
  return created;
}

export async function leaveQueue(
  rawStoreId: string,
  ticketId: string
): Promise<void> {
  const runtime = getStoreRuntime(rawStoreId);
  const { error } = await supabase
    .from('tickets')
    .delete()
    .eq('id', ticketId)
    .eq('store_id', runtime.storeId);

  if (error) {
    runtime.error = error.message;
    notifyStoreListeners(runtime);
    throw new Error(error.message);
  }

  runtime.error = null;
  if (getActiveTicketId(runtime.storeId) === ticketId) {
    runtime.activeTicketId = null;
    runtime.activeTicketInitialized = true;
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(getActiveTicketSessionKey(runtime.storeId));
    }
  }

  removeTicketFromSnapshot(runtime, ticketId);
}

export async function updateTicketStatus(
  rawStoreId: string,
  ticketId: string,
  status: TicketStatus,
  counterNumber: number | string | null = null
): Promise<QueueTicket | null> {
  const runtime = getStoreRuntime(rawStoreId);
  const { data, error } = await supabase
    .from('tickets')
    .update({
      status,
      counter_number: counterNumber,
    })
    .eq('id', ticketId)
    .eq('store_id', runtime.storeId)
    .select('*')
    .single();

  if (error) {
    runtime.error = error.message;
    notifyStoreListeners(runtime);
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  runtime.error = null;
  const updated = mapRowToTicket(data as RawTicketRow, runtime.storeId);
  upsertTicketInSnapshot(runtime, updated);
  return updated;
}

export async function callNextTicket(
  rawStoreId: string,
  counterNumber: number
): Promise<QueueTicket | null> {
  const runtime = getStoreRuntime(rawStoreId);
  const current = await refreshTickets(runtime.storeId);

  if (
    current.some(
      (ticket) =>
        ticket.status === 'serving' &&
        Number(ticket.counterNumber) === counterNumber
    )
  ) {
    return null;
  }

  const waiting = current.filter((ticket) => ticket.status === 'waiting');
  const nextTicket = waiting[0];
  if (!nextTicket) {
    return null;
  }

  return updateTicketStatus(
    runtime.storeId,
    nextTicket.id,
    'serving',
    counterNumber
  );
}

export async function resetDailyQueue(rawStoreId: string): Promise<void> {
  const runtime = getStoreRuntime(rawStoreId);
  const { error } = await supabase
    .from('tickets')
    .delete()
    .eq('store_id', runtime.storeId);

  if (error) {
    runtime.error = error.message;
    notifyStoreListeners(runtime);
    throw new Error(error.message);
  }

  runtime.error = null;
  runtime.activeTicketId = null;
  runtime.activeTicketInitialized = true;
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(getActiveTicketSessionKey(runtime.storeId));
  }

  setTicketsSnapshot(runtime, []);
}
