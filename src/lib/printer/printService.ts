import type { PrinterMode } from '@/types/cutbox';
import {
  buildQueueTicketEscPos,
  buildReceiptEscPos,
  type QueuePrintPayload,
  type ReceiptPrintPayload,
} from '@/lib/printer/escpos';

export type PrintResult =
  | { status: 'sent_rawbt' }
  | { status: 'sent_browser' }
  | { status: 'preview_only' };

function triggerRawBtIntent(base64EscPos: string): void {
  const link = document.createElement('a');
  link.href = `rawbt:base64,${base64EscPos}`;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function dispatchQueuePrint(
  payload: QueuePrintPayload,
  overrideMode?: PrinterMode,
): PrintResult {
  const mode = overrideMode ?? payload.branch.printerMode;
  if (mode === 'rawbt') {
    triggerRawBtIntent(buildQueueTicketEscPos(payload));
    return { status: 'sent_rawbt' };
  }
  if (mode === 'browser') {
    window.print();
    return { status: 'sent_browser' };
  }
  return { status: 'preview_only' };
}

export function dispatchReceiptPrint(
  payload: ReceiptPrintPayload,
  overrideMode?: PrinterMode,
): PrintResult {
  const mode = overrideMode ?? payload.branch.printerMode;
  if (mode === 'rawbt') {
    triggerRawBtIntent(buildReceiptEscPos(payload));
    return { status: 'sent_rawbt' };
  }
  if (mode === 'browser') {
    window.print();
    return { status: 'sent_browser' };
  }
  return { status: 'preview_only' };
}
