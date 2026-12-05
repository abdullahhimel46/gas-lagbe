import { useEffect, useMemo, useRef, useState } from 'react';
import {
    CheckCircle2,
    Clock,
    Flame,
    History,
    MapPin,
    PhoneCall,
    RotateCcw,
    Save,
    ShoppingBag,
    Truck,
    User,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/UIContext';
import useDeliveryAreas from '../hooks/useDeliveryAreas';
import {
    addOrder,
    getCustomerProfile,
    getCylinders,
    getOrdersByPhone,
    ORDER_STATUS_META,
    saveCustomerProfile,
    toBnDigits,
} from '../utils/demoStore';

const ACTIVE_STATUSES = new Set(['pending', 'assigned', 'on_the_way']);

function formatOrderDate(iso) {
    if (!iso) return '';
    try {
        return new Date(iso).toLocaleDateString('bn-BD', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    } catch {
        return '';
    }
}

function getActiveStep(status) {
    if (status === 'delivered') return 3;
    if (status === 'assigned' || status === 'on_the_way') return 2;
    return 1;
}

function normalizeOrder(item) {
    const firstItem = Array.isArray(item?.items) && item.items.length > 0 ? item.items[0] : null;
    const quantity = Number(item?.quantity ?? firstItem?.quantity ?? 1) || 1;
    const totalPrice = Number(
        item?.totalPrice ??
            item?.totalAmount ??
            (firstItem ? Number(firstItem.unitPrice || 0) * quantity : 0)
    );

    return {
        ...item,
        orderCode: item?.orderCode || item?.trackingCode || (item?.id ? `GL-${item.id}` : ''),
        cylinderId: item?.cylinderId ?? firstItem?.cylinderId,
        brand: item?.brand || firstItem?.brand || '',
        weightKg: item?.weightKg ?? firstItem?.weightKg ?? '',
        orderType: item?.orderType || firstItem?.orderType || 'refill',
        quantity,
        totalPrice,
        address: item?.address || item?.deliveryAddress || '',
    };
}

export default function UserDashboard() {
    const auth = useAuth();
    const ui = useUI();
    const deliveryAreas = useDeliveryAreas();
    const areas = Array.isArray(deliveryAreas) ? deliveryAreas : [];
    const addressInputRef = useRef(null);

    const userPhone = auth?.user?.phone || '';
    const userName = auth?.user?.name || 'সম্মানিত গ্রাহক';

    const [profile, setProfile] = useState(() => getCustomerProfile(userPhone));
    const [orders, setOrders] = useState(() => getOrdersByPhone(userPhone));
    const [reorderingCode, setReorderingCode] = useState('');
    const [reorderFeedback, setReorderFeedback] = useState(null);
    const [profileMessage, setProfileMessage] = useState('');
    const [addressWarning, setAddressWarning] = useState('');

    useEffect(() => {
        setProfile(getCustomerProfile(userPhone));
        const localOrders = getOrdersByPhone(userPhone);
        setOrders(localOrders);

        if (!userPhone) return;
        let cancelled = false;

        api.get('/orders/track', { params: { phone: userPhone } })
            .then((res) => {
                if (cancelled) return;
                const serverOrders = Array.isArray(res.data?.orders) ? res.data.orders : [];
                if (serverOrders.length === 0) return;

                const seen = new Set();
                const merged = [];
                for (const rawItem of [...serverOrders, ...localOrders]) {
                    const normalized = normalizeOrder(rawItem);
                    const code = normalized.orderCode;
                    if (code && seen.has(code)) continue;
                    if (code) seen.add(code);
                    merged.push(normalized);
                }
                setOrders(merged);
            })
            .catch(() => {
                // Demo/offline fallback already loaded from demoStore
            });

        return () => {
            cancelled = true;
        };
    }, [userPhone]);

    const activeOrder = useMemo(
        () => orders.find((o) => ACTIVE_STATUSES.has(o.status)) || null,
        [orders]
    );

    const reorderCandidate = useMemo(() => {
        const delivered = orders.find((o) => o.status === 'delivered');
        return delivered || orders[0] || null;
    }, [orders]);

    const handleQuickReorder = async (sourceOrder, triggerKey = 'banner') => {
        if (!sourceOrder) return;

        if (!profile.address.trim()) {
            setAddressWarning('১-ক্লিক অর্ডারের আগে অনুগ্রহ করে নিচে আপনার ডেলিভারি ঠিকানা সেভ করুন।');
            addressInputRef.current?.focus();
            addressInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        setAddressWarning('');
        setReorderFeedback(null);
        setReorderingCode(triggerKey);

        const cylinders = getCylinders();
        const matchedCylinder =
            cylinders.find((c) => c.id === sourceOrder.cylinderId) ||
            cylinders.find(
                (c) =>
                    c.brand === sourceOrder.brand &&
                    Number(c.weightKg) === Number(sourceOrder.weightKg)
            );
        const qty = Number(sourceOrder.quantity) || 1;
        const unitPrice = matchedCylinder
            ? sourceOrder.orderType === 'new_package'
                ? matchedCylinder.newPackagePrice
                : matchedCylinder.refillPrice
            : Math.round((Number(sourceOrder.totalPrice) || 1450) / qty);

        const payload = {
            cylinderId: matchedCylinder?.id || sourceOrder.cylinderId || 1,
            brand: sourceOrder.brand,
            weightKg: sourceOrder.weightKg,
            orderType: sourceOrder.orderType || 'refill',
            quantity: qty,
            totalPrice: unitPrice * qty,
            customerName: userName,
            phone: userPhone,
            area: profile.area || sourceOrder.area || 'সদর',
            address: profile.address.trim(),
            valveSize: profile.valveSize,
            paymentMethod: 'COD',
        };

        try {
            const res = await api.post('/orders', payload);
            const serverOrder = res.data?.order || null;
            const saved = addOrder({
                ...payload,
                ...(serverOrder?.trackingCode ? { orderCode: serverOrder.trackingCode } : {}),
            });
            setOrders((prev) => [saved, ...prev]);
            setReorderFeedback({
                type: 'success',
                text: `অর্ডার সম্পন্ন হয়েছে! অর্ডার কোড: ${saved.orderCode}`,
            });
        } catch {
            const saved = addOrder(payload);
            setOrders((prev) => [saved, ...prev]);
            setReorderFeedback({
                type: 'success',
                text: `অর্ডার সম্পন্ন হয়েছে! অর্ডার কোড: ${saved.orderCode}`,
            });
        } finally {
            setReorderingCode('');
        }
    };

    const handleSaveProfile = (e) => {
        e.preventDefault();
        if (!profile.address.trim()) {
            setAddressWarning('অনুগ্রহ করে বাসার বিস্তারিত ঠিকানা লিখুন।');
            addressInputRef.current?.focus();
            return;
        }
        const saved = saveCustomerProfile(userPhone, profile);
        setProfile(saved);
        setAddressWarning('');
        setProfileMessage('ঠিকানা ও রেগুলেটর পছন্দ সেভ হয়েছে।');
        setTimeout(() => setProfileMessage(''), 3000);
    };

    const valveLabel = profile.valveSize === '20mm' ? '২০ মিমি রেগুলেটর' : '২২ মিমি রেগুলেটর';
    const activeStep = activeOrder ? getActiveStep(activeOrder.status) : 0;

    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 app-container w-full py-6 space-y-5">
                {/* 1. হ্যালো হেডার ও ১-ক্লিক কুইক রি-অর্ডার */}
                <section className="ui-card p-5 bg-gradient-to-br from-orange-50 via-white to-white dark:from-slate-900 dark:via-slate-900 dark:to-slate-900 border-orange-200/80 dark:border-slate-800">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700 dark:text-orange-300 bg-orange-100 dark:bg-orange-950/60 px-2.5 py-1 rounded-full">
                                    <User className="w-3.5 h-3.5" />
                                    {userName}
                                </span>
                                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    {toBnDigits(userPhone)}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-full">
                                    <MapPin className="w-3 h-3" />
                                    {profile.area}
                                </span>
                            </div>

                            {reorderCandidate ? (
                                <div className="pt-1">
                                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                                        {reorderCandidate.brand} {toBnDigits(reorderCandidate.weightKg)} কেজি — {valveLabel}
                                    </h1>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                        ঠিকানা টাইপ না করেই সেভ করা ঠিকানায় ১-ক্লিকে রিফিল অর্ডার করুন।
                                    </p>
                                </div>
                            ) : (
                                <div className="pt-1">
                                    <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                                        গ্যাস লাগবে-তে স্বাগতম!
                                    </h1>
                                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                                        আপনার এখনো কোনো অর্ডার নেই। নিচের বাটনে ক্লিক করে প্রথম সিলিন্ডার অর্ডার করুন।
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="shrink-0">
                            {reorderCandidate ? (
                                <button
                                    type="button"
                                    disabled={reorderingCode === 'banner'}
                                    onClick={() => handleQuickReorder(reorderCandidate, 'banner')}
                                    className="btn-primary w-full md:w-auto flex items-center justify-center gap-2 py-3 px-5 text-sm shadow-sm cursor-pointer disabled:opacity-60"
                                >
                                    <Flame className="w-4 h-4" />
                                    {reorderingCode === 'banner'
                                        ? 'অর্ডার পাঠানো হচ্ছে...'
                                        : 'আবার অর্ডার করুন (১-ক্লিক)'}
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => ui?.goToCatalog('refill')}
                                    className="btn-primary w-full md:w-auto flex items-center justify-center gap-2 py-3 px-5 text-sm shadow-sm cursor-pointer"
                                >
                                    <ShoppingBag className="w-4 h-4" />
                                    আপনার প্রথম গ্যাস সিলিন্ডার অর্ডার করুন
                                </button>
                            )}
                        </div>
                    </div>

                    {reorderFeedback && (
                        <div className="mt-4 flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 rounded-xl px-3.5 py-2.5">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{reorderFeedback.text}</span>
                        </div>
                    )}
                </section>

                {/* 2. চলমান অর্ডার কার্ড (Active Order Tracker) */}
                {activeOrder && (
                    <section className="ui-card p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Truck className="w-5 h-5 text-orange-600" />
                                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                    চলমান অর্ডার ({activeOrder.orderCode})
                                </h2>
                            </div>
                            <span className={ORDER_STATUS_META[activeOrder.status]?.badgeClass || 'badge-brand'}>
                                {ORDER_STATUS_META[activeOrder.status]?.label || 'প্রক্রিয়াধীন'}
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            {[
                                { step: 1, label: 'অর্ডার গৃহীত' },
                                { step: 2, label: 'রাইডার রওনা দিয়েছে' },
                                { step: 3, label: 'ডেলিভারি সম্পন্ন' },
                            ].map((item) => {
                                const done = activeStep >= item.step;
                                return (
                                    <div key={item.step} className="space-y-1.5">
                                        <div
                                            className={`h-2 rounded-full transition-colors ${
                                                done
                                                    ? 'bg-orange-600'
                                                    : 'bg-slate-200 dark:bg-slate-800'
                                            }`}
                                        />
                                        <p
                                            className={`font-semibold ${
                                                done
                                                    ? 'text-orange-600 dark:text-orange-400'
                                                    : 'text-slate-400 dark:text-slate-500'
                                            }`}
                                        >
                                            {item.label}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm">
                            <div className="text-slate-600 dark:text-slate-300">
                                <span className="font-semibold">
                                    {activeOrder.brand} {toBnDigits(activeOrder.weightKg)} কেজি
                                </span>{' '}
                                • বিল: ৳{toBnDigits(activeOrder.totalPrice)}
                                {activeOrder.assignedRider && (
                                    <span className="block sm:inline sm:ml-2 text-slate-500 dark:text-slate-400">
                                        • রাইডার: <strong className="text-slate-800 dark:text-slate-200">{activeOrder.assignedRider}</strong>
                                    </span>
                                )}
                            </div>
                            <a
                                href="tel:+8801518600216"
                                className="btn-outline inline-flex items-center gap-1.5 py-1.5 px-3 text-xs"
                            >
                                <PhoneCall className="w-3.5 h-3.5" />
                                কল করুন
                            </a>
                        </div>
                    </section>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
                    {/* 3. অর্ডার হিস্ট্রি (My Order History) */}
                    <section className="ui-card p-5 lg:col-span-2 space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <History className="w-5 h-5 text-orange-600" />
                                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                    আমার অর্ডার হিস্ট্রি
                                </h2>
                            </div>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                মোট {toBnDigits(orders.length)}টি
                            </span>
                        </div>

                        {orders.length === 0 ? (
                            <div className="py-8 text-center space-y-3">
                                <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    এখনো কোনো অর্ডার হিস্ট্রি নেই।
                                </p>
                            </div>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {orders.map((order) => {
                                    const meta = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.pending;
                                    const key = order.orderCode;
                                    return (
                                        <div
                                            key={key}
                                            className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                                                        {order.orderCode}
                                                    </span>
                                                    <span className={meta.badgeClass}>{meta.label}</span>
                                                    <span className="text-[11px] text-slate-400">
                                                        {formatOrderDate(order.createdAt)}
                                                    </span>
                                                </div>
                                                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                                                    {order.brand} {toBnDigits(order.weightKg)} কেজি ×{' '}
                                                    {toBnDigits(order.quantity || 1)} —{' '}
                                                    <span className="text-orange-600 dark:text-orange-400">
                                                        ৳{toBnDigits(order.totalPrice)}
                                                    </span>
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                disabled={reorderingCode === key}
                                                onClick={() => handleQuickReorder(order, key)}
                                                className="btn-outline inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs shrink-0 cursor-pointer disabled:opacity-60"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                                {reorderingCode === key ? 'হচ্ছে...' : 'রি-অর্ডার'}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* 4. প্রোফাইল ও সেভ করা ঠিকানা (Saved Address & Valve Preference) */}
                    <section className="ui-card p-5 space-y-4">
                        <div className="flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-orange-600" />
                            <h2 className="text-base font-bold text-slate-900 dark:text-white">
                                সেভ করা ঠিকানা ও রেগুলেটর
                            </h2>
                        </div>

                        <form onSubmit={handleSaveProfile} className="space-y-3.5">
                            <div>
                                <label htmlFor="dashboard-area" className="ui-label">
                                    ডেলিভারি এলাকা
                                </label>
                                <select
                                    id="dashboard-area"
                                    value={profile.area}
                                    onChange={(e) =>
                                        setProfile((prev) => ({ ...prev, area: e.target.value }))
                                    }
                                    className="ui-input"
                                >
                                    {areas.map((area) => (
                                        <option key={area} value={area}>
                                            {area}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label htmlFor="dashboard-address" className="ui-label">
                                    বাসার স্থায়ী ঠিকানা
                                </label>
                                <textarea
                                    id="dashboard-address"
                                    ref={addressInputRef}
                                    rows={2}
                                    value={profile.address}
                                    onChange={(e) => {
                                        setAddressWarning('');
                                        setProfile((prev) => ({ ...prev, address: e.target.value }));
                                    }}
                                    placeholder="যেমন: কলেজ পাড়া, চাঁপাইনবাবগঞ্জ সদর"
                                    className="ui-input resize-none"
                                />
                            </div>

                            <div>
                                <span className="ui-label">চুলার রেগুলেটর সাইজ</span>
                                <div className="grid grid-cols-2 gap-2">
                                    {[
                                        { value: '22mm', label: '২২ মিমি (স্ট্যান্ডার্ড)' },
                                        { value: '20mm', label: '২০ মিমি (সরু)' },
                                    ].map((opt) => {
                                        const selected = profile.valveSize === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() =>
                                                    setProfile((prev) => ({
                                                        ...prev,
                                                        valveSize: opt.value,
                                                    }))
                                                }
                                                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                                                    selected
                                                        ? 'bg-orange-50 dark:bg-orange-950/50 border-orange-500 text-orange-700 dark:text-orange-300'
                                                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {addressWarning && (
                                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                                    {addressWarning}
                                </p>
                            )}
                            {profileMessage && (
                                <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                    {profileMessage}
                                </p>
                            )}

                            <button
                                type="submit"
                                className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 text-sm cursor-pointer"
                            >
                                <Save className="w-4 h-4" />
                                ঠিকানা সেভ করুন
                            </button>
                        </form>
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
}
