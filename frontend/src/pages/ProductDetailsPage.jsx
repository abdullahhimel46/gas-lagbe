import { useEffect, useState } from 'react';
import {
    ArrowLeft,
    CheckCircle2,
    Flame,
    ShieldCheck,
    ShoppingCart,
    Truck,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import { getCylinders, toBnDigits } from '../utils/demoStore';
import Navbar from '../components/Navbar';
import CylinderCard from '../components/CylinderCard';
import CheckoutModal from '../components/CheckoutModal';
import Footer from '../components/Footer';

export default function ProductDetailsPage({ cylinderId, onNavigate }) {
    const auth = useAuth();
    const ui = useUI();
    const [cylinders, setCylinders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [orderType, setOrderType] = useState(ui?.orderType || 'refill');
    const [checkoutOpen, setCheckoutOpen] = useState(false);

    useEffect(() => {
        let active = true;
        const load = async () => {
            setLoading(true);
            try {
                const res = await api.get('/cylinders');
                const list = res.data?.data || res.data || [];
                if (active) {
                    setCylinders(list.length > 0 ? list : getCylinders());
                }
            } catch {
                if (active) setCylinders(getCylinders());
            } finally {
                if (active) setLoading(false);
            }
        };
        load();
        return () => {
            active = false;
        };
    }, [cylinderId]);

    const cylinder = cylinders.find((c) => String(c.id) === String(cylinderId));
    const similarCylinders = cylinders
        .filter((c) => String(c.id) !== String(cylinderId))
        .slice(0, 3);

    const handleOrderClick = () => {
        if (!cylinder || cylinder.filledStock <= 0) return;
        if (!auth?.isAuthenticated) {
            const target = `/login?redirect=${encodeURIComponent(`/cylinders/${cylinder.id}`)}`;
            if (onNavigate) onNavigate(target);
            else window.location.href = target;
            return;
        }
        setCheckoutOpen(true);
    };

    const handleSelectSimilar = (item) => {
        const target = `/cylinders/${item.id}`;
        if (onNavigate) onNavigate(target);
        else window.location.href = target;
    };

    const isOutOfStock = !cylinder || cylinder.filledStock <= 0;
    const activePrice = cylinder
        ? orderType === 'refill'
            ? cylinder.refillPrice
            : cylinder.newPackagePrice
        : 0;

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
            <Navbar />

            <main className="flex-1 app-container py-6 sm:py-10 space-y-10">
                <div>
                    <a
                        href="/"
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-brand transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>সব সিলিন্ডারে ফিরে যান</span>
                    </a>
                </div>

                {loading ? (
                    <div className="ui-card animate-pulse h-64" />
                ) : !cylinder ? (
                    <div className="ui-card text-center py-12 space-y-4">
                        <p className="text-lg font-bold text-slate-800 dark:text-white">
                            সিলিন্ডারটি পাওয়া যায়নি
                        </p>
                        <a href="/" className="btn-primary inline-flex">
                            হোম পেজে ফিরে যান
                        </a>
                    </div>
                ) : (
                    <section className="ui-card grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-start">
                        <div className="rounded-2xl bg-gradient-to-br from-orange-50 to-amber-50 dark:from-slate-800 dark:to-slate-900 border border-orange-100 dark:border-slate-700 p-8 flex flex-col items-center justify-center text-center min-h-[260px]">
                            <div className="w-20 h-20 rounded-2xl bg-brand/10 text-brand flex items-center justify-center mb-4">
                                <Flame className="w-10 h-10" />
                            </div>
                            <span className="badge-brand">
                                {toBnDigits(cylinder.weightKg)} কেজি এলপিজি
                            </span>
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-3">
                                {cylinder.brand}
                            </h1>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                                ভালভ সাইজ: {cylinder.valveSize === '20mm' ? '২০ মিমি' : '২২ মিমি (স্ট্যান্ডার্ড)'}
                            </p>
                        </div>

                        <div className="space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                {isOutOfStock ? (
                                    <span className="badge-danger">স্টক শেষ</span>
                                ) : (
                                    <span className="badge-success">
                                        স্টকে আছে ({toBnDigits(cylinder.filledStock)}টি)
                                    </span>
                                )}
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    ক্যাশ অন ডেলিভারি (COD)
                                </span>
                            </div>

                            <div>
                                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                                    অর্ডারের ধরন নির্বাচন করুন
                                </p>
                                <div className="grid grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setOrderType('refill')}
                                        className={`p-3 rounded-xl border text-left transition-all ${
                                            orderType === 'refill'
                                                ? 'border-brand bg-orange-50/70 dark:bg-orange-950/30 ring-1 ring-brand'
                                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                                            গ্যাস রিফিল
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                            খালি সিলিন্ডার বদল
                                        </p>
                                        <p className="text-sm font-extrabold text-brand mt-1">
                                            ৳{toBnDigits(cylinder.refillPrice.toLocaleString('en-US'))}
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setOrderType('new_package')}
                                        className={`p-3 rounded-xl border text-left transition-all ${
                                            orderType === 'new_package'
                                                ? 'border-brand bg-orange-50/70 dark:bg-orange-950/30 ring-1 ring-brand'
                                                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300'
                                        }`}
                                    >
                                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                                            নতুন প্যাকেজ
                                        </p>
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                            সিলিন্ডার + গ্যাসসহ
                                        </p>
                                        <p className="text-sm font-extrabold text-brand mt-1">
                                            ৳{toBnDigits(cylinder.newPackagePrice.toLocaleString('en-US'))}
                                        </p>
                                    </button>
                                </div>
                            </div>

                            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                                <div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                        একক মূল্য
                                    </p>
                                    <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
                                        ৳{toBnDigits(activePrice.toLocaleString('en-US'))}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    disabled={isOutOfStock}
                                    onClick={handleOrderClick}
                                    className="btn-primary px-6 py-3.5 text-sm sm:text-base"
                                >
                                    <ShoppingCart className="w-4 h-4" />
                                    <span>
                                        {isOutOfStock
                                            ? 'স্টক নেই'
                                            : auth?.isAuthenticated
                                              ? 'অর্ডার করুন'
                                              : 'লগইন করে অর্ডার করুন'}
                                    </span>
                                </button>
                            </div>

                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs text-slate-600 dark:text-slate-300">
                                <li className="flex items-center gap-1.5">
                                    <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>৪৫ মিনিটে দ্রুত হোম ডেলিভারি</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>ফ্রি সেফটি ও লিকেজ চেকআপ</span>
                                </li>
                                <li className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>অরিজিনাল সিল ও সঠিক ওজন</span>
                                </li>
                            </ul>
                        </div>
                    </section>
                )}

                {similarCylinders.length > 0 && (
                    <section className="space-y-4">
                        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                            আরও জনপ্রিয় সিলিন্ডার
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                            {similarCylinders.map((item) => (
                                <CylinderCard
                                    key={item.id}
                                    cylinder={item}
                                    orderType={orderType}
                                    onSelect={handleSelectSimilar}
                                />
                            ))}
                        </div>
                    </section>
                )}
            </main>

            <Footer />

            {checkoutOpen && cylinder && (
                <CheckoutModal
                    cylinder={cylinder}
                    orderType={orderType}
                    onClose={() => setCheckoutOpen(false)}
                />
            )}
        </div>
    );
}
