import crypto from 'node:crypto';
export type ManualPaymentMethod = 'bkash' | 'nagad' | 'rocket';
export type ManualPaymentStatus = 'pending' | 'approved' | 'rejected';
export interface ManualPaymentRequest {
  id: string; userId: string; method: ManualPaymentMethod; senderNumber: string;
  transactionId: string; amount: number; currency: 'BDT'; planCode: string;
  status: ManualPaymentStatus; submittedAt: string; reviewedAt?: string;
  reviewedBy?: string; reviewNote?: string;
}
export function createManualPaymentRequest(input: Omit<ManualPaymentRequest, 'id'|'currency'|'status'|'submittedAt'|'reviewedAt'|'reviewedBy'|'reviewNote'>, existing: ManualPaymentRequest[] = []): ManualPaymentRequest {
  if (!input.userId || !['bkash','nagad','rocket'].includes(input.method)) throw new Error('Invalid user or payment method.');
  const senderNumber = input.senderNumber.replace(/[\s-]/g, '');
  if (!/^(\+?8801[3-9]\d{8}|01[3-9]\d{8})$/.test(senderNumber)) throw new Error('Invalid Bangladesh sender number.');
  const transactionId = input.transactionId.trim().toUpperCase();
  if (!/^[A-Z0-9-]{6,40}$/.test(transactionId)) throw new Error('Invalid transaction ID.');
  if (!Number.isSafeInteger(input.amount) || input.amount < 1 || input.amount > 1000000) throw new Error('Invalid BDT amount.');
  if (!/^[A-Z0-9_-]{2,32}$/.test(input.planCode)) throw new Error('Invalid plan code.');
  if (existing.some(x => x.method === input.method && x.transactionId === transactionId)) throw new Error('Transaction ID already submitted.');
  return { ...input, senderNumber, transactionId, id: 'pay-' + crypto.randomUUID(), currency: 'BDT', status: 'pending', submittedAt: new Date().toISOString() };
}
export function reviewManualPayment(request: ManualPaymentRequest, decision: 'approved'|'rejected', reviewerId: string, note = ''): ManualPaymentRequest {
  if (request.status !== 'pending' || !reviewerId) throw new Error('Only pending requests can be reviewed by an authenticated reviewer.');
  return { ...request, status: decision, reviewedAt: new Date().toISOString(), reviewedBy: reviewerId, reviewNote: note.trim().slice(0,500) };
}
export function calculateSubscriptionExpiry(current: string|Date|null|undefined, durationDays: number, now = new Date()): string {
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 3660) throw new Error('Invalid subscription duration.');
  const old = current ? new Date(current).getTime() : 0;
  return new Date(Math.max(now.getTime(), Number.isFinite(old) ? old : 0) + durationDays*86400000).toISOString();
}
