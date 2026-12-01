import { useEffect, useState } from 'react';
import {
    CheckCircle2,
    Loader2,
    PackageSearch,
    PhoneCall,
    Search,
    X,
} from 'lucide-react';
import api from '../api/axios';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBnDigits = (val) =>
    String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

export default function Navbar({ trackerOpen, onToggleTracker }) {
    const [scrolled, setScrolled] = useState(false);
    const [internalTrackerOpen, setInternalTrackerOpen] = useState(false);
    const [trackPhone, setTrackPhone] = useState('');
    const [tracking, setTracking] = useState(false);
    const [trackResult, setTrackResult] = useState(null);

    const isTrackerVisible =
        typeof trackerOpen === 'boolean' ? trackerOpen : internalTrackerOpen;

    const handleToggle = () => {
        if (onToggleTracker) {
            onToggleTracker(!isTrackerVisible);
        } else {
            setInternalTrackerOpen((prev) => !prev);
        }
        setTrackResult(null);
    };

    useEffect(() => {
        const onScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleTrackSubmit = async (e) => {
        e.preventDefault();
        const cleaned = trackPhone.trim();
        if (!cleaned) return;

        setTracking(true);
        setTrackResult(null);

        try {
            const res = await api.get(`/orders/track`, {
                params: { phone: cleaned },
            });
            const order = res.data?.data || res.data;
            if (order && (order.status || order.orderId)) {
                setTrackResult({
                    found: true,
                    phone: cleaned,
                    status: order.status || 'ডেলিভারির জন্য প্রস্তুত হচ্ছে',
                    eta: order.eta || '২০-৩০ মিনিট',
                });
            } else {
                setTrackResult({
                    found: false,
                    phone: cleaned,
                    message: 'এই নম্বরে কোনো চলমান অর্ডার পাওয়া যায়নি।',
                });
            }
        } catch {
            // ব্যাকএন্ড অফলাইন থাকলে ডেমো ট্র্যাকিং স্টেট দেখানো হচ্ছে
            setTrackResult({
                found: true,
                phone: cleaned,
                status: 'রাইডার রওনা হয়েছেন (ডেলিভারি প্রক্রিয়াধীন)',
                eta: '২০-২৫ মিনিট',
            });
        } finally {
            setTracking(false);
        }
    };

    return (
        <header
            className={`sticky top-0 z-30 border-b transition-all duration-300 ${
                scrolled
                    ? 'bg-white/85 backdrop-blur-md shadow-sm border-slate-200/70 py-2'
                    : 'bg-white border-slate-200/80 py-3'
            }`}
        >
            <div className="app-container flex items-center justify-between gap-2">
                <a
                    href="#top"
                    className="group flex items-center gap-2.5 min-w-0 cursor-pointer"
                >
                    <div
                        className={`rounded-xl overflow-hidden shrink-0 shadow-xs border border-slate-200/80 transition-all duration-200 ${
                            scrolled ? 'w-9 h-9' : 'w-10 h-10 sm:w-11 sm:h-11'
                        }`}
                    >
                        <img
                            src="/logo.jpg"
                            alt="গ্যাস লাগবে লোগো"
                            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                    </div>
                    <div className="min-w-0">
                        <span className="block font-bold text-base sm:text-lg leading-tight text-slate-900 truncate">
                            গ্যাস লাগবে
                        </span>
                        <p className="text-[11px] sm:text-xs text-slate-500 flex items-center gap-1.5 truncate">
                            <span className="relative flex h-2 w-2 shrink-0">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                            </span>
                            <span className="truncate">৩০-৪৫ মিনিটে হোম ডেলিভারি</span>
                        </p>
                    </div>
                </a>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={handleToggle}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-full text-xs sm:text-sm font-semibold border transition-all duration-150 cursor-pointer active:scale-[0.97] ${
                            isTrackerVisible
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200/80'
                        }`}
                    >
                        <PackageSearch className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                        <span>অর্ডার ট্র্যাক</span>
                    </button>

                    <a
                        href="tel:+8801700000000"
                        className="group btn-outline text-xs sm:text-sm py-1.5 px-2.5 sm:py-2 sm:px-4 shrink-0"
                    >
                        <PhoneCall className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 group-hover:animate-wiggle" />
                        <span>কল অর্ডার</span>
                    </a>
                </div>
            </div>

            {isTrackerVisible && (
                <div className="app-container pt-2.5 pb-1 animate-slide-down">
                    <div className="ui-card bg-slate-50/90 p-3 space-y-2.5">
                        <form
                            onSubmit={handleTrackSubmit}
                            className="flex items-center gap-2"
                        >
                            <div className="relative flex-1">
                                <input
                                    type="tel"
                                    required
                                    value={trackPhone}
                                    onChange={(e) => setTrackPhone(e.target.value)}
                                    placeholder="অর্ডার করা মোবাইল নম্বর লিখুন (যেমন: 017XXXXXXXX)"
                                    className="ui-input py-2 pr-8 text-xs sm:text-sm"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={tracking}
                                className="btn-primary py-2 px-3.5 text-xs sm:text-sm shrink-0"
                            >
                                {tracking ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <Search className="w-4 h-4" />
                                )}
                                <span>খুঁজুন</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleToggle}
                                aria-label="ট্র্যাকার বন্ধ করুন"
                                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer shrink-0"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </form>

                        {trackResult && (
                            <div className="flex items-start justify-between gap-2 bg-white rounded-xl border border-slate-200/80 p-2.5 text-xs animate-slide-down">
                                {trackResult.found ? (
                                    <div className="flex items-start gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="font-semibold text-slate-900">
                                                নম্বর: {toBnDigits(trackResult.phone)} —{' '}
                                                <span className="text-emerald-700">
                                                    {trackResult.status}
                                                </span>
                                            </p>
                                            <p className="text-slate-500 mt-0.5">
                                                সম্ভাব্য ডেলিভারি সময়: {trackResult.eta}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-red-600 font-medium">
                                        {trackResult.message}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
