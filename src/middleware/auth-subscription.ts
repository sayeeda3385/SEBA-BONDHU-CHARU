export const checkSubscription = (user: any) => {
  const now = new Date();
  if (user.isLegacy && now < user.expiryDate) return true;
  return user.plan === 'PAID';
};
