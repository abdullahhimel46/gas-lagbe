import { useEffect, useRef, useState } from 'react';
import {
    CheckCircle2,
    Clock,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
    Truck,
} from 'lucide-react';
import api from '../api/axios';
import { useUI } from '../context/UIContext';
import { getCylinders } from '../utils/demoStore';
import Navbar from '../components/Navbar';
import CylinderCard from '../components/CylinderCard';
import CheckoutModal from '../components/CheckoutModal';
import Footer from '../components/Footer';

const FALLBACK_CYLINDERS = [
    {
        id: 1,
        brand: 'Bashundhara',
        weightKg: 12,
        refillPrice: 1450,
        newPackagePrice: 2850,
        filledStock: 25,
    },
    {
        id: 2,
        brand: 'Omera',
        weightKg: 12,
        refillPrice: 1450,
        newPackagePrice: 2800,
        filledStock: 18,
    },
    {
        id: 3,
        brand: 'Jamuna',
        weightKg: 12,
        refillPrice: 1440,
        newPackagePrice: 2750,
        filledStock: 10,
    },
    {
        id: 4,
        brand: 'Bashundhara',
        weightKg: 35,
        refillPrice: 4100,
        newPackagePrice: 7500,
        filledStock: 5,
    },
];

const TRUST_BADGES = [
    {
        icon: Clock,
        iconClass: 'text-brand',
        title: 'দ্রুত ডেলিভারি',
        subtitle: '৩০-৪৫ মিনিটে পৌঁছে যাবে',
    },
    {
        icon: ShieldCheck,
        iconClass: 'text-emerald-600',
        title: 'সঠিক ওজন',
        subtitle: 'সিল করা নিরাপদ সিলিন্ডার',
    },
    {
        icon: CheckCircle2,
        iconClass: 'text-blue-600',
        title: 'ক্যাশ অন ডেলিভারি',
        subtitle: 'নগদ, bKash ও Nagad',
    },
];

