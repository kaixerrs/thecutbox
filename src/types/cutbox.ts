export type PrinterMode = 'rawbt' | 'browser' | 'preview';
export type PrinterWidth = '58mm' | '80mm';
export type TicketStatus = 'waiting' | 'in_progress' | 'completed' | 'cancelled';
export type TicketSource = 'kiosk' | 'barber_walkin';
export type PaymentMethod = 'cash' | 'qris';
export type DataMode = 'supabase' | 'preview';
export type DateRangeKey = 'today' | '7d' | '30d' | 'all';

export interface Branch {
  id: string;
  code: string;
  name: string;
  address: string;
  phone: string;
  printerMode: PrinterMode;
  printerWidth: PrinterWidth;
  receiptFooter: string;
  isActive: boolean;
}

export interface Barber {
  id: string;
  branchId: string;
  name: string;
  pinCode: string;
  isActive: boolean;
}

export interface Service {
  id: string;
  name: string;
  defaultPrice: number;
  durationMinutes: number;
  isActive: boolean;
  sortOrder: number;
}

export interface BranchServicePrice {
  id: string;
  branchId: string;
  serviceId: string;
  price: number;
}

export interface QueueTicket {
  id: string;
  branchId: string;
  serviceDate: string;
  dailySeq: number;
  ticketCode: string;
  customerName: string;
  requestedBarberId: string | null;
  assignedBarberId: string | null;
  status: TicketStatus;
  source: TicketSource;
  cancelReason: string | null;
  cancelledByBarberId: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface TransactionItem {
  serviceId: string;
  serviceName: string;
  unitPrice: number;
  quantity: number;
}

export interface Transaction {
  id: string;
  branchId: string;
  ticketId: string | null;
  barberId: string;
  paymentMethod: PaymentMethod;
  qrisReference: string;
  totalAmount: number;
  items: TransactionItem[];
  createdAt: string;
}

export interface ShiftClosing {
  id: string;
  branchId: string;
  barberId: string;
  closingDate: string;
  expectedCash: number;
  actualCash: number;
  variance: number;
  expectedQris: number;
  reportedQris: number;
  notes: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  branchId: string;
  barberId: string | null;
  actionType: string;
  ticketCode: string | null;
  reason: string;
  meta: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface CutboxSnapshot {
  branches: Branch[];
  barbers: Barber[];
  services: Service[];
  branchPrices: BranchServicePrice[];
  tickets: QueueTicket[];
  transactions: Transaction[];
  shiftClosings: ShiftClosing[];
  auditLogs: AuditLog[];
}

export interface BranchSummary {
  branch: Branch;
  revenueCash: number;
  revenueQris: number;
  revenueTotal: number;
  completedCount: number;
  waitingCount: number;
  inProgressCount: number;
  cancelledCount: number;
  issuedTicketCount: number;
}

export interface BarberPerformance {
  barber: Barber;
  branchName: string;
  completedCount: number;
  cashTotal: number;
  qrisTotal: number;
  totalRevenue: number;
  cancelledCount: number;
}

export interface AnomalyAlert {
  id: string;
  severity: 'high' | 'warning';
  branchId: string;
  branchName: string;
  title: string;
  detail: string;
}
