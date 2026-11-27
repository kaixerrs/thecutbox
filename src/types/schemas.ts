import { z } from 'zod';

export const createTicketSchema = z.object({
  branchId: z.string().min(1, 'Pilih cabang terlebih dahulu.'),
  customerName: z.string().trim().max(40, 'Nama maksimal 40 karakter.').default(''),
  requestedBarberId: z.string().nullable().default(null),
  source: z.enum(['kiosk', 'barber_walkin']).default('kiosk'),
});

export const cancelTicketSchema = z.object({
  ticketId: z.string().min(1),
  barberId: z.string().min(1),
  reasonCategory: z.string().min(1, 'Pilih alasan pembatalan.'),
  note: z.string().trim().max(160, 'Catatan maksimal 160 karakter.').default(''),
});

export const completeCheckoutSchema = z.object({
  ticketId: z.string().min(1),
  branchId: z.string().min(1),
  barberId: z.string().min(1),
  paymentMethod: z.enum(['cash', 'qris']),
  qrisReference: z.string().trim().max(80).default(''),
  serviceIds: z.array(z.string().min(1)).min(1, 'Pilih minimal 1 layanan cukur.'),
});

export const blindClosingSchema = z.object({
  branchId: z.string().min(1),
  barberId: z.string().min(1),
  actualCash: z.number().int().min(0, 'Nominal cash fisik tidak boleh negatif.'),
  reportedQris: z.number().int().min(0, 'Nominal QRIS tidak boleh negatif.'),
  notes: z.string().trim().max(240).default(''),
});

export const createBranchSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{1,4}$/, 'Kode cabang 1-4 huruf/angka ya, contoh: D.'),
  name: z.string().trim().min(2, 'Nama cabang minimal 2 karakter.').max(60),
  address: z.string().trim().max(160).default(''),
  phone: z.string().trim().max(30).default(''),
  printerMode: z.enum(['rawbt', 'browser', 'preview']).default('preview'),
  printerWidth: z.enum(['58mm', '80mm']).default('58mm'),
  receiptFooter: z
    .string()
    .trim()
    .max(140)
    .default('Terima kasih sudah cukur di The Cutbox.'),
});

export const updateBranchSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2, 'Nama cabang minimal 2 karakter.').max(60),
  address: z.string().trim().max(160),
  phone: z.string().trim().max(30),
  printerMode: z.enum(['rawbt', 'browser', 'preview']),
  printerWidth: z.enum(['58mm', '80mm']),
  receiptFooter: z.string().trim().max(140),
});

export const createBarberSchema = z.object({
  branchId: z.string().min(1, 'Pilih cabang.'),
  name: z.string().trim().min(2, 'Nama kapster minimal 2 karakter.').max(50),
  pinCode: z.string().regex(/^\d{4}$/, 'PIN harus 4 digit angka.'),
});

export const updateBarberSchema = createBarberSchema.extend({
  id: z.string().min(1),
});

export const upsertServiceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, 'Nama layanan minimal 2 karakter.').max(60),
  defaultPrice: z.number().int().min(0, 'Harga tidak boleh negatif.'),
  durationMinutes: z.number().int().min(5).max(240),
});
