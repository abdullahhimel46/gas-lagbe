import React, { useState } from 'react';
import {
    Flame,
    PhoneCall,
    ShieldAlert,
    ChevronDown,
    MapPin,
    Mail,
    Home,
    PackageSearch,
    Building2,
    CheckCircle2,
    X,
} from 'lucide-react';
import { useUI } from '../context/UIContext';
import api from '../api/axios';

const SAFETY_STEPS = [
    'সাথে সাথে সিলিন্ডারের রেগুলেটর নব (Switch) বন্ধ করুন।',
    'কোনো ইলেকট্রিক সুইচ, লাইট, ফ্যান বা ম্যাচের কাঠি জ্বালাবেন না।',
    'ঘরের সব দরজা ও জানালা দ্রুত খুলে দিন যাতে গ্যাস বের হয়ে যায়।',
    'সিলিন্ডারটি খোলা জায়গায় নিয়ে আসুন এবং নিচের জরুরি হেল্পলাইনে কল দিন।',
];

export default function Footer({ onOpenTrack }) {
    const ui = useUI();
    const [safetyOpen, setSafetyOpen] = useState(false);
    const [b2bPhone, setB2bPhone] = useState('');
    const [b2bSubmitted, setB2bSubmitted] = useState(false);
    const [b2bSubmitting, setB2bSubmitting] = useState(false);
    const [b2bError, setB2bError] = useState('');
    const [activeMobileTab, setActiveMobileTab] = useState('home');
    const [localSafetyModalOpen, setLocalSafetyModalOpen] = useState(false);

    const safetyModalOpen = ui?.safetyModalOpen ?? localSafetyModalOpen;
    const setSafetyModalOpen = ui?.setSafetyModalOpen ?? setLocalSafetyModalOpen;

    const currentHour = new Date().getHours();
    const isOpen = currentHour >= 8 && currentHour < 23;

    const handleB2bSubmit = async (e) => {
        e.preventDefault();
        const phone = b2bPhone.trim();
        if (!phone || b2bSubmitting) return;

        setB2bSubmitting(true);
        setB2bError('');
        try {
            await api.post('/b2b-inquiries', { phone });
            setB2bSubmitted(true);
            setB2bPhone('');
            setTimeout(() => {
                setB2bSubmitted(false);
            }, 3000);
        } catch (err) {
            setB2bError(
                err?.response?.data?.message || 'পাঠানো যায়নি, অনুগ্রহ করে আবার চেষ্টা করুন।'
            );
        } finally {
            setB2bSubmitting(false);
        }
    };

    return (
        <>
            {/* মেইন ফুটার (ডেস্কটপ ও পেজ বটম) */}
            <footer className="bg-slate-900 text-slate-300 mt-14 pb-24 md:pb-10 border-t border-slate-800">
                <div className="max-w-6xl mx-auto px-4 pt-10 space-y-8">
                    {/* ১. ইন্টারেক্টিভ গ্যাস লিকেজ ও সেফটি অ্যাকর্ডিয়ন ব্যানার */}
                    <div
                        id="safety-guide"
                        className="scroll-mt-24 rounded-2xl bg-slate-800/80 border border-slate-700/80 overflow-hidden"
                    >
                        <button
                            type="button"
                            onClick={() => setSafetyOpen(!safetyOpen)}
                            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-800 transition cursor-pointer"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                                    <ShieldAlert className="w-5 h-5" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm sm:text-base text-white">
                                        গ্যাসের গন্ধ পেলে কী করবেন? (জরুরি নিরাপত্তা নির্দেশিকা)
                                    </h4>
                                    <p className="text-xs text-slate-400">
                                        যেকোনো জরুরি লিকেজ চেকআপের জন্য আমাদের টেকনিশিয়ান ফ্রি সাপোর্ট দেন
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                                <span className="hidden sm:inline text-xs font-semibold text-amber-400">
                                    {safetyOpen ? 'বন্ধ করুন' : 'নির্দেশিকা দেখুন'}
                                </span>
                                <ChevronDown
                                    className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${safetyOpen ? 'rotate-180 text-amber-400' : ''
                                        }`}
                                />
                            </div>
                        </button>

                        {safetyOpen && (
                            <div className="px-5 pb-5 pt-2 border-t border-slate-700/70 bg-slate-900/50">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
                                    {SAFETY_STEPS.map((step, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-start gap-2.5 bg-slate-800/70 p-3 rounded-xl border border-slate-700/60 text-xs text-slate-200"
                                        >
                                            <span className="w-5 h-5 rounded-full bg-orange-600 text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                                                {idx + 1}
                                            </span>
                                            <span>{step}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ২. ফুটার মেইন কলাম গ্রিড */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2">
                        {/* কলাম ১: ব্র্যান্ড ও লাইভ গোডাউন স্ট্যাটাস */}
                        <div className="space-y-3.5">
                            <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-700 shrink-0">
                                    <img
                                        src="/logo_50.jpg"
                                        alt="গ্যাস লাগবে লোগো"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <span className="font-extrabold text-xl text-white tracking-tight">
                                    গ্যাস <span className="text-orange-500">লাগবে</span>
                                </span>
                            </div>

                            <p className="text-xs leading-relaxed text-slate-400">
                                নিজস্ব গোডাউন থেকে সরাসরি বাসাবাড়ি ও বাণিজ্যিক প্রতিষ্ঠানে সঠিক ওজনের সিল করা এলপিজি সিলিন্ডার হোম ডেলিভারি।
                            </p>

                            {/* লাইভ অপারেটিং স্ট্যাটাস পিল */}
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-xs font-semibold">
                                {isOpen ? (
                                    <>
                                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                                        <span className="text-emerald-400">গোডাউন খোলা (সকাল ৮টা - রাত ১১টা)</span>
                                    </>
                                ) : (
                                    <>
                                        <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                                        <span className="text-amber-400">নাইট জরুরি শিফট চালু আছে</span>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* কলাম ২: কুইক নেভিগেশন ও সার্ভিস */}
                        <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="space-y-2.5">
                                <h5 className="font-bold text-sm text-white">সার্ভিস সমূহ</h5>
                                <ul className="space-y-2 text-slate-400">
                                    <li>
                                        <a
                                            href="/#cylinders"
                                            onClick={(e) => {
                                                if (!ui) return;
                                                e.preventDefault();
                                                ui.goToCatalog('refill');
                                            }}
                                            className="hover:text-orange-400 transition"
                                        >
                                            • ১২ কেজি গ্যাস রিফিল
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href="/#cylinders"
                                            onClick={(e) => {
                                                if (!ui) return;
                                                e.preventDefault();
                                                ui.goToCatalog('new_package');
                                            }}
                                            className="hover:text-orange-400 transition"
                                        >
                                            • নতুন সিলিন্ডার প্যাকেজ
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href="/#cylinders"
                                            onClick={(e) => {
                                                if (!ui) return;
                                                e.preventDefault();
                                                ui.goToCatalog('refill');
                                            }}
                                            className="hover:text-orange-400 transition"
                                        >
                                            • ৩৫ কেজি কমার্শিয়াল গ্যাস
                                        </a>
                                    </li>
                                    <li>
                                        <a
                                            href="/#cylinders"
                                            onClick={(e) => {
                                                if (!ui) return;
                                                e.preventDefault();
                                                ui.goToCatalog('new_package');
                                            }}
                                            className="hover:text-orange-400 transition"
                                        >
                                            • রেগুলেটর ও পাইপ সেট
                                        </a>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-2.5">
                                <h5 className="font-bold text-sm text-white">সহায়তা ও যোগাযোগ</h5>
                                <ul className="space-y-2 text-slate-400">
                                    <li className="flex items-start gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                                        <span>আরামবাগ, নুরানী একাডেমীর বিপরীত পার্শ্বে </span>
                                    </li>
                                    <li className="flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                                        <a
                                            href="mailto:support@gaslagbe.com"
                                            className="hover:text-orange-400 transition"
                                        >
                                            ইমেইল: support@gaslagbe.com
                                        </a>
                                    </li>
                                    <li className="pt-1">
                                        <a
                                            href="tel:+8801518600216"
                                            className="inline-flex items-center gap-1.5 text-orange-400 hover:text-orange-300 font-bold"
                                        >
                                            <PhoneCall className="w-3.5 h-3.5" /> ০১৫১৮-৬০০২১৬
                                        </a>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        {/* কলাম ৩: হোটেল ও রেস্টুরেন্ট B2B বাল্ক অর্ডার বক্স */}
                        <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700/70 space-y-2.5">
                            <div className="flex items-center gap-2 text-white font-bold text-sm">
                                <Building2 className="w-4 h-4 text-orange-500" />
                                <span>হোটেল বা রেস্টুরেন্টের জন্য গ্যাস?</span>
                            </div>
                            <p className="text-xs text-slate-400">
                                মাসিক পাইকারি রেট ও নিয়মিত সাপ্লাইয়ের জন্য নম্বর দিন—আমাদের ম্যানেজার কল করবেন।
                            </p>

                            {b2bSubmitted ? (
                                <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold py-2">
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>ধন্যবাদ! শীঘ্রই আপনাকে কল করা হবে।</span>
                                </div>
                            ) : (
                                <form onSubmit={handleB2bSubmit} className="flex gap-2 pt-1">
                                    <input
                                        type="tel"
                                        required
                                        value={b2bPhone}
                                        onChange={(e) => setB2bPhone(e.target.value)}
                                        placeholder="মোবাইল নম্বর দিন..."
                                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
                                    />
                                    <button
                                        type="submit"
                                        disabled={b2bSubmitting}
                                        className="bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-bold px-3.5 py-2 rounded-xl shrink-0 transition cursor-pointer"
                                    >
                                        {b2bSubmitting ? 'পাঠানো হচ্ছে...' : 'পাঠান'}
                                    </button>
                                </form>
                            )}
                            {b2bError && (
                                <p className="text-xs text-rose-400 pt-1">{b2bError}</p>
                            )}
                        </div>
                    </div>

                    {/* ৩. বটম কপিরাইট বার */}
                    <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
                        <p>© ২০২৬ গ্যাস লাগবে। সর্বস্বত্ব সংরক্ষিত।</p>
                        <div className="flex items-center gap-4">
                            <a
                                href="https://facebook.com"
                                target="_blank"
                                rel="noreferrer"
                                className="hover:text-blue-400 flex items-center gap-1 transition"
                            >
                                <svg
                                    className="w-3.5 h-3.5 fill-current"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                >
                                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                                </svg>
                                Facebook পেজ
                            </a>
                            <a href="/rider/login" className="hover:text-slate-300 transition">
                                স্টাফ / রাইডার পোর্টাল
                            </a>
                        </div>
                    </div>
                </div>
            </footer>

            {/* ৪. মোবাইল PWA ফিক্সড বটম নেভিগেশন ডক (শুধু মোবাইলে দেখাবে) */}
            <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
                <div className="grid grid-cols-4 gap-1">
                    <a
                        href="/"
                        onClick={() => setActiveMobileTab('home')}
                        className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition active:scale-90 ${activeMobileTab === 'home' ? 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50' : 'text-slate-500 dark:text-slate-400'
                            }`}
                    >
                        <Home className="w-5 h-5 mb-0.5" />
                        <span>হোম</span>
                    </a>

                    <button
                        type="button"
                        onClick={() => {
                            setActiveMobileTab('track');
                            if (ui) {
                                ui.openTracker();
                            } else {
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                onOpenTrack?.();
                            }
                        }}
                        className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition active:scale-90 cursor-pointer ${activeMobileTab === 'track' ? 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50' : 'text-slate-500 dark:text-slate-400'
                            }`}
                    >
                        <PackageSearch className="w-5 h-5 mb-0.5" />
                        <span>ট্র্যাক অর্ডার</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setActiveMobileTab('safety');
                            setSafetyModalOpen(true);
                        }}
                        className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold transition active:scale-90 cursor-pointer ${activeMobileTab === 'safety' ? 'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/50' : 'text-slate-500 dark:text-slate-400'
                            }`}
                    >
                        <ShieldAlert className="w-5 h-5 mb-0.5 text-amber-500" />
                        <span>সেফটি গাইড</span>
                    </button>

                    <a
                        href="tel:+8801518600216"
                        onClick={() => setActiveMobileTab('call')}
                        className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 active:scale-90 transition"
                    >
                        <PhoneCall className="w-5 h-5 mb-0.5" />
                        <span>কল করুন</span>
                    </a>
                </div>
            </nav>

            {/* মোবাইল ডক থেকে সেফটি গাইড বাটনে চাপলে পপ-আপ মোডাল */}
            {safetyModalOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
                    onClick={() => setSafetyModalOpen(false)}
                >
                    <div
                        className="bg-white dark:bg-slate-900 border border-transparent dark:border-slate-800 w-full max-w-md rounded-3xl p-5 space-y-4 animate-slide-up"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-bold">
                                <ShieldAlert className="w-5 h-5" />
                                <span>গ্যাস লিকেজ নিরাপত্তা নির্দেশিকা</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSafetyModalOpen(false)}
                                className="p-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-2.5">
                            {SAFETY_STEPS.map((step, i) => (
                                <div key={i} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl">
                                    <span className="w-5 h-5 rounded-full bg-orange-600 text-white font-bold flex items-center justify-center shrink-0">
                                        {i + 1}
                                    </span>
                                    <span>{step}</span>
                                </div>
                            ))}
                        </div>

                        <a
                            href="tel:+8801518600216"
                            className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition"
                        >
                            <PhoneCall className="w-4 h-4" /> জরুরি টেকনিশিয়ানকে কল করুন
                        </a>
                    </div>
                </div>
            )}
        </>
    );
}