export interface Subscription {
  userId: string;
  plan: 'FREE' | 'PAID';
  expiryDate: Date;
  isLegacy: boolean;
}
