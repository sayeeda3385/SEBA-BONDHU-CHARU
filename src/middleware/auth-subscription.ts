export interface SubscriptionAccessRecord {
  isLegacy?: boolean;
  plan?: 'FREE' | 'PAID';
  expiryDate?: Date | string | null;
}

/** Legacy and paid access are both bounded by a valid, future expiry date. */
export const checkSubscription = (user: SubscriptionAccessRecord | null | undefined): boolean => {
  if (!user || !user.expiryDate) return false;
  const expiryTime = user.expiryDate instanceof Date
    ? user.expiryDate.getTime()
    : Date.parse(user.expiryDate);
  if (!Number.isFinite(expiryTime) || expiryTime <= Date.now()) return false;
  return user.isLegacy === true || user.plan === 'PAID';
};
