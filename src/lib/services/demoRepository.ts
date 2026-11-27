import type {
  Barber,
  Branch,
  CutboxSnapshot,
  QueueTicket,
  Service,
  ShiftClosing,
  Transaction,
  TransactionItem,
} from '@/types/cutbox';
import { createDemoSnapshot } from '@/lib/services/demoSeed';
import type {
  CancelTicketInput,
  CompleteCheckoutInput,
  CreateTicketInput,
  CutboxRepository,
  SubmitBlindClosingInput,
} from '@/lib/services/repository';
import { getEffectiveServicePrice, getTodayDateKey } from '@/lib/utils/format';

const STORAGE_KEY = 'cutbox_preview_store_v1';
const UPDATE_EVENT = 'cutbox:preview-updated';

function readStore(): CutboxSnapshot {
  if (typeof window === 'undefined') return createDemoSnapshot();
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = createDemoSnapshot();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as CutboxSnapshot;
  } catch {
    const fallback = createDemoSnapshot();
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
    return fallback;
  }
}

function writeStore(next: CutboxSnapshot): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(UPDATE_EVENT));
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export class DemoCutboxRepository implements CutboxRepository {
  async getSnapshot(): Promise<CutboxSnapshot> {
    return readStore();
  }

  async createTicket(input: CreateTicketInput): Promise<QueueTicket> {
    const store = readStore();
    const branch = store.branches.find((b) => b.id === input.branchId);
    if (!branch) throw new Error('Cabang tidak ditemukan.');

    const today = getTodayDateKey();
    const todayBranchTickets = store.tickets.filter(
      (t) => t.branchId === input.branchId && t.serviceDate === today,
    );
    const nextSeq = todayBranchTickets.reduce((max, t) => Math.max(max, t.dailySeq), 0) + 1;
    const ticketCode = `${branch.code}-${String(nextSeq).padStart(3, '0')}`;

    const ticket: QueueTicket = {
      id: makeId('tkt'),
      branchId: input.branchId,
      serviceDate: today,
      dailySeq: nextSeq,
      ticketCode,
      customerName: input.customerName.trim(),
      requestedBarberId: input.requestedBarberId,
      assignedBarberId: null,
      status: 'waiting',
      source: input.source,
      cancelReason: null,
      cancelledByBarberId: null,
      createdAt: new Date().toISOString(),
      startedAt: null,
      completedAt: null,
    };

    const nextLogs =
      input.source === 'barber_walkin'
        ? [
            {
              id: makeId('aud'),
              branchId: input.branchId,
              barberId: input.requestedBarberId,
              actionType: 'walkin_ticket_created',
              ticketCode,
              reason: 'Tiket walk-in dibuat dari Mode Kapster',
              meta: {},
              createdAt: ticket.createdAt,
            },
            ...store.auditLogs,
          ]
        : store.auditLogs;

    writeStore({
      ...store,
      tickets: [...store.tickets, ticket],
      auditLogs: nextLogs,
    });
    return ticket;
  }

  async startTicket(ticketId: string, barberId: string): Promise<QueueTicket> {
    const store = readStore();
    const index = store.tickets.findIndex((t) => t.id === ticketId);
    if (index === -1) throw new Error('Tiket antrian tidak ditemukan.');
    if (store.tickets[index].status !== 'waiting') {
      throw new Error('Antrian ini udah mulai dikerjain atau dibatalin.');
    }

    const updated: QueueTicket = {
      ...store.tickets[index],
      status: 'in_progress',
      assignedBarberId: barberId,
      startedAt: new Date().toISOString(),
    };

    const tickets = [...store.tickets];
    tickets[index] = updated;
    writeStore({ ...store, tickets });
    return updated;
  }

  async completeCheckout(
    input: CompleteCheckoutInput,
  ): Promise<{ ticket: QueueTicket; transaction: Transaction }> {
    const store = readStore();
    const index = store.tickets.findIndex((t) => t.id === input.ticketId);
    if (index === -1) throw new Error('Tiket antrian tidak ditemukan.');
    const currentStatus = store.tickets[index].status;
    if (currentStatus !== 'waiting' && currentStatus !== 'in_progress') {
      throw new Error('Tiket ini udah selesai atau dibatalin.');
    }

    const items: TransactionItem[] = input.serviceIds.map((serviceId) => {
      const service = store.services.find((s) => s.id === serviceId);
      if (!service) throw new Error('Layanan cukur tidak ditemukan.');
      const unitPrice = getEffectiveServicePrice(service, input.branchId, store.branchPrices);
      return {
        serviceId: service.id,
        serviceName: service.name,
        unitPrice,
        quantity: 1,
      };
    });

    const totalAmount = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const now = new Date().toISOString();

    const updatedTicket: QueueTicket = {
      ...store.tickets[index],
      status: 'completed',
      assignedBarberId: input.barberId,
      startedAt: store.tickets[index].startedAt ?? now,
      completedAt: now,
    };

    const transaction: Transaction = {
      id: makeId('tx'),
      branchId: input.branchId,
      ticketId: input.ticketId,
      barberId: input.barberId,
      paymentMethod: input.paymentMethod,
      qrisReference: input.qrisReference.trim(),
      totalAmount,
      items,
      createdAt: now,
    };

    const tickets = [...store.tickets];
    tickets[index] = updatedTicket;

    writeStore({
      ...store,
      tickets,
      transactions: [transaction, ...store.transactions],
    });
    return { ticket: updatedTicket, transaction };
  }

  async cancelTicket(input: CancelTicketInput): Promise<QueueTicket> {
    const store = readStore();
    const index = store.tickets.findIndex((t) => t.id === input.ticketId);
    if (index === -1) throw new Error('Tiket antrian tidak ditemukan.');

    const ticket = store.tickets[index];
    if (ticket.status !== 'waiting' && ticket.status !== 'in_progress') {
      throw new Error('Tiket ini udah selesai atau udah dibatalin.');
    }
    const now = new Date().toISOString();
    const updated: QueueTicket = {
      ...ticket,
      status: 'cancelled',
      cancelReason: input.reason,
      cancelledByBarberId: input.barberId,
      completedAt: now,
    };

    const tickets = [...store.tickets];
    tickets[index] = updated;

    writeStore({
      ...store,
      tickets,
      auditLogs: [
        {
          id: makeId('aud'),
          branchId: ticket.branchId,
          barberId: input.barberId,
          actionType: 'ticket_cancelled',
          ticketCode: ticket.ticketCode,
          reason: input.reason,
          meta: {},
          createdAt: now,
        },
        ...store.auditLogs,
      ],
    });
    return updated;
  }

  async submitBlindClosing(input: SubmitBlindClosingInput): Promise<ShiftClosing> {
    const store = readStore();
    const today = getTodayDateKey();

    const todayTx = store.transactions.filter(
      (tx) => tx.branchId === input.branchId && getTodayDateKey(new Date(tx.createdAt)) === today,
    );
    const expectedCash = todayTx
      .filter((tx) => tx.paymentMethod === 'cash')
      .reduce((sum, tx) => sum + tx.totalAmount, 0);
    const expectedQris = todayTx
      .filter((tx) => tx.paymentMethod === 'qris')
      .reduce((sum, tx) => sum + tx.totalAmount, 0);

    const closing: ShiftClosing = {
      id: makeId('cls'),
      branchId: input.branchId,
      barberId: input.barberId,
      closingDate: today,
      expectedCash,
      actualCash: input.actualCash,
      variance: input.actualCash - expectedCash,
      expectedQris,
      reportedQris: input.reportedQris,
      notes: input.notes.trim(),
      createdAt: new Date().toISOString(),
    };

    writeStore({
      ...store,
      shiftClosings: [closing, ...store.shiftClosings],
      auditLogs: [
        {
          id: makeId('aud'),
          branchId: input.branchId,
          barberId: input.barberId,
          actionType: 'shift_closed',
          ticketCode: null,
          reason:
            closing.variance === 0
              ? 'Tutup shift kas sesuai'
              : `Selisih kas tutup shift: ${closing.variance}`,
          meta: { expectedCash, actualCash: input.actualCash, variance: closing.variance },
          createdAt: closing.createdAt,
        },
        ...store.auditLogs,
      ],
    });
    return closing;
  }

  async createBranch(
    input: Pick<
      Branch,
      'code' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ): Promise<Branch> {
    const store = readStore();
    const code = input.code.trim().toUpperCase();
    if (store.branches.some((b) => b.code.toUpperCase() === code)) {
      throw new Error('Kode cabang udah dipake cabang lain, pakai kode lain ya.');
    }
    const created: Branch = {
      id: makeId('branch'),
      code,
      name: input.name.trim(),
      address: input.address.trim(),
      phone: input.phone.trim(),
      printerMode: input.printerMode,
      printerWidth: input.printerWidth,
      receiptFooter: input.receiptFooter.trim(),
      isActive: true,
    };
    writeStore({ ...store, branches: [...store.branches, created] });
    return created;
  }

  async updateBranch(
    branch: Pick<
      Branch,
      'id' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ): Promise<void> {
    const store = readStore();
    const branches = store.branches.map((item) =>
      item.id === branch.id ? { ...item, ...branch } : item,
    );
    writeStore({ ...store, branches });
  }

  async deleteBranch(branchId: string): Promise<void> {
    const store = readStore();
    if (store.branches.length <= 1) {
      throw new Error('Minimal harus ada 1 cabang aktif.');
    }
    const hasHistory =
      store.transactions.some((t) => t.branchId === branchId) ||
      store.shiftClosings.some((s) => s.branchId === branchId);
    if (hasHistory) {
      throw new Error(
        'Cabang ini udah punya riwayat transaksi, jadi nggak bisa dihapus biar data omzet aman.',
      );
    }
    writeStore({
      ...store,
      branches: store.branches.filter((b) => b.id !== branchId),
      barbers: store.barbers.filter((b) => b.branchId !== branchId),
      branchPrices: store.branchPrices.filter((bp) => bp.branchId !== branchId),
      tickets: store.tickets.filter((t) => t.branchId !== branchId),
      auditLogs: store.auditLogs.filter((a) => a.branchId !== branchId),
    });
  }

  async createBarber(input: { branchId: string; name: string; pinCode: string }): Promise<Barber> {
    const store = readStore();
    const duplicate = store.barbers.some(
      (b) => b.branchId === input.branchId && b.pinCode === input.pinCode,
    );
    if (duplicate) {
      throw new Error('PIN ini udah dipake kapster lain di cabang yang sama. Pakai 4 angka lain ya.');
    }
    const barber: Barber = {
      id: makeId('barber'),
      branchId: input.branchId,
      name: input.name.trim(),
      pinCode: input.pinCode,
      isActive: true,
    };
    writeStore({ ...store, barbers: [...store.barbers, barber] });
    return barber;
  }

  async updateBarber(input: {
    id: string;
    branchId: string;
    name: string;
    pinCode: string;
  }): Promise<Barber> {
    const store = readStore();
    const duplicate = store.barbers.some(
      (b) => b.id !== input.id && b.branchId === input.branchId && b.pinCode === input.pinCode,
    );
    if (duplicate) {
      throw new Error('PIN ini udah dipake kapster lain di cabang yang sama. Pakai 4 angka lain ya.');
    }
    let updated: Barber | null = null;
    const barbers = store.barbers.map((b) => {
      if (b.id !== input.id) return b;
      updated = {
        ...b,
        branchId: input.branchId,
        name: input.name.trim(),
        pinCode: input.pinCode,
      };
      return updated;
    });
    if (!updated) throw new Error('Kapster tidak ditemukan.');
    writeStore({ ...store, barbers });
    return updated;
  }

  async toggleBarberActive(barberId: string, isActive: boolean): Promise<void> {
    const store = readStore();
    const barbers = store.barbers.map((b) => (b.id === barberId ? { ...b, isActive } : b));
    writeStore({ ...store, barbers });
  }

  async deleteBarber(barberId: string): Promise<void> {
    const store = readStore();
    const hasHistory =
      store.transactions.some((t) => t.barberId === barberId) ||
      store.shiftClosings.some((s) => s.barberId === barberId);
    if (hasHistory) {
      throw new Error(
        'Kapster ini udah punya riwayat transaksi, jadi nggak bisa dihapus permanen biar data omzet aman. Pakai tombol Nonaktif aja ya.',
      );
    }

    const barbers = store.barbers.filter((b) => b.id !== barberId);
    const tickets = store.tickets.map((t) => ({
      ...t,
      requestedBarberId: t.requestedBarberId === barberId ? null : t.requestedBarberId,
      assignedBarberId: t.assignedBarberId === barberId ? null : t.assignedBarberId,
      cancelledByBarberId: t.cancelledByBarberId === barberId ? null : t.cancelledByBarberId,
    }));
    writeStore({ ...store, barbers, tickets });
  }

  async upsertService(input: {
    id?: string;
    name: string;
    defaultPrice: number;
    durationMinutes: number;
  }): Promise<Service> {
    const store = readStore();
    if (input.id) {
      let updatedService: Service | null = null;
      const services = store.services.map((s) => {
        if (s.id !== input.id) return s;
        updatedService = {
          ...s,
          name: input.name.trim(),
          defaultPrice: input.defaultPrice,
          durationMinutes: input.durationMinutes,
        };
        return updatedService;
      });
      writeStore({ ...store, services });
      if (!updatedService) throw new Error('Layanan tidak ditemukan.');
      return updatedService;
    }

    const created: Service = {
      id: makeId('srv'),
      name: input.name.trim(),
      defaultPrice: input.defaultPrice,
      durationMinutes: input.durationMinutes,
      isActive: true,
      sortOrder: store.services.length + 1,
    };
    writeStore({ ...store, services: [...store.services, created] });
    return created;
  }

  async toggleServiceActive(serviceId: string, isActive: boolean): Promise<void> {
    const store = readStore();
    const services = store.services.map((s) => (s.id === serviceId ? { ...s, isActive } : s));
    writeStore({ ...store, services });
  }

  async deleteService(serviceId: string): Promise<void> {
    const store = readStore();
    const services = store.services.filter((s) => s.id !== serviceId);
    const branchPrices = store.branchPrices.filter((bp) => bp.serviceId !== serviceId);
    writeStore({ ...store, services, branchPrices });
  }

  async setBranchPriceOverride(
    branchId: string,
    serviceId: string,
    price: number | null,
  ): Promise<void> {
    const store = readStore();
    const filtered = store.branchPrices.filter(
      (bp) => !(bp.branchId === branchId && bp.serviceId === serviceId),
    );
    const next =
      price === null
        ? filtered
        : [...filtered, { id: makeId('bp'), branchId, serviceId, price }];
    writeStore({ ...store, branchPrices: next });
  }

  async resetDemoData(): Promise<void> {
    writeStore(createDemoSnapshot());
  }

  subscribe(onChange: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) onChange();
    };
    const handleCustom = () => onChange();
    window.addEventListener('storage', handleStorage);
    window.addEventListener(UPDATE_EVENT, handleCustom);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(UPDATE_EVENT, handleCustom);
    };
  }
}
