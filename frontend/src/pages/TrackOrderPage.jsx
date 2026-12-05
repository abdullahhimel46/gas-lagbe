import { useState } from 'react';
import {
    CheckCircle2,
    Clock,
    MapPin,
    PackageSearch,
    Phone,
    Search,
    Truck,
    User,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../api/axios';
import { findOrder, ORDER_STATUS_META, toBnDigits } from '../utils/demoStore';

const STEPS = [
    { key: 'pending', label: 'অর্ডার গৃহীত', icon: Clock },
    { key: 'on_the_way', label: 'রাইডার পথে আছেন', icon: Truck },
    { key: 'delivered', label: 'ডেলিভারি সম্পন্ন', icon: CheckCircle2 },
];

function normalizeTrackedOrder(item) {
    if (!item) return null;
    const firstItem = Array.isArray(item.items) && item.items.length > 0 ? item.items[0] : null;
    const quantity = Number(item.quantity ?? firstItem?.quantity ?? 1) || 1;
    const totalPrice = Number(
        item.totalPrice ??
            item.totalAmount ??
            (firstItem ? Number(firstItem.unitPrice || 0) * quantity : 0)
    );

    return {
        ...item,
        orderCode: item.orderCode || item.trackingCode || (item.id ? `GL-${item.id}` : ''),
        brand: item.brand || firstItem?.brand || '',
        weightKg: item.weightKg ?? firstItem?.weightKg ?? '',
        quantity,
        totalPrice,
        address: item.address || item.deliveryAddress || '',
        assignedRider: item.assignedRider || item.riderName || '',
    };
}

export default function TrackOrderPage() {
    const [query, setQuery] = useState('');
    const [result, setResult] = useState(undefined);
    const [searching, setSearching] = useState(false);

    const runSearch = async (value) => {
        const cleaned = value.trim();
        if (!cleaned) return;
        setSearching(true);
        try {
            const res = await api.get('/orders/track', { params: { phone: cleaned } });
            const raw = res.data?.data || res.data?.orders?.[0] || null;
            if (raw) {
                setResult(normalizeTrackedOrder(raw));
                return;
            }
            setResult(findOrder(cleaned));
        } catch {
            setResult(findOrder(cleaned));
        } finally {
            setSearching(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        runSearch(query);
    };

    const activeStepIndex = result
        ? result.status === 'assigned'
            ? 1
            : STEPS.findIndex((s) => s.key === result.status)
        : -1;

    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 app-container w-full py-8 space-y-6">
                <section className="ui-card p-5 sm:p-6 space-y-4">
                    <div className="space-y-1">
                        <span className="badge-brand">লাইভ অর্ডার ট্র্যাকার</span>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                            আপনার অর্ডারের অবস্থা জানুন
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            অর্ডার কোড (যেমন: GL-1001) অথবা অর্ডার করা মোবাইল নম্বর দিয়ে খুঁজুন।
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                required
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="GL-1001 অথবা 01711223344"
                                className="ui-input pl-10"
                            />
                        </div>
                        <button type="submit" disabled={searching} className="btn-primary text-sm shrink-0 disabled:opacity-60">
                            <PackageSearch className="w-4 h-4" />
                            <span>{searching ? 'খোঁজা হচ্ছে...' : 'অর্ডার খুঁজুন'}</span>
                        </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-slate-500 dark:text-slate-400">ডেমো কোড:</span>
                        {['GL-1001', 'GL-1002', 'GL-1003'].map((code) => (
                            <button
                                key={code}
                                type="button"
                                onClick={() => {
                                    setQuery(code);
                                    runSearch(code);
                                }}
                                className="badge-brand cursor-pointer hover:opacity-80 transition"
                            >
                                {code}
                            </button>
                        ))}
                    </div>
                </section>

                {result === null && (
                    <section className="ui-card text-center py-8 space-y-2">
                        <PackageSearch className="w-10 h-10 text-slate-400 mx-auto" />
                        <h2 className="font-bold text-base text-slate-900 dark:text-white">
                            কোনো অর্ডার পাওয়া যায়নি
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            অনুগ্রহ করে সঠিক অর্ডার কোড বা মোবাইল নম্বর যাচাই করে আবার চেষ্টা করুন।
                        </p>
                    </section>
                )}

                {result && (
                    <section className="ui-card p-5 sm:p-6 space-y-5 animate-slide-up">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">অর্ডার কোড</p>
                                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                                    {result.orderCode}
                                </h2>
                            </div>
                            <span className={ORDER_STATUS_META[result.status]?.badgeClass || 'badge-brand'}>
                                {ORDER_STATUS_META[result.status]?.label || result.status}
                            </span>
                        </div>

                        {/* ৩-ধাপের প্রগ্রেস */}
                        <div className="grid grid-cols-3 gap-2">
                            {STEPS.map((step, idx) => {
                                const Icon = step.icon;
                                const isActive = idx <= activeStepIndex;
                                return (
                                    <div
                                        key={step.key}
                                        className={`p-3 rounded-xl border text-center space-y-1.5 transition ${
                                            isActive
                                                ? 'bg-brand-soft dark:bg-orange-950/40 border-orange-200 dark:border-orange-800/70 text-brand dark:text-orange-400'
                                                : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/70 dark:border-slate-800 text-slate-400'
                                        }`}
                                    >
                                        <Icon className="w-5 h-5 mx-auto" />
                                        <p className="text-[11px] sm:text-xs font-bold leading-tight">
                                            {step.label}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl">
                            <p className="flex items-center gap-2">
                                <User className="w-4 h-4 text-brand shrink-0" />
                                <span>গ্রাহক: <strong className="text-slate-900 dark:text-white">{result.customerName}</strong></span>
                            </p>
                            <p className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-brand shrink-0" />
                                <span>মোবাইল: <strong className="text-slate-900 dark:text-white">{result.customerPhone}</strong></span>
                            </p>
                            <p className="flex items-start gap-2 sm:col-span-2">
                                <MapPin className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                                <span>ঠিকানা: <strong className="text-slate-900 dark:text-white">{result.address}</strong></span>
                            </p>
                            <p>
                                আইটেম: <strong className="text-slate-900 dark:text-white">{result.brand} ({toBnDigits(result.weightKg)} কেজি) × {toBnDigits(result.quantity)}টি</strong>
                            </p>
                            <p>
                                সর্বমোট বিল: <strong className="text-brand dark:text-orange-400">৳{toBnDigits(result.totalPrice.toLocaleString('en-US'))}</strong>
                            </p>
                            <p className="sm:col-span-2">
                                অ্যাসাইনকৃত রাইডার:{' '}
                                <strong className="text-slate-900 dark:text-white">
                                    {result.assignedRider || 'এখনো নির্ধারিত হয়নি'}
                                </strong>
                            </p>
                        </div>
                    </section>
                )}
            </main>

            <Footer />
        </div>
    );
}
