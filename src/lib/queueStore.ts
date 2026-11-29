import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';

export type TicketStatus = 'waiting' | 'serving' | 'completed' | 'skipped';

export interface QueueTicket {
  id: string;
  ticketNumber: string; // e.g., 'A-001'
  customerName: string;
  partySize: string; // e.g., '1–2 people', '3–4 people', '5+ people'
  status: TicketStatus;
  counterNumber: number | string | null;
  createdAt: string; // ISO timestamp
}

export type RealtimeConnectionStatus = 'connecting' | 'live' | 'error';

export const MINUTES_PER_GROUP = 5;
export const STAFF_COUNTERS = [1, 2, 3] as const;

const ACTIVE_TICKET_SESSION_KEY = 'queueflow_active_ticket_id_v1';

interface RawTicketRow {
  id: string | number;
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

const listeners = new Set<Listener>();

let cachedTicketsSnapshot: QueueTicket[] = [];
let cachedLoading = true;
let cachedError: string | null = null;
let cachedRealtimeStatus: RealtimeConnectionStatus = 'connecting';

let cachedActiveTicketId: string | null = null;
let activeTicketInitialized = false;

let realtimeChannel: RealtimeChannel | null = null;
let initialized = false;

function notifyListeners(): void {
  listeners.forEach((listener) => listener());
}

function mapRowToTicket(row: RawTicketRow): QueueTicket {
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

  return {
    id: String(row.id),
    ticketNumber: row.ticket_number ?? row.ticketNumber ?? 'A-000',
    customerName: row.customer_name ?? row.customerName ?? 'Guest',
    partySize: String(row.party_size ?? row.partySize ?? '1–2 people'),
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

function setTicketsSnapshot(tickets: QueueTicket[]): void {
  cachedTicketsSnapshot = sortTicketsByCreatedAt(tickets);
  notifyListeners();
}

function upsertTicketInSnapshot(ticket: QueueTicket): void {
  const exists = cachedTicketsSnapshot.some((t) => t.id === ticket.id);
  const next = exists
    ? cachedTicketsSnapshot.map((t) => (t.id === ticket.id ? ticket : t))
    : [...cachedTicketsSnapshot, ticket];
  setTicketsSnapshot(next);
}

function removeTicketFromSnapshot(id: string): void {
  const next = cachedTicketsSnapshot.filter((t) => t.id !== id);
  if (next.length !== cachedTicketsSnapshot.length) {
    setTicketsSnapshot(next);
  }
}

export type TicketPrefix = 'A' | 'B' | 'C';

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

export async function refreshTickets(): Promise<QueueTicket[]> {
  const { data, error } = await supabase
    .from('tickets')
    .select('*')
    .order('created_at', { ascending: true });

  cachedLoading = false;

  if (error) {
    cachedError = error.message;
    cachedRealtimeStatus = 'error';
    notifyListeners();
    return cachedTicketsSnapshot;
  }

  cachedError = null;
  const mapped = (data ?? []).map((row) => mapRowToTicket(row as RawTicketRow));
  setTicketsSnapshot(mapped);
  return cachedTicketsSnapshot;
}

function ensureRealtimeInitialized(): void {
  if (typeof window === 'undefined' || initialized) {
    return;
  }
  initialized = true;

  void refreshTickets();

  realtimeChannel = supabase
    .channel('public:tickets')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'tickets' },
      (payload) => {
        if (payload.new) {
          upsertTicketInSnapshot(mapRowToTicket(payload.new as RawTicketRow));
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'tickets' },
      (payload) => {
        if (payload.new) {
          upsertTicketInSnapshot(mapRowToTicket(payload.new as RawTicketRow));
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'DELETE', schema: 'public', table: 'tickets' },
      (payload) => {
        const oldRow = payload.old as { id?: string | number } | null;
        if (oldRow?.id !== undefined) {
          removeTicketFromSnapshot(String(oldRow.id));
        } else {
          void refreshTickets();
        }
      }
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        cachedRealtimeStatus = cachedError ? 'error' : 'live';
        notifyListeners();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        cachedRealtimeStatus = 'error';
        notifyListeners();
      }
    });
}

export function getTickets(): QueueTicket[] {
  return cachedTicketsSnapshot;
}

export function getQueueLoading(): boolean {
  return cachedLoading;
}

export function getQueueError(): string | null {
  return cachedError;
}

export function getRealtimeStatus(): RealtimeConnectionStatus {
  return cachedRealtimeStatus;
}

export function getActiveTicketId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if (!activeTicketInitialized) {
    cachedActiveTicketId = sessionStorage.getItem(ACTIVE_TICKET_SESSION_KEY);
    activeTicketInitialized = true;
  }
  return cachedActiveTicketId;
}