export default function HomePage() {
    const ui = useUI();
    const [cylinders, setCylinders] = useState(() => getCylinders());
    const [loading, setLoading] = useState(false);
    const [localOrderType, setLocalOrderType] = useState('refill');
    const [selectedCylinder, setSelectedCylinder] = useState(null);

    const orderType = ui?.orderType ?? localOrderType;
    const setOrderType = ui?.setOrderType ?? setLocalOrderType;

    const catalogRef = useRef(null);

    useEffect(() => {
        let isMounted = true;

        const fetchCylinders = async () => {
            try {
                const res = await api.get('/cylinders');
                const items = Array.isArray(res.data?.data)
                    ? res.data.data
                    : Array.isArray(res.data)
                        ? res.data
                        : [];

                if (isMounted && items.length > 0) {
                    setCylinders(items);
                }
            } catch {
                // demoStore local data already loaded
            }
        };

        fetchCylinders();
        return () => {
            isMounted = false;
        };
    }, []);

    const handleSelectOrderTypeFromFooter = (type) => {
        setOrderType(type);
        catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleSelectB2B = () => {
        const commercialCylinder =
            cylinders.find((c) => c.weightKg >= 35 && c.filledStock > 0) ||
            cylinders[0];
        if (commercialCylinder) {
            setSelectedCylinder(commercialCylinder);
        } else {
            catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    return (
        <div id="top" className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 app-container w-full pt-5 space-y-6">
                {/* হিরো প্রোমো ব্যানার */}
                <section className="bg-orange-600 bg-linear-to-r from-orange-700 via-orange-600 to-amber-600 rounded-2xl p-5 sm:p-6 text-white shadow-md">
                    <div className="flex items-center justify-between gap-4">
                        <div className="space-y-2 max-w-[78%] sm:max-w-[72%]">
                            <span className="inline-flex items-center bg-white/20 text-white text-[11px] sm:text-xs font-semibold px-2.5 py-1 rounded-full">
                                ফ্রি সেফটি ও লিকেজ চেকআপ
                            </span>
                            <h1 className="text-xl sm:text-2xl font-bold leading-snug text-white">
                                রান্নার গ্যাস শেষ? ঘরে বসেই অর্ডার করুন!
                            </h1>
                            <p className="text-orange-50 text-xs sm:text-sm leading-relaxed">
                                সঠিক ওজন ও সরকারি নির্ধারিত মূল্যে সরাসরি গোডাউন থেকে ৩০-৪৫ মিনিটে হোম ডেলিভারি।
                            </p>
                        </div>
                        <div className="w-20 h-20 sm:w-28 sm:h-24 rounded-2xl overflow-hidden border-2 border-white/25 shadow-lg shrink-0 bg-slate-800">
                            <img
                                src="/logo.jpg"
                                alt="গ্যাস লাগবে লোগো"
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </div>
                </section>

                {/* অর্ডার টাইপ সেগমেন্টেড টগল */}
                <section id="cylinders" ref={catalogRef} className="ui-card p-1.5 scroll-mt-24">
                    <div className="grid grid-cols-2 gap-1.5">
                        <button
                            type="button"
                            onClick={() => setOrderType('refill')}
                            className={
                                orderType === 'refill'
                                    ? 'btn-primary w-full text-xs sm:text-sm py-2.5 px-3'
                                    : 'w-full py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center gap-2 cursor-pointer'
                            }
                        >
                            <RefreshCw className="w-4 h-4 shrink-0" />
                            <span>গ্যাস রিফিল (খালি সিলিন্ডার বদল)</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setOrderType('new_package')}
                            className={
                                orderType === 'new_package'
                                    ? 'btn-primary w-full text-xs sm:text-sm py-2.5 px-3'
                                    : 'w-full py-2.5 px-3 rounded-xl font-semibold text-xs sm:text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center gap-2 cursor-pointer'
                            }
                        >
                            <ShoppingBag className="w-4 h-4 shrink-0" />
                            <span>নতুন সিলিন্ডার প্যাকেজ</span>
                        </button>
                    </div>
                </section>

                {/* সিলিন্ডার ক্যাটালগ গ্রিড */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                            আপনার পছন্দের ব্র্যান্ড বাছাই করুন
                        </h2>
                        <span className="badge-brand">
                            {orderType === 'refill'
                                ? 'শুধু গ্যাসের দাম'
                                : 'সিলিন্ডার + গ্যাসের দাম'}
                        </span>
                    </div>

                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {[1, 2, 3, 4].map((skeleton) => (
                                <div key={skeleton} className="ui-card animate-pulse space-y-4">
                                    <div className="flex justify-between">
                                        <div className="space-y-2">
                                            <div className="h-5 w-14 bg-slate-200 rounded-md" />
                                            <div className="h-6 w-28 bg-slate-200 rounded-md" />
                                        </div>
                                        <div className="space-y-2 text-right">
                                            <div className="h-6 w-16 bg-slate-200 rounded-md ml-auto" />
                                            <div className="h-5 w-20 bg-slate-200 rounded-full ml-auto" />
                                        </div>
                                    </div>
                                    <div className="h-10 w-full bg-slate-200 rounded-xl" />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {cylinders.map((cylinder) => (
                                <CylinderCard
                                    key={cylinder.id}
                                    cylinder={cylinder}
                                    orderType={orderType}
                                    onSelect={(item) => {
                                        const target = `/cylinders/${item.id}`;
                                        if (ui?.navigate) ui.navigate(target);
                                        else window.location.href = target;
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </section>

                {/* ট্রাস্ট ব্যাজ সেকশন */}
                <section className="grid grid-cols-3 gap-2.5 pt-1">
                    {TRUST_BADGES.map(({ icon: Icon, iconClass, title, subtitle }) => (
                        <div
                            key={title}
                            className="ui-card p-3 text-center space-y-1 flex flex-col items-center justify-center"
                        >
                            <Icon className={`w-5 h-5 ${iconClass}`} />
                            <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                {title}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                                {subtitle}
                            </p>
                        </div>
                    ))}
                </section>
            </main>

            <Footer
                onSelectOrderType={handleSelectOrderTypeFromFooter}
                onSelectB2B={handleSelectB2B}
            />

            {selectedCylinder && (
                <CheckoutModal
                    cylinder={selectedCylinder}
                    orderType={orderType}
                    onClose={() => setSelectedCylinder(null)}
                    onOrderCreated={() => setCylinders(getCylinders())}
                />
            )}
        </div>
    );
}
