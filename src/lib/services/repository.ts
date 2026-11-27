import type {
  Barber,
  Branch,
  CutboxSnapshot,
  PaymentMethod,
  QueueTicket,
  Service,
  ShiftClosing,
  TicketSource,
  Transaction,
} from '@/types/cutbox';

export interface CreateTicketInput {
  branchId: string;
  customerName: string;
  requestedBarberId: string | null;
  source: TicketSource;
}

export interface CompleteCheckoutInput {
  ticketId: string;
  branchId: string;
  barberId: string;
  paymentMethod: PaymentMethod;
  qrisReference: string;
  serviceIds: string[];
}

export interface CancelTicketInput {
  ticketId: string;
  barberId: string;
  reason: string;
}

export interface SubmitBlindClosingInput {
  branchId: string;
  barberId: string;
  actualCash: number;
  reportedQris: number;
  notes: string;
}

export interface CutboxRepository {
  getSnapshot(): Promise<CutboxSnapshot>;
  createTicket(input: CreateTicketInput): Promise<QueueTicket>;
  startTicket(ticketId: string, barberId: string): Promise<QueueTicket>;
  completeCheckout(input: CompleteCheckoutInput): Promise<{ ticket: QueueTicket; transaction: Transaction }>;
  cancelTicket(input: CancelTicketInput): Promise<QueueTicket>;
  submitBlindClosing(input: SubmitBlindClosingInput): Promise<ShiftClosing>;
  createBranch(
    branch: Pick<Branch, 'code' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'>,
  ): Promise<Branch>;
  updateBranch(branch: Pick<Branch, 'id' | 'name' | 'address' | 'phone' | 'printerMode' | 'printerWidth' | 'receiptFooter'>): Promise<void>;
  deleteBranch(branchId: string): Promise<void>;
  createBarber(input: { branchId: string; name: string; pinCode: string }): Promise<Barber>;
  updateBarber(input: { id: string; branchId: string; name: string; pinCode: string }): Promise<Barber>;
  toggleBarberActive(barberId: string, isActive: boolean): Promise<void>;
  deleteBarber(barberId: string): Promise<void>;
  upsertService(input: { id?: string; name: string; defaultPrice: number; durationMinutes: number }): Promise<Service>;
  toggleServiceActive(serviceId: string, isActive: boolean): Promise<void>;
  deleteService(serviceId: string): Promise<void>;
  setBranchPriceOverride(branchId: string, serviceId: string, price: number | null): Promise<void>;
  resetDemoData?(): Promise<void>;
  subscribe(onChange: () => void): () => void;
}