export function setActiveTicketId(id: string | null): void {
  if (typeof window === 'undefined') {
    return;
  }
  cachedActiveTicketId = id;
  activeTicketInitialized = true;
  if (id) {
    sessionStorage.setItem(ACTIVE_TICKET_SESSION_KEY, id);
  } else {
    sessionStorage.removeItem(ACTIVE_TICKET_SESSION_KEY);
  }
  notifyListeners();
}

export function subscribeQueue(listener: Listener): () => void {
  ensureRealtimeInitialized();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && realtimeChannel) {
      void supabase.removeChannel(realtimeChannel);
      realtimeChannel = null;
      initialized = false;
    }
  };
}

export interface CreateTicketInput {
  customerName: string;
  partyCount: number;
}

export async function createTicket(
  input: CreateTicketInput
): Promise<QueueTicket> {
  const latest = await refreshTickets();
  const safeCount = Math.max(1, Math.floor(input.partyCount));
  const prefix = getTicketPrefixForPartyCount(safeCount);
  const nextSeq = getNextSequenceFromTickets(latest, prefix);
  const ticketNumber = formatTicketNumber(prefix, nextSeq);
  const partySize = formatPartySizeLabel(safeCount);

  const { data, error } = await supabase
    .from('tickets')
    .insert({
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
    cachedError = message;
    notifyListeners();
    throw new Error(message);
  }

  cachedError = null;
  const created = mapRowToTicket(data as RawTicketRow);
  cachedActiveTicketId = created.id;
  activeTicketInitialized = true;
  if (typeof window !== 'undefined') {
    sessionStorage.setItem(ACTIVE_TICKET_SESSION_KEY, created.id);
  }

  upsertTicketInSnapshot(created);
  return created;
}

export async function leaveQueue(ticketId: string): Promise<void> {
  const { error } = await supabase.from('tickets').delete().eq('id', ticketId);

  if (error) {
    cachedError = error.message;
    notifyListeners();
    throw new Error(error.message);
  }

  cachedError = null;
  if (getActiveTicketId() === ticketId) {
    cachedActiveTicketId = null;
    activeTicketInitialized = true;
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(ACTIVE_TICKET_SESSION_KEY);
    }
  }

  removeTicketFromSnapshot(ticketId);
}

export async function updateTicketStatus(
  ticketId: string,
  status: TicketStatus,
  counterNumber: number | string | null = null
): Promise<QueueTicket | null> {
  const { data, error } = await supabase
    .from('tickets')
    .update({
      status,
      counter_number: counterNumber,
    })
    .eq('id', ticketId)
    .select('*')
    .single();

  if (error) {
    cachedError = error.message;
    notifyListeners();
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  cachedError = null;
  const updated = mapRowToTicket(data as RawTicketRow);
  upsertTicketInSnapshot(updated);
  return updated;
}

export async function callNextTicket(
  counterNumber: number
): Promise<QueueTicket | null> {
  const current = await refreshTickets();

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

  return updateTicketStatus(nextTicket.id, 'serving', counterNumber);
}

export async function resetDailyQueue(): Promise<void> {
  const { error } = await supabase
    .from('tickets')
    .delete()
    .not('id', 'is', null);

  if (error) {
    cachedError = error.message;
    notifyListeners();
    throw new Error(error.message);
  }

  cachedError = null;
  cachedActiveTicketId = null;
  activeTicketInitialized = true;
  if (typeof window !== 'undefined') {
    sessionStorage.removeItem(ACTIVE_TICKET_SESSION_KEY);
  }

  setTicketsSnapshot([]);
}
