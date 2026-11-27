import type {
  AuditLog,
  Barber,
  Branch,
  BranchServicePrice,
  CutboxSnapshot,
  QueueTicket,
  Service,
  ShiftClosing,
  Transaction,
  TransactionItem,
} from '@/types/cutbox';
import { getSupabaseClient } from '@/lib/supabase/client';
import type {
  CancelTicketInput,
  CompleteCheckoutInput,
  CreateTicketInput,
  CutboxRepository,
  SubmitBlindClosingInput,
} from '@/lib/services/repository';
import { getEffectiveServicePrice, getTodayDateKey } from '@/lib/utils/format';

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapBranch(row: any): Branch {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    address: row.address ?? '',
    phone: row.phone ?? '',
    printerMode: row.printer_mode ?? 'preview',
    printerWidth: row.printer_width ?? '58mm',
    receiptFooter: row.receipt_footer ?? '',
    isActive: Boolean(row.is_active),
  };
}

function mapBarber(row: any): Barber {
  return {
    id: row.id,
    branchId: row.branch_id,
    name: row.name,
    pinCode: row.pin_code,
    isActive: Boolean(row.is_active),
  };
}

function mapService(row: any): Service {
  return {
    id: row.id,
    name: row.name,
    defaultPrice: Number(row.default_price),
    durationMinutes: Number(row.duration_minutes),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapBranchPrice(row: any): BranchServicePrice {
  return {
    id: row.id,
    branchId: row.branch_id,
    serviceId: row.service_id,
    price: Number(row.price),
  };
}

function mapTicket(row: any): QueueTicket {
  return {
    id: row.id,
    branchId: row.branch_id,
    serviceDate: row.service_date,
    dailySeq: Number(row.daily_seq),
    ticketCode: row.ticket_code,
    customerName: row.customer_name ?? '',
    requestedBarberId: row.requested_barber_id ?? null,
    assignedBarberId: row.assigned_barber_id ?? null,
    status: row.status,
    source: row.source,
    cancelReason: row.cancel_reason ?? null,
    cancelledByBarberId: row.cancelled_by_barber_id ?? null,
    createdAt: row.created_at,
    startedAt: row.started_at ?? null,
    completedAt: row.completed_at ?? null,
  };
}

function mapTransaction(row: any): Transaction {
  return {
    id: row.id,
    branchId: row.branch_id,
    ticketId: row.ticket_id ?? null,
    barberId: row.barber_id,
    paymentMethod: row.payment_method,
    qrisReference: row.qris_reference ?? '',
    totalAmount: Number(row.total_amount),
    items: (row.items ?? []) as TransactionItem[],
    createdAt: row.created_at,
  };
}

function mapClosing(row: any): ShiftClosing {
  return {
    id: row.id,
    branchId: row.branch_id,
    barberId: row.barber_id,
    closingDate: row.closing_date,
    expectedCash: Number(row.expected_cash),
    actualCash: Number(row.actual_cash),
    variance: Number(row.variance),
    expectedQris: Number(row.expected_qris),
    reportedQris: Number(row.reported_qris),
    notes: row.notes ?? '',
    createdAt: row.created_at,
  };
}

function mapAudit(row: any): AuditLog {
  return {
    id: row.id,
    branchId: row.branch_id,
    barberId: row.barber_id ?? null,
    actionType: row.action_type,
    ticketCode: row.ticket_code ?? null,
    reason: row.reason ?? '',
    meta: row.meta ?? {},
    createdAt: row.created_at,
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function requireClient() {
  const client = getSupabaseClient();
  if (!client) throw new Error('Konfigurasi Supabase belum tersedia.');
  return client;
}

export class SupabaseCutboxRepository implements CutboxRepository {
  async getSnapshot(): Promise<CutboxSnapshot> {
    const db = requireClient();
    const [bRes, barRes, srvRes, bpRes, tktRes, txRes, clsRes, audRes] = await Promise.all([
      db.from('branches').select('*').order('code'),
      db.from('barbers').select('*').order('name'),
      db.from('services').select('*').order('sort_order'),
      db.from('branch_service_prices').select('*'),
      db.from('queue_tickets').select('*').order('created_at', { ascending: false }).limit(500),
      db.from('transactions').select('*').order('created_at', { ascending: false }).limit(500),
      db.from('shift_closings').select('*').order('created_at', { ascending: false }).limit(100),
      db.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200),
    ]);

    const firstError =
      bRes.error ||
      barRes.error ||
      srvRes.error ||
      bpRes.error ||
      tktRes.error ||
      txRes.error ||
      clsRes.error ||
      audRes.error;
    if (firstError) {
      if (
        firstError.code === 'PGRST205' ||
        firstError.message.includes('does not exist') ||
        firstError.message.includes('schema cache')
      ) {
        throw new Error(
          'Data cabang belum siap dimuat. Silakan muat ulang beberapa saat lagi.',
        );
      }
      throw new Error(firstError.message);
    }

    return {
      branches: (bRes.data ?? []).map(mapBranch),
      barbers: (barRes.data ?? []).map(mapBarber),
      services: (srvRes.data ?? []).map(mapService),
      branchPrices: (bpRes.data ?? []).map(mapBranchPrice),
      tickets: [...(tktRes.data ?? [])].reverse().map(mapTicket),
      transactions: (txRes.data ?? []).map(mapTransaction),
      shiftClosings: (clsRes.data ?? []).map(mapClosing),
      auditLogs: (audRes.data ?? []).map(mapAudit),
    };
  }

  async createTicket(input: CreateTicketInput): Promise<QueueTicket> {
    const db = requireClient();
    const { data, error } = await db.rpc('create_next_queue_ticket', {
      p_branch_id: input.branchId,
      p_customer_name: input.customerName.trim(),
      p_requested_barber_id: input.requestedBarberId,
      p_source: input.source,
    });
    if (error || !data) throw new Error(error?.message ?? 'Gagal membuat tiket antrian.');

    const ticket = mapTicket(data);
    if (input.source === 'barber_walkin') {
      await db.from('audit_logs').insert({
        branch_id: input.branchId,
        barber_id: input.requestedBarberId,
        action_type: 'walkin_ticket_created',
        ticket_code: ticket.ticketCode,
        reason: 'Tiket walk-in dibuat dari Mode Kapster',
      });
    }
    return ticket;
  }

  async startTicket(ticketId: string, barberId: string): Promise<QueueTicket> {
    const db = requireClient();
    const { data, error } = await db
      .from('queue_tickets')
      .update({
        status: 'in_progress',
        assigned_barber_id: barberId,
        started_at: new Date().toISOString(),
      })
      .eq('id', ticketId)
      .eq('status', 'waiting')
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Antrian ini udah mulai dikerjain atau dibatalin.');
    return mapTicket(data);
  }

  async completeCheckout(
    input: CompleteCheckoutInput,
  ): Promise<{ ticket: QueueTicket; transaction: Transaction }> {
    const db = requireClient();
    const [srvRes, bpRes] = await Promise.all([
      db.from('services').select('*').in('id', input.serviceIds),
      db.from('branch_service_prices').select('*').eq('branch_id', input.branchId),
    ]);
    if (srvRes.error) throw new Error(srvRes.error.message);

    const services = (srvRes.data ?? []).map(mapService);
    const overrides = (bpRes.data ?? []).map(mapBranchPrice);

    const items: TransactionItem[] = input.serviceIds.map((serviceId) => {
      const service = services.find((s) => s.id === serviceId);
      if (!service) throw new Error('Layanan tidak ditemukan.');
      return {
        serviceId: service.id,
        serviceName: service.name,
        unitPrice: getEffectiveServicePrice(service, input.branchId, overrides),
        quantity: 1,
      };
    });

    const totalAmount = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const now = new Date().toISOString();

    const { data: tktData, error: tktError } = await db
      .from('queue_tickets')
      .update({
        status: 'completed',
        assigned_barber_id: input.barberId,
        completed_at: now,
      })
      .eq('id', input.ticketId)
      .in('status', ['waiting', 'in_progress'])
      .select()
      .maybeSingle();
    if (tktError) throw new Error(tktError.message);
    if (!tktData) throw new Error('Tiket ini udah selesai atau dibatalin.');

    const { data: txData, error: txError } = await db
      .from('transactions')
      .insert({
        branch_id: input.branchId,
        ticket_id: input.ticketId,
        barber_id: input.barberId,
        payment_method: input.paymentMethod,
        qris_reference: input.qrisReference.trim(),
        total_amount: totalAmount,
        items,
      })
      .select()
      .single();
    if (txError || !txData) {
      await db
        .from('queue_tickets')
        .update({ status: 'in_progress', completed_at: null })
        .eq('id', input.ticketId);
      throw new Error(txError?.message ?? 'Gagal menyimpan pembayaran.');
    }

    return { ticket: mapTicket(tktData), transaction: mapTransaction(txData) };
  }

  async cancelTicket(input: CancelTicketInput): Promise<QueueTicket> {
    const db = requireClient();
    const { data, error } = await db
      .from('queue_tickets')
      .update({
        status: 'cancelled',
        cancel_reason: input.reason,
        cancelled_by_barber_id: input.barberId,
        completed_at: new Date().toISOString(),
      })
      .eq('id', input.ticketId)
      .in('status', ['waiting', 'in_progress'])
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Tiket ini udah selesai atau udah dibatalin.');

    const ticket = mapTicket(data);
    await db.from('audit_logs').insert({
      branch_id: ticket.branchId,
      barber_id: input.barberId,
      action_type: 'ticket_cancelled',
      ticket_code: ticket.ticketCode,
      reason: input.reason,
    });
    return ticket;
  }

  async submitBlindClosing(input: SubmitBlindClosingInput): Promise<ShiftClosing> {
    const db = requireClient();
    const today = getTodayDateKey();
    const { data: txRows, error: txErr } = await db
      .from('transactions')
      .select('payment_method, total_amount, created_at')
      .eq('branch_id', input.branchId)
      .gte('created_at', `${today}T00:00:00+07:00`);
    if (txErr) throw new Error(txErr.message);

    const todayTx = (txRows ?? []).filter(
      (tx) => getTodayDateKey(new Date(tx.created_at)) === today,
    );
    const expectedCash = todayTx
      .filter((tx) => tx.payment_method === 'cash')
      .reduce((sum, tx) => sum + Number(tx.total_amount), 0);
    const expectedQris = todayTx
      .filter((tx) => tx.payment_method === 'qris')
      .reduce((sum, tx) => sum + Number(tx.total_amount), 0);

    const { data, error } = await db
      .from('shift_closings')
      .insert({
        branch_id: input.branchId,
        barber_id: input.barberId,
        closing_date: today,
        expected_cash: expectedCash,
        actual_cash: input.actualCash,
        expected_qris: expectedQris,
        reported_qris: input.reportedQris,
        notes: input.notes.trim(),
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Gagal menyimpan tutup shift.');

    const closing = mapClosing(data);
    await db.from('audit_logs').insert({
      branch_id: input.branchId,
      barber_id: input.barberId,
      action_type: 'shift_closed',
      reason:
        closing.variance === 0
          ? 'Tutup shift kas sesuai'
          : `Selisih kas tutup shift: ${closing.variance}`,
      meta: { expectedCash, actualCash: input.actualCash, variance: closing.variance },
    });
    return closing;
  }

  async createBranch(
    input: Pick<
      Branch,
      'code' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ): Promise<Branch> {
    const db = requireClient();
    const { data, error } = await db
      .from('branches')
      .insert({
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        address: input.address.trim(),
        phone: input.phone.trim(),
        printer_mode: input.printerMode,
        printer_width: input.printerWidth,
        receipt_footer: input.receiptFooter.trim(),
      })
      .select()
      .single();
    if (error || !data) {
      if (error?.code === '23505') {
        throw new Error('Kode cabang udah dipake cabang lain, pakai kode lain ya.');
      }
      throw new Error(error?.message ?? 'Gagal nambah cabang.');
    }
    return mapBranch(data);
  }

  async updateBranch(
    branch: Pick<
      Branch,
      'id' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'
    >,
  ): Promise<void> {
    const db = requireClient();
    const { error } = await db
      .from('branches')
      .update({
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
        printer_mode: branch.printerMode,
        printer_width: branch.printerWidth,
        receipt_footer: branch.receiptFooter,
      })
      .eq('id', branch.id);
    if (error) throw new Error(error.message);
  }

  async deleteBranch(branchId: string): Promise<void> {
    const db = requireClient();
    const { count: branchCount, error: countErr } = await db
      .from('branches')
      .select('*', { count: 'exact', head: true });
    if (countErr) throw new Error(countErr.message);
    if ((branchCount ?? 0) <= 1) {
      throw new Error('Minimal harus ada 1 cabang aktif.');
    }

    const [{ count: txCount }, { count: closingCount }] = await Promise.all([
      db.from('transactions').select('*', { count: 'exact', head: true }).eq('branch_id', branchId),
      db.from('shift_closings').select('*', { count: 'exact', head: true }).eq('branch_id', branchId),
    ]);
    if ((txCount ?? 0) > 0 || (closingCount ?? 0) > 0) {
      throw new Error(
        'Cabang ini udah punya riwayat transaksi, jadi nggak bisa dihapus biar data omzet aman.',
      );
    }

    const { error } = await db.from('branches').delete().eq('id', branchId);
    if (error) {
      if (error.code === '23503') {
        throw new Error(
          'Cabang ini udah punya riwayat transaksi, jadi nggak bisa dihapus biar data omzet aman.',
        );
      }
      throw new Error(error.message);
    }
  }

  async createBarber(input: { branchId: string; name: string; pinCode: string }): Promise<Barber> {
    const db = requireClient();
    const { data: existing, error: checkErr } = await db
      .from('barbers')
      .select('id')
      .eq('branch_id', input.branchId)
      .eq('pin_code', input.pinCode)
      .limit(1);
    if (checkErr) throw new Error(checkErr.message);
    if (existing && existing.length > 0) {
      throw new Error('PIN ini udah dipake kapster lain di cabang yang sama. Pakai 4 angka lain ya.');
    }

    const { data, error } = await db
      .from('barbers')
      .insert({
        branch_id: input.branchId,
        name: input.name.trim(),
        pin_code: input.pinCode,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Gagal menambah kapster.');
    return mapBarber(data);
  }

  async updateBarber(input: {
    id: string;
    branchId: string;
    name: string;
    pinCode: string;
  }): Promise<Barber> {
    const db = requireClient();
    const { data: existing, error: checkErr } = await db
      .from('barbers')
      .select('id')
      .eq('branch_id', input.branchId)
      .eq('pin_code', input.pinCode)
      .neq('id', input.id)
      .limit(1);
    if (checkErr) throw new Error(checkErr.message);
    if (existing && existing.length > 0) {
      throw new Error('PIN ini udah dipake kapster lain di cabang yang sama. Pakai 4 angka lain ya.');
    }

    const { data, error } = await db
      .from('barbers')
      .update({
        branch_id: input.branchId,
        name: input.name.trim(),
        pin_code: input.pinCode,
      })
      .eq('id', input.id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Gagal update data kapster.');
    return mapBarber(data);
  }

  async toggleBarberActive(barberId: string, isActive: boolean): Promise<void> {
    const db = requireClient();
    const { error } = await db.from('barbers').update({ is_active: isActive }).eq('id', barberId);
    if (error) throw new Error(error.message);
  }

  async deleteBarber(barberId: string): Promise<void> {
    const db = requireClient();
    const { error } = await db.from('barbers').delete().eq('id', barberId);
    if (error) {
      if (error.code === '23503') {
        throw new Error(
          'Kapster ini udah punya riwayat transaksi, jadi nggak bisa dihapus permanen biar data omzet aman. Pakai tombol Nonaktif aja ya.',
        );
      }
      throw new Error(error.message);
    }
  }

  async upsertService(input: {
    id?: string;
    name: string;
    defaultPrice: number;
    durationMinutes: number;
  }): Promise<Service> {
    const db = requireClient();
    if (input.id) {
      const { data, error } = await db
        .from('services')
        .update({
          name: input.name.trim(),
          default_price: input.defaultPrice,
          duration_minutes: input.durationMinutes,
        })
        .eq('id', input.id)
        .select()
        .single();
      if (error || !data) throw new Error(error?.message ?? 'Gagal memperbarui layanan.');
      return mapService(data);
    }

    const { data, error } = await db
      .from('services')
      .insert({
        name: input.name.trim(),
        default_price: input.defaultPrice,
        duration_minutes: input.durationMinutes,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Gagal menambah layanan.');
    return mapService(data);
  }

  async toggleServiceActive(serviceId: string, isActive: boolean): Promise<void> {
    const db = requireClient();
    const { error } = await db.from('services').update({ is_active: isActive }).eq('id', serviceId);
    if (error) throw new Error(error.message);
  }

  async deleteService(serviceId: string): Promise<void> {
    const db = requireClient();
    const { error } = await db.from('services').delete().eq('id', serviceId);
    if (error) throw new Error(error.message);
  }

  async setBranchPriceOverride(
    branchId: string,
    serviceId: string,
    price: number | null,
  ): Promise<void> {
    const db = requireClient();
    if (price === null) {
      const { error } = await db
        .from('branch_service_prices')
        .delete()
        .eq('branch_id', branchId)
        .eq('service_id', serviceId);
      if (error) throw new Error(error.message);
      return;
    }

    const { error } = await db
      .from('branch_service_prices')
      .upsert({ branch_id: branchId, service_id: serviceId, price }, { onConflict: 'branch_id,service_id' });
    if (error) throw new Error(error.message);
  }

  subscribe(onChange: () => void): () => void {
    const db = getSupabaseClient();
    if (!db) return () => {};
    const channel = db
      .channel('cutbox-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_tickets' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shift_closings' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'audit_logs' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branches' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'barbers' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, onChange)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branch_service_prices' }, onChange)
      .subscribe();

    return () => {
      void db.removeChannel(channel);
    };
  }
}
