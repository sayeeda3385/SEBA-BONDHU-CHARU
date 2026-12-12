export const processManualPayment = (method: string, txId: string) => {
  console.log(`Payment received via ${method} with ID: ${txId}`);
  return { status: 'success', message: 'পেমেন্ট ভেরিফিকেশনের জন্য জমা দেওয়া হয়েছে।' };
};
