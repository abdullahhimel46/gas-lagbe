import { useState } from 'react';
import {
    AlertTriangle,
    ChevronDown,
    Home,
    PackageSearch,
    PhoneCall,
    ShieldAlert,
    ShieldCheck,
    X,
} from 'lucide-react';

const SAFETY_TIPS = [
    'সাথে সাথে সিলিন্ডারের রেগুলেটর নব বন্ধ (অফ) করুন।',
    'ঘরের কোনো ইলেকট্রিক সুইচ, লাইট, ফ্যান বা দেশলাই জ্বালাবেন না।',
    'অতিরিক্ত বাতাস চলাচলের জন্য ঘরের সব দরজা ও জানালা খুলে দিন।',
    'গন্ধ না কমা পর্যন্ত খোলা জায়গায় অপেক্ষা করুন এবং জরুরি হেল্পলাইনে কল করুন।',
];

export default function Footer({
    onOpenTracker,
    onSelectOrderType,
    onSelectB2B,
}) {
    const [activeTab, setActiveTab] = useState('home');
    const [safetyDrawerOpen, setSafetyDrawerOpen] = useState(false);
    const [faqOpen, setFaqOpen] = useState(false);

    const currentHour = new Date().getHours();
    const isRegularService = currentHour >= 8 && currentHour < 23;

    const handleGoHome = () => {
        setActiveTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleTrackOrder = () => {
        setActiveTab('track');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        if (onOpenTracker) {
            onOpenTracker();
        }
    };

    const handleOpenSafety = () => {
        setActiveTab('safety');
        setSafetyDrawerOpen(true);
    };

    return (
        <>
            {/* ডেস্কটপ ও পেজ বটম ডার্ক স্লেট ফুটার */}
            <footer className="bg-slate-900 text-slate-300 pt-10 pb-24 md:pb-10 mt-10 border-t border-slate-800">
                <div className="app-container space-y-7">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-6">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2.5">
                                <div className="w-11 h-11 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                                    <img
                                        src="/logo.jpg"
                                        alt="গ্যাস লাগবে লোগো"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <span className="text-xl font-bold text-white">
                                    গ্যাস লাগবে
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-400 max-w-md">
                                অনুমোদিত ডিলারের মাধ্যমে সঠিক ওজন ও সরকারি নির্ধারিত মূল্যে নিরাপদ এলপিজি সিলিন্ডার হোম ডেলিভারি।
                            </p>
                        </div>

                        {/* লাইভ সার্ভিস স্ট্যাটাস ব্যাজ */}
                        <div className="inline-flex items-center gap-2 self-start sm:self-center bg-slate-800/90 border border-slate-700/80 px-3.5 py-2 rounded-full text-xs font-semibold">
                            {isRegularService ? (
                                <>
                                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                                    </span>
                                    <span className="text-emerald-300">
                                        সার্ভিস চালু আছে (সকাল ৮টা - রাত ১১টা)
                                    </span>
                                </>
                            ) : (
                                <>
                                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                                    </span>
                                    <span className="text-amber-300">
                                        জরুরি নাইট সার্ভিস
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    {/* ইন্টার‍্যাক্টিভ সেফটি অ্যাকর্ডিয়ন + কুইক লিংকস */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                        <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl overflow-hidden">
                            <button
                                type="button"
                                onClick={() => setFaqOpen((prev) => !prev)}
                                className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-slate-800 transition cursor-pointer"
                            >
                                <span className="flex items-center gap-2.5 text-sm font-semibold text-white">
                                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                                    <span>গ্যাসের গন্ধ পেলে কী করবেন? (জরুরি হেল্পলাইন)</span>
                                </span>
                                <ChevronDown
                                    className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                                        faqOpen ? 'rotate-180' : ''
                                    }`}
                                />
                            </button>

                            {faqOpen && (
                                <div className="px-4 pb-4 space-y-3 border-t border-slate-700/60 pt-3 animate-slide-down">
                                    <ul className="space-y-1.5 text-xs text-slate-300">
                                        {SAFETY_TIPS.map((tip, idx) => (
                                            <li key={idx} className="flex items-start gap-2">
                                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                                                <span>{tip}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    <a
                                        href="tel:+8801700000000"
                                        className="btn-primary w-full py-2 text-xs"
                                    >
                                        <PhoneCall className="w-3.5 h-3.5" />
                                        <span>জরুরি হেল্পলাইন: ০১৭০০-০০০০০০</span>
                                    </a>
                                </div>
                            )}
                        </div>

                        <div className="space-y-3">
                            <h4 className="text-sm font-bold text-white">
                                দ্রুত লিংকসমূহ
                            </h4>
                            <ul className="space-y-2.5 text-sm">
                                <li>
                                    <button
                                        type="button"
                                        onClick={() => onSelectOrderType?.('refill')}
                                        className="relative inline-block pb-0.5 text-slate-300 hover:text-white transition cursor-pointer after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-brand after:transition-all after:duration-200 hover:after:w-full"
                                    >
                                        রিফিল সিলিন্ডার
                                    </button>
                                </li>
                                <li>
                                    <button
                                        type="button"
                                        onClick={() => onSelectOrderType?.('new_package')}
                                        className="relative inline-block pb-0.5 text-slate-300 hover:text-white transition cursor-pointer after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-brand after:transition-all after:duration-200 hover:after:w-full"
                                    >
                                        নতুন প্যাকেজ
                                    </button>
                                </li>
                                <li>
                                    <button
                                        type="button"
                                        onClick={() => onSelectB2B?.()}
                                        className="relative inline-block pb-0.5 text-slate-300 hover:text-white transition cursor-pointer after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-brand after:transition-all after:duration-200 hover:after:w-full"
                                    >
                                        হোটেল/রেস্টুরেন্ট B2B অর্ডার
                                    </button>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div className="border-t border-slate-800 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
                        <p>© ২০২৬ গ্যাস লাগবে। সর্বস্বত্ব সংরক্ষিত।</p>
                        <p>পেমেন্ট: ক্যাশ অন ডেলিভারি, bKash ও Nagad</p>
                    </div>
                </div>
            </footer>

            {/* মোবাইল ফিক্সড বটম অ্যাপ ডক */}
            <nav
                aria-label="মোবাইল নেভিগেশন"
                className="fixed bottom-0 inset-x-0 z-40 bg-white/90 backdrop-blur-lg border-t border-slate-200/80 md:hidden shadow-[0_-4px_18px_rgba(15,23,42,0.06)]"
            >
                <div className="grid grid-cols-4 h-16 max-w-lg mx-auto">
                    <button
                        type="button"
                        onClick={handleGoHome}
                        className={`flex flex-col items-center justify-center gap-1 transition active:scale-90 cursor-pointer ${
                            activeTab === 'home' ? 'text-brand' : 'text-slate-500'
                        }`}
                    >
                        <Home className="w-5 h-5" />
                        <span className="text-[11px] font-semibold leading-none">
                            হোম
                        </span>
                        <span
                            className={`w-1.5 h-1.5 rounded-full bg-brand transition-all duration-200 ${
                                activeTab === 'home'
                                    ? 'opacity-100 scale-100'
                                    : 'opacity-0 scale-0'
                            }`}
                        />
                    </button>

                    <button
                        type="button"
                        onClick={handleTrackOrder}
                        className={`flex flex-col items-center justify-center gap-1 transition active:scale-90 cursor-pointer ${
                            activeTab === 'track' ? 'text-brand' : 'text-slate-500'
                        }`}
                    >
                        <PackageSearch className="w-5 h-5" />
                        <span className="text-[11px] font-semibold leading-none">
                            ট্র্যাক অর্ডার
                        </span>
                        <span
                            className={`w-1.5 h-1.5 rounded-full bg-brand transition-all duration-200 ${
                                activeTab === 'track'
                                    ? 'opacity-100 scale-100'
                                    : 'opacity-0 scale-0'
                            }`}
                        />
                    </button>

                    <button
                        type="button"
                        onClick={handleOpenSafety}
                        className={`flex flex-col items-center justify-center gap-1 transition active:scale-90 cursor-pointer ${
                            activeTab === 'safety' ? 'text-brand' : 'text-slate-500'
                        }`}
                    >
                        <ShieldAlert className="w-5 h-5" />
                        <span className="text-[11px] font-semibold leading-none">
                            নিরাপত্তা গাইড
                        </span>
                        <span
                            className={`w-1.5 h-1.5 rounded-full bg-brand transition-all duration-200 ${
                                activeTab === 'safety'
                                    ? 'opacity-100 scale-100'
                                    : 'opacity-0 scale-0'
                            }`}
                        />
                    </button>

                    <a
                        href="tel:+8801700000000"
                        onClick={() => setActiveTab('call')}
                        className={`flex flex-col items-center justify-center gap-1 transition active:scale-90 ${
                            activeTab === 'call' ? 'text-brand' : 'text-slate-500'
                        }`}
                    >
                        <PhoneCall className="w-5 h-5" />
                        <span className="text-[11px] font-semibold leading-none">
                            কল করুন
                        </span>
                        <span
                            className={`w-1.5 h-1.5 rounded-full bg-brand transition-all duration-200 ${
                                activeTab === 'call'
                                    ? 'opacity-100 scale-100'
                                    : 'opacity-0 scale-0'
                            }`}
                        />
                    </a>
                </div>
            </nav>

            {/* গ্যাস লিকেজ নিরাপত্তা গাইড মডাল/ড্রয়ার */}
            {safetyDrawerOpen && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
                    onClick={() => setSafetyDrawerOpen(false)}
                >
                    <div
                        className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl space-y-4 animate-slide-up"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2.5">
                                <div className="bg-brand-soft text-brand p-2 rounded-xl">
                                    <ShieldAlert className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg text-slate-900">
                                        গ্যাস লিকেজ নিরাপত্তা গাইড
                                    </h3>
                                    <p className="text-xs text-slate-500">
                                        গন্ধ পেলে আতঙ্কিত না হয়ে নিচের ধাপগুলো অনুসরণ করুন
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSafetyDrawerOpen(false)}
                                aria-label="নিরাপত্তা গাইড বন্ধ করুন"
                                className="p-2 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <ul className="space-y-2.5">
                            {SAFETY_TIPS.map((tip, idx) => (
                                <li
                                    key={idx}
                                    className="ui-card bg-slate-50/80 p-3 flex items-start gap-2.5 text-sm text-slate-700"
                                >
                                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                    <span>{tip}</span>
                                </li>
                            ))}
                        </ul>

                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                            <a
                                href="tel:+8801700000000"
                                className="btn-primary text-xs sm:text-sm"
                            >
                                <PhoneCall className="w-4 h-4" />
                                <span>জরুরি কল</span>
                            </a>
                            <button
                                type="button"
                                onClick={() => setSafetyDrawerOpen(false)}
                                className="btn-dark text-xs sm:text-sm"
                            >
                                বন্ধ করুন
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
