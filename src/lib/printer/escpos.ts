import type { Branch, PrinterWidth, QueueTicket, Transaction } from '@/types/cutbox';
import { formatDateTimeId, formatRupiah } from '@/lib/utils/format';

const ESC = 0x1b;
const GS = 0x1d;

function getLineWidth(width: PrinterWidth): number {
  return width === '80mm' ? 48 : 32;
}

function padColumns(left: string, right: string, width: number): string {
  const safeLeft = left.slice(0, Math.max(1, width - right.length - 1));
  const spaces = Math.max(1, width - safeLeft.length - right.length);
  return `${safeLeft}${' '.repeat(spaces)}${right}`;
}

function toAsciiBytes(text: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    bytes.push(code <= 127 ? code : 63);
  }
  return bytes;
}

function bytesToBase64(bytes: number[]): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

class EscPosBuilder {
  private buffer: number[] = [ESC, 0x40]; // ESC @ resets printer state before each job.

  align(mode: 'left' | 'center' | 'right'): this {
    const code = mode === 'center' ? 1 : mode === 'right' ? 2 : 0;
    this.buffer.push(ESC, 0x61, code);
    return this;
  }

  bold(on: boolean): this {
    this.buffer.push(ESC, 0x45, on ? 1 : 0);
    return this;
  }

  textSize(scale: 1 | 2): this {
    // GS ! selects character height/width multiplier (0x11 = 2x2).
    this.buffer.push(GS, 0x21, scale === 2 ? 0x11 : 0x00);
    return this;
  }

  line(text = ''): this {
    this.buffer.push(...toAsciiBytes(text), 0x0a);
    return this;
  }

  divider(width: number): this {
    return this.line('-'.repeat(width));
  }

  feedAndCut(lines = 3): this {
    this.buffer.push(ESC, 0x64, lines, GS, 0x56, 0x42, 0x00);
    return this;
  }

  toBase64(): string {
    return bytesToBase64(this.buffer);
  }
}

export interface QueuePrintPayload {
  branch: Branch;
  ticket: QueueTicket;
  barberLabel: string;
  aheadCount: number;
}

export interface ReceiptPrintPayload {
  branch: Branch;
  transaction: Transaction;
  barberName: string;
  ticketCode: string | null;
}

export function buildQueueTicketEscPos(payload: QueuePrintPayload): string {
  const width = getLineWidth(payload.branch.printerWidth);
  const b = new EscPosBuilder();

  b.align('center')
    .bold(true)
    .line('THE CUTBOX')
    .bold(false)
    .line(payload.branch.name)
    .divider(width)
    .line('NOMOR ANTRIAN')
    .textSize(2)
    .bold(true)
    .line(payload.ticket.ticketCode)
    .bold(false)
    .textSize(1)
    .divider(width)
    .align('left')
    .line(padColumns('Waktu', formatDateTimeId(payload.ticket.createdAt), width))
    .line(padColumns('Kapster', payload.barberLabel, width))
    .line(padColumns('Antrian di depan', `${payload.aheadCount} orang`, width));

  if (payload.ticket.customerName) {
    b.line(padColumns('Pelanggan', payload.ticket.customerName, width));
  }

  b.divider(width)
    .align('center')
    .line('Simpan tiket ini sampai giliran')
    .line('dipanggil oleh kapster.')
    .feedAndCut(4);

  return b.toBase64();
}

export function buildReceiptEscPos(payload: ReceiptPrintPayload): string {
  const width = getLineWidth(payload.branch.printerWidth);
  const b = new EscPosBuilder();

  b.align('center')
    .bold(true)
    .line('THE CUTBOX')
    .bold(false)
    .line(payload.branch.name);

  if (payload.branch.address) {
    b.line(payload.branch.address.slice(0, width));
  }

  b.divider(width)
    .align('left')
    .line(padColumns('Waktu', formatDateTimeId(payload.transaction.createdAt), width))
    .line(padColumns('Kapster', payload.barberName, width));

  if (payload.ticketCode) {
    b.line(padColumns('No. Tiket', payload.ticketCode, width));
  }

  b.divider(width);
  for (const item of payload.transaction.items) {
    const subtotal = formatRupiah(item.unitPrice * item.quantity);
    b.line(padColumns(item.serviceName, subtotal, width));
  }

  b.divider(width)
    .bold(true)
    .line(padColumns('TOTAL', formatRupiah(payload.transaction.totalAmount), width))
    .bold(false)
    .line(padColumns('Bayar', payload.transaction.paymentMethod.toUpperCase(), width));

  if (payload.transaction.paymentMethod === 'qris' && payload.transaction.qrisReference) {
    b.line(padColumns('Ref QRIS', payload.transaction.qrisReference, width));
  }

  b.divider(width)
    .align('center')
    .line(payload.branch.receiptFooter.slice(0, width))
    .feedAndCut(4);

  return b.toBase64();
}
