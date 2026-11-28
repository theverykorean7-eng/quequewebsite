export type TicketStatus = 'waiting' | 'serving' | 'completed' | 'skipped';

export interface QueueTicket {
  id: string;
  ticketNumber: string; // e.g., 'A-001'
  customerName: string;
  partySize: string; // e.g., '1–2', '3–4', '5+'
  status: TicketStatus;
  counterNumber: number | string | null;
  createdAt: string; // ISO timestamp
}

interface BroadcastPayload {
  type: 'QUEUE_SYNC';
  tickets: QueueTicket[];
  sequence: number;
  timestamp: number;
}

const TICKETS_STORAGE_KEY = 'queueflow_tickets_v1';
const SEQUENCE_STORAGE_KEY = 'queueflow_ticket_seq_v1';
const ACTIVE_TICKET_SESSION_KEY = 'queueflow_active_ticket_id_v1';
const CHANNEL_NAME = 'queueflow_realtime_channel_v1';

export const MINUTES_PER_GROUP = 5;

type Listener = () => void;

const listeners = new Set<Listener>();

let cachedRawTickets: string | null = null;
let cachedTicketsSnapshot: QueueTicket[] = [];

let cachedActiveTicketId: string | null = null;
let activeTicketInitialized = false;

let broadcastChannel: BroadcastChannel | null = null;

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function ensureChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!broadcastChannel) {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    broadcastChannel.onmessage = (event: MessageEvent<BroadcastPayload>) => {
      if (event.data?.type === 'QUEUE_SYNC') {
        // Refresh local cache from payload/localStorage and notify React subscribers immediately
        const serialized = JSON.stringify(event.data.tickets);
        cachedRawTickets = serialized;
        cachedTicketsSnapshot = event.data.tickets;
        notifyListeners();
      }
    };
  }
  return broadcastChannel;
}

if (typeof window !== 'undefined') {
  ensureChannel();
  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key === TICKETS_STORAGE_KEY || event.key === null) {
      cachedRawTickets = null; // Force re-read on next getTickets()
      notifyListeners();
    }
  });
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tkt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getNextSequence(existingTickets: QueueTicket[]): number {
  const rawSeq = localStorage.getItem(SEQUENCE_STORAGE_KEY);
  let currentMax = rawSeq ? parseInt(rawSeq, 10) : 0;
  if (Number.isNaN(currentMax)) {
    currentMax = 0;
  }

  for (const ticket of existingTickets) {
    const match = ticket.ticketNumber.match(/^A-(\d+)$/);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (parsed > currentMax) {
        currentMax = parsed;
      }
    }
  }

  const next = currentMax + 1;
  localStorage.setItem(SEQUENCE_STORAGE_KEY, String(next));
  return next;
}

function formatTicketNumber(seq: number): string {
  return `A-${String(seq).padStart(3, '0')}`;
}

export function getTickets(): QueueTicket[] {
  if (typeof window === 'undefined') {
    return cachedTicketsSnapshot;
  }

  const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
  if (raw === cachedRawTickets) {
    return cachedTicketsSnapshot;
  }

  cachedRawTickets = raw;
  if (!raw) {
    cachedTicketsSnapshot = [];
    return cachedTicketsSnapshot;
  }

  try {
    const parsed = JSON.parse(raw);
    cachedTicketsSnapshot = Array.isArray(parsed) ? parsed : [];
  } catch {
    cachedTicketsSnapshot = [];
  }
  return cachedTicketsSnapshot;
}

function saveAndBroadcastTickets(tickets: QueueTicket[]): void {
  const serialized = JSON.stringify(tickets);
  localStorage.setItem(TICKETS_STORAGE_KEY, serialized);
  cachedRawTickets = serialized;
  cachedTicketsSnapshot = tickets;

  const sequence = parseInt(localStorage.getItem(SEQUENCE_STORAGE_KEY) || '0', 10) || 0;
  const channel = ensureChannel();
  channel?.postMessage({
    type: 'QUEUE_SYNC',
    tickets,
    sequence,
    timestamp: Date.now(),
  } satisfies BroadcastPayload);

  notifyListeners();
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
  ensureChannel();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export interface CreateTicketInput {
  customerName: string;
  partySize: string;
}

export function createTicket(input: CreateTicketInput): QueueTicket {
  const current = getTickets();
  const nextSeq = getNextSequence(current);

  const newTicket: QueueTicket = {
    id: generateId(),
    ticketNumber: formatTicketNumber(nextSeq),
    customerName: input.customerName.trim(),
    partySize: input.partySize,
    status: 'waiting',
    counterNumber: null,
    createdAt: new Date().toISOString(),
  };

  const updated = [...current, newTicket];
  cachedActiveTicketId = newTicket.id;
  activeTicketInitialized = true;
  sessionStorage.setItem(ACTIVE_TICKET_SESSION_KEY, newTicket.id);

  saveAndBroadcastTickets(updated);
  return newTicket;
}

export function leaveQueue(ticketId: string): void {
  const current = getTickets();
  const updated = current.filter((ticket) => ticket.id !== ticketId);

  if (getActiveTicketId() === ticketId) {
    cachedActiveTicketId = null;
    activeTicketInitialized = true;
    sessionStorage.removeItem(ACTIVE_TICKET_SESSION_KEY);
  }

  saveAndBroadcastTickets(updated);
}

export function updateTicketStatus(
  ticketId: string,
  status: TicketStatus,
  counterNumber: number | string | null = null
): QueueTicket | null {
  const current = getTickets();
  let updatedTicket: QueueTicket | null = null;

  const updated = current.map((ticket) => {
    if (ticket.id !== ticketId) {
      return ticket;
    }
    updatedTicket = {
      ...ticket,
      status,
      counterNumber: counterNumber !== undefined ? counterNumber : ticket.counterNumber,
    };
    return updatedTicket;
  });

  if (updatedTicket) {
    saveAndBroadcastTickets(updated);
  }
  return updatedTicket;
}

export const STAFF_COUNTERS = [1, 2, 3] as const;

export function callNextTicket(counterNumber: number): QueueTicket | null {
  const current = getTickets();

  if (
    current.some(
      (ticket) =>
        ticket.status === 'serving' && ticket.counterNumber === counterNumber
    )
  ) {
    return null;
  }

  const waiting = current
    .filter((ticket) => ticket.status === 'waiting')
    .sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

  const nextTicket = waiting[0];
  if (!nextTicket) {
    return null;
  }

  const updatedTicket: QueueTicket = {
    ...nextTicket,
    status: 'serving',
    counterNumber,
  };

  const updated = current.map((ticket) =>
    ticket.id === nextTicket.id ? updatedTicket : ticket
  );

  saveAndBroadcastTickets(updated);
  return updatedTicket;
}

export function resetDailyQueue(): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(SEQUENCE_STORAGE_KEY, '0');
    cachedActiveTicketId = null;
    activeTicketInitialized = true;
    sessionStorage.removeItem(ACTIVE_TICKET_SESSION_KEY);
  }

  saveAndBroadcastTickets([]);
}
