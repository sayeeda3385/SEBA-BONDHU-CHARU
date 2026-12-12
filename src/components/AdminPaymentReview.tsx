import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { SubscriptionPlan } from '../lib/types';

type Payment = {
  id: string; userId: string; method: 'bkash'|'nagad'|'rocket'; senderNumber: string;
  transactionId: string; amount: number; currency: 'BDT'; planCode: string;
  status: 'pending'|'approved'|'rejected'; submittedAt: string; reviewedAt?: string; reviewNote?: string;
};

const methodLabel: Record<Payment['method'], string> = { bkash: 'বিকাশ', nagad: 'নগদ', rocket: 'রকেট' };

export function AdminPaymentReview() {
  const [items, setItems] = useState<Payment[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [duration, setDuration] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try { const result = await api.getManualPayments(); setItems(result.items as Payment[]); }
    catch (e) { setError(e instanceof Error ? e.message : 'পেমেন্ট তালিকা লোড হয়নি।'); }
  }, []);

  useEffect(() => { void refresh(); void api.getSubscriptionPlans().then(r=>setPlans(r.items)).catch(()=>setPlans([])); }, [refresh]);

  async function review(item: Payment, decision: 'approved'|'rejected') {
    if (decision === 'approved' && (!Number.isInteger(Number(duration[item.id] || 30)) || Number(duration[item.id] || 30) < 1)) {
      setError('সাবস্ক্রিপশনের মেয়াদ সঠিকভাবে দিন।'); return;
    }
    setBusyId(item.id); setError(''); setNotice('');
    try {
      await api.reviewManualPayment(item.id, {
        decision,
        ...(decision === 'approved' ? { durationDays: Number(duration[item.id] || plans.find(p=>p.code===item.planCode)?.durationDays || 30) } : {}),
        reviewNote: notes[item.id] || '',
      });
      setNotice(decision === 'approved' ? 'পেমেন্ট অনুমোদিত এবং সাবস্ক্রিপশন মেয়াদ যুক্ত হয়েছে।' : 'পেমেন্ট বাতিল করা হয়েছে।');
      await refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'পেমেন্ট যাচাই ব্যর্থ হয়েছে।'); }
    finally { setBusyId(''); }
  }

  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-lg font-bold text-white">ম্যানুয়াল পেমেন্ট যাচাই</h2><p className="text-xs text-[#9CC0B1]">বিকাশ, নগদ ও রকেটের Transaction ID মিলিয়ে তারপর অনুমোদন করুন।</p></div>
      <button type="button" onClick={() => void refresh()} className="min-h-11 px-4 rounded-xl border border-[#39765D] text-sm text-[#D6EAE1] inline-flex items-center gap-2"><RefreshCw className="w-4 h-4"/> রিফ্রেশ</button>
    </div>
    {error && <p role="alert" className="p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-sm text-rose-200">{error}</p>}
    {notice && <p role="status" className="p-3 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-sm text-emerald-200">{notice}</p>}
    {items.length === 0 ? <div className="p-6 rounded-xl border border-[#235643] bg-[#0D261D] text-sm text-[#BBD6CB]">এখনো কোনো পেমেন্ট অনুরোধ নেই।</div> :
      <div className="space-y-3">{items.map(item => <article key={item.id} className="p-4 rounded-xl border border-[#235643] bg-[#0D261D] space-y-3">
        <div className="flex flex-wrap justify-between gap-2"><div className="font-bold text-white">{methodLabel[item.method]} · ৳{item.amount.toLocaleString('bn-BD')} · {item.planCode}</div><span className={item.status === 'pending' ? 'text-amber-300' : item.status === 'approved' ? 'text-emerald-300' : 'text-rose-300'}>{item.status === 'pending' ? 'অপেক্ষমাণ' : item.status === 'approved' ? 'অনুমোদিত' : 'বাতিল'}</span></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#BBD6CB]">
          <p>ব্যবহারকারী: <span className="text-white break-all">{item.userId}</span></p><p>প্রেরকের নম্বর: <span className="text-white">{item.senderNumber}</span></p>
          <p>Transaction ID: <span className="font-mono text-emerald-200">{item.transactionId}</span></p><p>জমার সময়: <span className="text-white">{new Date(item.submittedAt).toLocaleString('bn-BD')}</span></p>
        </div>
        {item.status === 'pending' && <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="text-xs text-[#BBD6CB]">অনুমোদিত মেয়াদ (দিন)<input type="number" min="1" max="3660" value={duration[item.id] ?? String(plans.find(p=>p.code===item.planCode)?.durationDays || 30)} onChange={e => setDuration(v => ({...v,[item.id]:e.target.value}))} className="mt-1 w-full rounded-lg bg-[#061812] border border-[#39765D] p-2 text-white"/></label>
            <label className="text-xs text-[#BBD6CB]">যাচাই নোট<input value={notes[item.id] || ''} onChange={e => setNotes(v => ({...v,[item.id]:e.target.value}))} placeholder="ঐচ্ছিক" className="mt-1 w-full rounded-lg bg-[#061812] border border-[#39765D] p-2 text-white"/></label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button disabled={busyId === item.id} onClick={() => void review(item,'approved')} className="min-h-11 px-4 rounded-lg bg-emerald-600 text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50"><CheckCircle2 className="w-4 h-4"/> অনুমোদন</button>
            <button disabled={busyId === item.id} onClick={() => void review(item,'rejected')} className="min-h-11 px-4 rounded-lg bg-rose-700 text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-50"><XCircle className="w-4 h-4"/> বাতিল</button>
          </div>
        </div>}
        {item.reviewNote && <p className="text-xs text-[#9CC0B1]">নোট: {item.reviewNote}</p>}
      </article>)}</div>}
  </section>;
}
