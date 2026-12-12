import { useCallback, useEffect, useState } from 'react';
import { CreditCard, RefreshCw, Send } from 'lucide-react';
import { api } from '../lib/api';
import type { SubscriptionPlan } from '../lib/types';

type Payment = {
  id: string;
  method: 'bkash' | 'nagad' | 'rocket';
  senderNumber: string;
  transactionId: string;
  amount: number;
  planCode: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  reviewedAt?: string;
  reviewNote?: string;
};

type Subscription = { planCode: string; expiresAt: string } | null;

const methods = [
  { value: 'bkash', label: 'বিকাশ' },
  { value: 'nagad', label: 'নগদ' },
  { value: 'rocket', label: 'রকেট' },
] as const;

const statusLabel = {
  pending: 'যাচাই অপেক্ষমাণ',
  approved: 'অনুমোদিত',
  rejected: 'বাতিল',
} as const;

export function PaymentWorkspace() {
  const [method, setMethod] = useState<'bkash' | 'nagad' | 'rocket'>('bkash');
  const [senderNumber, setSenderNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [amount, setAmount] = useState('');
  const [planCode, setPlanCode] = useState('BASIC_30D');
  const [items, setItems] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [subscription, setSubscription] = useState<Subscription>(null);
  const [active, setActive] = useState(false);
  const [subscriptionEnabled, setSubscriptionEnabled] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      const [payments, current, catalog] = await Promise.all([api.getManualPayments(), api.getMySubscription(), api.getSubscriptionPlans()]);
      setItems(payments.items as Payment[]);
      setPlans(catalog.items.filter((plan) => plan.active && plan.priceBdt > 0));
      if (!planCode || !catalog.items.some((plan) => plan.code === planCode && plan.active && plan.priceBdt > 0)) { const firstPaid = catalog.items.find((plan) => plan.active && plan.priceBdt > 0); if (firstPaid) { setPlanCode(firstPaid.code); setAmount(String(firstPaid.priceBdt)); } }
      setSubscription(current.subscription);
      setActive(current.active);
      setSubscriptionEnabled(current.subscriptionEnabled !== false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'পেমেন্টের তথ্য লোড করা যায়নি।');
    }
  }, [planCode]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api.submitManualPayment({
        method,
        senderNumber: senderNumber.trim(),
        transactionId: transactionId.trim(),
        amount: Number(amount),
        planCode: planCode.trim().toUpperCase(),
      });
      setNotice(`পেমেন্ট অনুরোধ জমা হয়েছে। রেফারেন্স: ${result.item.id}`);
      setSenderNumber('');
      setTransactionId('');
      setAmount('');
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'পেমেন্ট অনুরোধ জমা হয়নি।');
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-5">
    <section className="rounded-2xl border border-[#1E4A3A] bg-[#0D261D] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-white"><CreditCard className="h-5 w-5 text-[#6EE7B7]"/> সাবস্ক্রিপশন ও পেমেন্ট</h3>
          <p className="mt-1 text-xs text-[#9CC0B1]">বিকাশ, নগদ অথবা রকেটের মাধ্যমে পাঠানো পেমেন্টের Transaction ID জমা দিন।</p>
        </div>
        <button type="button" onClick={() => void refresh()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#39765D] px-3 text-xs text-[#D6EAE1]"><RefreshCw className="h-4 w-4"/> রিফ্রেশ</button>
      </div>
      <div className="rounded-xl border border-[#235643] bg-[#081D16] p-4">
        <div className="text-xs text-[#9CC0B1]">বর্তমান সাবস্ক্রিপশন</div>
        {subscription ? <>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <strong className="text-white">{subscription.planCode}</strong>
            <span className={active ? 'text-xs font-semibold text-emerald-300' : 'text-xs font-semibold text-amber-300'}>{active ? 'সক্রিয়' : 'মেয়াদ শেষ'}</span>
          </div>
          <p className="mt-1 text-xs text-[#BBD6CB]">মেয়াদ শেষ: {new Date(subscription.expiresAt).toLocaleString('bn-BD')}</p>
        </> : <p className="mt-1 text-sm text-[#BBD6CB]">এখনো কোনো সাবস্ক্রিপশন সক্রিয় করা হয়নি।</p>}
      </div>
      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-xs leading-relaxed text-amber-100">
        পেমেন্ট করার আগে কর্তৃপক্ষের কাছ থেকে নিশ্চিত করা অফিসিয়াল মার্চেন্ট/পার্সোনাল নম্বর ব্যবহার করুন। এই ফর্মে পেমেন্টের তথ্য জমা হবে; টাকা স্বয়ংক্রিয়ভাবে কাটা বা যাচাই হবে না। Admin Transaction ID যাচাই করে অনুমোদন করবেন।
      </div>
      {!subscriptionEnabled && <div role="status" className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-3 text-sm text-rose-200">অ্যাডমিন সাময়িকভাবে নতুন সাবস্ক্রিপশন ও পেমেন্ট অনুরোধ বন্ধ রেখেছেন। আপনার আগে থেকে সক্রিয় সাবস্ক্রিপশন মেয়াদ শেষ হওয়া পর্যন্ত বহাল থাকবে।</div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">{plans.map(plan => <article key={plan.code} className={`rounded-xl border p-3 ${plan.popular ? 'border-emerald-400 bg-emerald-950/20' : 'border-[#235643] bg-[#081D16]'}`}><div className="flex justify-between gap-2"><b className="text-white text-sm">{plan.nameBn}</b>{plan.popular && <span className="text-[10px] text-emerald-300">জনপ্রিয়</span>}</div><div className="mt-1 text-xl font-bold text-white">৳{plan.priceBdt.toLocaleString('bn-BD')} <span className="text-xs font-normal text-[#9CC0B1]">/ {plan.durationDays} দিন</span></div><p className="text-[10px] text-amber-200">{plan.priceIsEstimate ? 'আনুমানিক মূল্য' : 'নির্ধারিত মূল্য'}</p><p className="mt-1 text-xs text-[#BBD6CB]">{plan.descriptionBn}</p><button type="button" onClick={()=>{setPlanCode(plan.code);setAmount(String(plan.priceBdt));}} className={`mt-3 min-h-9 w-full rounded-lg text-xs font-bold ${planCode===plan.code?'bg-emerald-600 text-white':'border border-[#39765D] text-[#D6EAE1]'}`}>{planCode===plan.code?'নির্বাচিত':'এই প্যাকেজ নিন'}</button></article>)}</div>
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold text-[#C7DFD4]">পেমেন্ট মাধ্যম
          <select value={method} onChange={e => setMethod(e.target.value as typeof method)} className="mt-1 min-h-11 w-full rounded-xl border border-[#235643] bg-[#081D16] px-3 text-sm text-white">
            {methods.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </label>
        <label className="text-xs font-semibold text-[#C7DFD4]">নির্বাচিত প্যাকেজ
          <select required value={planCode} onChange={e=>{const plan=plans.find(p=>p.code===e.target.value);setPlanCode(e.target.value);if(plan)setAmount(String(plan.priceBdt));}} className="mt-1 min-h-11 w-full rounded-xl border border-[#235643] bg-[#081D16] px-3 text-sm text-white">{plans.map(p=><option key={p.code} value={p.code}>{p.nameBn} · ৳{p.priceBdt} / {p.durationDays} দিন</option>)}</select>
        </label>
        <label className="text-xs font-semibold text-[#C7DFD4]">যে নম্বর থেকে টাকা পাঠিয়েছেন
          <input required type="tel" inputMode="tel" maxLength={17} value={senderNumber} onChange={e => setSenderNumber(e.target.value)} placeholder="01XXXXXXXXX" className="mt-1 min-h-11 w-full rounded-xl border border-[#235643] bg-[#081D16] px-3 text-sm text-white"/>
        </label>
        <label className="text-xs font-semibold text-[#C7DFD4]">Transaction ID
          <input required minLength={6} maxLength={40} value={transactionId} onChange={e => setTransactionId(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))} placeholder="TXN123456" className="mt-1 min-h-11 w-full rounded-xl border border-[#235643] bg-[#081D16] px-3 text-sm font-mono text-white"/>
        </label>
        <label className="text-xs font-semibold text-[#C7DFD4] sm:col-span-2">পরিশোধিত পরিমাণ (টাকা)
          <input required readOnly type="number" min="1" max="1000000" step="1" value={amount} placeholder="প্যাকেজ নির্বাচন করুন" className="mt-1 min-h-11 w-full rounded-xl border border-[#235643] bg-[#081D16] px-3 text-sm text-white"/>
        </label>
        <button type="submit" disabled={busy || !subscriptionEnabled || plans.length === 0 || !planCode || !amount} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white disabled:opacity-50 sm:col-span-2"><Send className="h-4 w-4"/>{busy ? 'জমা হচ্ছে…' : subscriptionEnabled ? 'পেমেন্ট তথ্য জমা দিন' : 'পেমেন্ট অনুরোধ বন্ধ'}</button>
      </form>
      {error && <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 p-3 text-sm text-emerald-200">{notice}</p>}
    </section>
    <section className="rounded-2xl border border-[#1E4A3A] bg-[#0D261D] p-5 space-y-3">
      <h3 className="font-bold text-white">আমার পেমেন্ট ইতিহাস</h3>
      {items.length === 0 ? <p className="py-5 text-center text-sm text-[#9CC0B1]">এখনো কোনো পেমেন্ট অনুরোধ জমা দেওয়া হয়নি।</p> :
        <div className="space-y-2">{items.map(item => <article key={item.id} className="rounded-xl border border-[#235643] bg-[#081D16] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-sm text-white">{methods.find(m => m.value === item.method)?.label} · ৳{item.amount.toLocaleString('bn-BD')}</strong>
            <span className={item.status === 'approved' ? 'text-xs text-emerald-300' : item.status === 'rejected' ? 'text-xs text-rose-300' : 'text-xs text-amber-300'}>{statusLabel[item.status]}</span>
          </div>
          <div className="mt-1 break-all text-xs text-[#BBD6CB]">প্যাকেজ: {item.planCode} · Transaction ID: {item.transactionId}</div>
          <div className="mt-1 text-[11px] text-[#8BB3A3]">জমা: {new Date(item.submittedAt).toLocaleString('bn-BD')}{item.reviewedAt ? ` · যাচাই: ${new Date(item.reviewedAt).toLocaleString('bn-BD')}` : ''}</div>
          {item.reviewNote && <p className="mt-1 text-xs text-[#BBD6CB]">Admin নোট: {item.reviewNote}</p>}
        </article>)}</div>}
    </section>
  </div>;
}
