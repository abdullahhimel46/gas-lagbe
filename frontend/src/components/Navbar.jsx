import React, { useState, useEffect, useRef } from 'react';
import {
  Flame,
  PhoneCall,
  PackageSearch,
  MapPin,
  ChevronDown,
  Zap,
  ShieldAlert,
  Search,
  X,
  HelpCircle,
  UserPlus,
  Sun,
  Moon,
} from 'lucide-react';
import useDeliveryAreas from '../hooks/useDeliveryAreas';
import useClickOutside from '../hooks/useClickOutside';
import useTheme from '../hooks/useTheme';
import { useUI } from '../context/UIContext';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { findOrder, ORDER_STATUS_META } from '../utils/demoStore';

export default function Navbar({ onQuickRefill, trackerOpen, onToggleTracker }) {
  const ui = useUI();
  const auth = useAuth();
  const userRole = auth?.user?.role;
  const isStaff = userRole === 'admin' || userRole === 'rider';
  const homeHref = userRole === 'admin' ? '/admin' : userRole === 'rider' ? '/rider' : '/';
  const deliveryAreas = useDeliveryAreas();
  const { isDark, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [selectedArea, setSelectedArea] = useState(() => deliveryAreas[0]);
  const [areaOpen, setAreaOpen] = useState(false);
  const [internalTrackOpen, setInternalTrackOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [trackPhone, setTrackPhone] = useState('');
  const [trackResult, setTrackResult] = useState(null);

  const trackInputRef = useRef(null);

  const trackOpen =
    typeof ui?.trackerOpen === 'boolean'
      ? ui.trackerOpen
      : typeof trackerOpen === 'boolean'
        ? trackerOpen
        : internalTrackOpen;

  const setTrackOpen = (next) => {
    const value = typeof next === 'function' ? next(trackOpen) : next;
    if (ui) {
      if (value) ui.openTracker();
      else ui.closeTracker();
    } else if (onToggleTracker) {
      onToggleTracker(value);
    } else {
      setInternalTrackOpen(value);
    }
  };

  const handleToggleTrack = () => {
    setGuideOpen(false);
    setTrackResult(null);
    if (ui) {
      ui.toggleTracker();
    } else {
      setTrackOpen(!trackOpen);
    }
  };

  useEffect(() => {
    if (trackOpen) {
      setTimeout(() => trackInputRef.current?.focus(), 60);
    }
  }, [trackOpen]);

  const handleTrackSearch = async (e) => {
    e?.preventDefault();
    const cleaned = trackPhone.trim();
    if (!cleaned) return;

    const localMatch = findOrder(cleaned);
    if (localMatch) {
      const statusText = ORDER_STATUS_META[localMatch.status]?.label || localMatch.status;
      const riderText = localMatch.assignedRider ? ` • রাইডার: ${localMatch.assignedRider}` : '';
      setTrackResult(`${localMatch.orderCode} (${localMatch.brand} ${localMatch.weightKg} কেজি) — ${statusText}${riderText}`);
      return;
    }

    try {
      const res = await api.get('/orders/track', { params: { phone: cleaned } });
      const data = res.data?.data || res.data;
      if (data?.status) {
        const statusText = ORDER_STATUS_META[data.status]?.label || data.status;
        const firstItem = data.items?.[0];
        const itemText = firstItem?.brand ? ` (${firstItem.brand} ${firstItem.weightKg} কেজি)` : '';
        setTrackResult(`${data.trackingCode || cleaned}${itemText} — ${statusText} • ৳${data.totalAmount ?? ''}`);
      } else {
        setTrackResult(`${cleaned} নম্বরে কোনো অর্ডার পাওয়া যায়নি।`);
      }
    } catch {
      setTrackResult(`"${cleaned}" কোড বা নম্বরে কোনো অর্ডার পাওয়া যায়নি। (যেমন: GL-1001 বা 01711223344)`);
    }
  };

  const areaRef = useRef(null);
  const accountRef = useRef(null);

  useClickOutside(areaRef, () => setAreaOpen(false), areaOpen);
  useClickOutside(accountRef, () => setAccountOpen(false), accountOpen);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* স্তর ১: টপ স্মার্ট অ্যাকশন বার (শুধু কাস্টমার/গেস্টদের জন্য) */}
      {!isStaff && (
        <div
          className={`bg-slate-900 text-slate-200 text-xs transition-all duration-300 overflow-hidden ${scrolled ? 'max-h-0 py-0 opacity-0' : 'max-h-11 py-1.5 opacity-100'
            }`}
        >
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between gap-2">
          {/* বাম পাশ: হোয়াটসঅ্যাপ ওয়ান-ট্যাপ অর্ডার */}
          <a
            href="https://wa.me/8801518600216?text=আসসালামু%20আলাইকুম,%20আমার%20একটি%20গ্যাস%20সিলিন্ডার%20লাগবে।"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 text-emerald-400 hover:text-emerald-300 font-semibold transition truncate"
          >
            <span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded">
              WhatsApp অর্ডার
            </span>
            <span className="truncate">টাইপ ছাড়াই ভয়েস বা লোকেশন পাঠিয়ে অর্ডার করুন →</span>
          </a>

          {/* ডান পাশ: কোন সিলিন্ডার/রেগুলেটর লাগবে হেল্পার বাটন */}
          <button
            type="button"
            onClick={() => {
              setGuideOpen(!guideOpen);
              setTrackOpen(false);
            }}
            className="flex items-center gap-1 text-amber-300 hover:text-amber-200 font-semibold shrink-0 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">কোন সিলিন্ডার লাগবে? (২২ মিমি / ২০ মিমি গাইড)</span>
            <span className="sm:hidden">সাইজ গাইড</span>
          </button>
        </div>
        </div>
      )}

      {/* স্তর ২: মেইন স্টিকি ন্যাভবার */}
      <div
        className={`transition-all duration-300 border-b ${scrolled
          ? 'bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-sm border-slate-200/80 dark:border-slate-800 py-2.5'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 py-3'
          }`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 flex items-center justify-between gap-2">
          {/* বাম পাশ: ব্র্যান্ড লোগো + এরিয়া সিলেক্টর */}
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <a href={homeHref} className="flex items-center gap-2 group shrink-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl overflow-hidden border border-slate-200 shadow-sm group-hover:scale-105 transition-transform shrink-0">
                <img
                  src="/logo_50.jpg"
                  alt="গ্যাস লাগবে লোগো"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <span className="font-extrabold text-base sm:text-xl tracking-tight text-slate-900 dark:text-white block leading-none whitespace-nowrap">
                  গ্যাস <span className="text-orange-600 dark:text-orange-400">লাগবে</span>
                </span>
                <span className="hidden sm:block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1 whitespace-nowrap">
                  ৩০-৪৫ মিনিটে হোম ডেলিভারি
                </span>
              </div>
            </a>

            {/* এরিয়া সিলেক্টর পিল */}
            <div ref={areaRef} className="relative min-w-0">
              <button
                onClick={() => setAreaOpen(!areaOpen)}
                className="flex items-center gap-1 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200/80 px-2 sm:px-2.5 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold transition cursor-pointer max-w-[105px] sm:max-w-none"
              >
                <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                <span className="truncate">{selectedArea}</span>
                <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-orange-600 shrink-0" />
              </button>

              {areaOpen && (
                <div className="absolute left-0 mt-2 w-56 max-h-72 overflow-y-auto bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                  <p className="px-3.5 py-1 text-[11px] font-bold text-slate-400">
                    আপনার এলাকা নির্বাচন করুন
                  </p>
                  {deliveryAreas.map((area) => (
                    <button
                      key={area}
                      onClick={() => {
                        setSelectedArea(area);
                        setAreaOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2 text-xs font-medium hover:bg-orange-50 hover:text-orange-600 transition flex items-center justify-between ${selectedArea === area ? 'text-orange-600 font-bold bg-orange-50/70' : 'text-slate-700'
                        }`}
                    >
                      <span>{area}</span>
                      {selectedArea === area && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* মাঝখান: নেভিগেশন লিংক (ডেস্কটপ — শুধু কাস্টমার/গেস্টদের জন্য) */}
          {!isStaff && (
            <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600 dark:text-slate-300">
              <a
                href="/#cylinders"
                onClick={(e) => {
                  if (!ui) return;
                  e.preventDefault();
                  ui.goToCatalog('refill');
                }}
                className="hover:text-orange-600 transition"
              >
                সিলিন্ডার ও দাম
              </a>
              <a
                href="/#cylinders"
                onClick={(e) => {
                  if (!ui) return;
                  e.preventDefault();
                  ui.goToCatalog('new_package');
                }}
                className="hover:text-orange-600 transition"
              >
                নতুন সংযোগ প্যাকেজ
              </a>
              <button
                type="button"
                onClick={() => ui?.setSafetyModalOpen(true)}
                className="hover:text-orange-600 transition flex items-center gap-1 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4 text-amber-500" /> নিরাপত্তা গাইড
              </button>
            </nav>
          )}

          {/* ডান পাশ: অ্যাকশন বাটন গ্রুপ */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {!isStaff && (
              <>
                {/* অর্ডার ট্র্যাক বাটন */}
                <button
                  type="button"
                  onClick={handleToggleTrack}
                  className={`hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition cursor-pointer ${
                    trackOpen
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-orange-600 dark:border-orange-600'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <PackageSearch className={`w-4 h-4 ${trackOpen ? 'text-white' : 'text-orange-600'}`} />
                  <span>অর্ডার ট্র্যাক</span>
                </button>

                {/* ১-ক্লিক জরুরি রিফিল বাটন */}
                <a
                  href="/#cylinders"
                  onClick={(e) => {
                    if (ui) {
                      e.preventDefault();
                      ui.goToCatalog('refill');
                    } else if (onQuickRefill) {
                      onQuickRefill();
                    }
                  }}
                  className="flex items-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-95 text-white text-xs sm:text-sm font-bold shadow-sm shadow-orange-600/25 transition whitespace-nowrap"
                >
                  <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-200 shrink-0" />
                  <span>রিফিল</span>
                </a>

                {/* হটলাইন কল বাটন */}
                <a
                  href="tel:+8801518600216"
                  title="সরাসরি কল করে অর্ডার করুন"
                  className="hidden sm:flex p-2 sm:px-3 sm:py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/70 items-center gap-1.5 text-xs sm:text-sm font-bold transition"
                >
                  <PhoneCall className="w-4 h-4" />
                  <span className="hidden md:inline">হটলাইন</span>
                </a>
              </>
            )}

            {/* লাইট / ডার্ক থিম টগল বাটন */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'লাইট মোড চালু করুন' : 'ডার্ক মোড চালু করুন'}
              aria-label={isDark ? 'লাইট মোড' : 'ডার্ক মোড'}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-amber-300 border border-slate-200 dark:border-slate-700 active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0"
            >
              {isDark ? (
                <Sun className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <Moon className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>

            {/* সাইন ইন / অ্যাকাউন্ট আইকন বাটন */}
            <div ref={accountRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(!accountOpen);
                  setAreaOpen(false);
                }}
                title="সাইন ইন / অ্যাকাউন্ট"
                aria-label="সাইন ইন"
                className="group p-2 rounded-xl bg-orange-50 hover:bg-orange-600 text-orange-600 hover:text-white border border-orange-200 hover:border-orange-600 active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer"
              >
                <UserPlus className="w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 group-hover:scale-110" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-slide-down">
                  {auth?.isAuthenticated ? (
                    <>
                      <div className="px-3.5 py-2 border-b border-slate-100">
                        <p className="text-xs font-bold text-slate-800 truncate">
                          {auth.user?.name}
                        </p>
                        <p className="text-[11px] text-slate-500">{auth.user?.phone}</p>
                      </div>
                      {auth.user?.role !== 'rider' &&
                        auth.user?.role !== 'admin' &&
                        ui?.pathname !== '/dashboard' && (
                        <a
                          href="/dashboard"
                          onClick={() => setAccountOpen(false)}
                          className="block px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-600 transition"
                        >
                          আমার ড্যাশবোর্ড
                        </a>
                      )}
                      {auth.user?.role === 'rider' && ui?.pathname !== '/rider' && (
                        <a
                          href="/rider"
                          onClick={() => setAccountOpen(false)}
                          className="block px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-600 transition"
                        >
                          রাইডার ড্যাশবোর্ড
                        </a>
                      )}
                      {auth.user?.role === 'admin' && ui?.pathname !== '/admin' && (
                        <a
                          href="/admin"
                          onClick={() => setAccountOpen(false)}
                          className="block px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-600 transition"
                        >
                          অ্যাডমিন ড্যাশবোর্ড
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          auth.logout();
                          setAccountOpen(false);
                        }}
                        className="w-full text-left px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        সাইন আউট
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="px-3.5 py-1.5 text-[11px] font-bold text-slate-400 border-b border-slate-100">
                        অ্যাকাউন্ট ও পোর্টাল
                      </p>
                      <a
                        href="/login"
                        onClick={() => setAccountOpen(false)}
                        className="block px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-600 transition"
                      >
                        সাইন ইন করুন
                      </a>
                      <a
                        href="/register"
                        onClick={() => setAccountOpen(false)}
                        className="block px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:text-orange-600 transition"
                      >
                        নতুন অ্যাকাউন্ট খুলুন
                      </a>
                      <a
                        href="/rider/login"
                        onClick={() => setAccountOpen(false)}
                        className="block px-3.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800 border-t border-slate-100 mt-1 pt-2 transition"
                      >
                        স্টাফ / রাইডার পোর্টাল
                      </a>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* স্লাইড-ডাউন ইনলাইন অর্ডার ট্র্যাকার */}
        {trackOpen && (
          <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-800/95 px-4 py-3 mt-2.5">
            <form onSubmit={handleTrackSearch} className="max-w-xl mx-auto flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={trackInputRef}
                  type="tel"
                  required
                  value={trackPhone}
                  onChange={(e) => {
                    setTrackPhone(e.target.value);
                    setTrackResult(null);
                  }}
                  placeholder="অর্ডার করা মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
                />
              </div>
              <button
                type="submit"
                className="bg-slate-900 dark:bg-orange-600 hover:bg-orange-600 dark:hover:bg-orange-700 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl transition cursor-pointer shrink-0"
              >
                খুঁজুন
              </button>
              <button
                type="button"
                onClick={() => setTrackOpen(false)}
                aria-label="ট্র্যাকার বন্ধ করুন"
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
            {trackResult && (
              <p className="max-w-xl mx-auto mt-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-3 py-2 rounded-xl">
                {trackResult}
              </p>
            )}
          </div>
        )}

        {/* ইনলাইন সিলিন্ডার ও রেগুলেটর সাইজ হেল্পার ড্রয়ার */}
        {guideOpen && (
          <div className="border-t border-slate-200 bg-amber-50/90 px-4 py-3.5">
            <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                <div className="bg-white p-2.5 rounded-xl border border-amber-200/80">
                  <p className="font-bold text-orange-700">🏠 বাসাবাড়ির জন্য (১২ কেজি)</p>
                  <p className="text-slate-600 mt-0.5">৪-৫ জনের পরিবারের জন্য ২৫-৩০ দিন চলে।</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-amber-200/80">
                  <p className="font-bold text-orange-700">🔵 ২২ মিমি রেগুলেটর ব্র্যান্ড</p>
                  <p className="text-slate-600 mt-0.5">বসুন্ধরা, ওমেরা, যমুনা, ফ্রেশ, বেক্সিমকো।</p>
                </div>
                <div className="bg-white p-2.5 rounded-xl border border-amber-200/80">
                  <p className="font-bold text-orange-700">🟡 ২০ মিমি রেগুলেটর ব্র্যান্ড</p>
                  <p className="text-slate-600 mt-0.5">টোটালগ্যাস, লাফস (LAUGFS), পেট্রোম্যাক্স।</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="text-slate-500 hover:text-slate-900 font-bold px-2 py-1 self-end sm:self-center cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}