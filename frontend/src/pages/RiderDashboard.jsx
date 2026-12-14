import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Bike,
    CheckCircle2,
    MapPin,
    Navigation,
    PackageCheck,
    PhoneCall,
    RefreshCw,
    RotateCcw,
    Search,
    Truck,
    Wallet,
    X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import {
    getOrders,
    ORDER_STATUS_META,
    RIDERS,
    toBnDigits,
    updateOrderStatus,
} from '../utils/demoStore';

const STATUS_TABS = [
    { id: 'active', label: 'চলমান' },
    { id: 'pending', label: 'নতুন / অপেক্ষমান' },
    { id: 'delivered', label: 'সম্পন্ন' },
    { id: 'all', label: 'সবগুলো' },
];

function normalizeRiderOrder(item) {
    const firstItem = Array.isArray(item?.items) && item.items.length > 0 ? item.items[0] : null;
    const quantity = Number(item?.quantity ?? firstItem?.quantity ?? 1) || 1;
    const totalPrice = Number(item?.totalPrice ?? item?.totalAmount ?? 0);

    return {
        ...item,
        orderCode: item?.orderCode || item?.trackingCode || (item?.id ? `GL-${item.id}` : ''),
        brand: item?.brand || firstItem?.brand || '',
        weightKg: item?.weightKg ?? firstItem?.weightKg ?? '',
        orderType: item?.orderType || firstItem?.orderType || 'refill',
        quantity,
        totalPrice,
        area: item?.area || item?.areaName || '',
        address: item?.address || item?.deliveryAddress || '',
        latitude: item?.latitude ?? null,
        longitude: item?.longitude ?? null,
        assignedRider: item?.assignedRider || item?.riderName || '',
        emptyReturned: item?.emptyReturned ?? (item?.status === 'delivered' && (item?.orderType || firstItem?.orderType || 'refill') === 'refill'),
    };
}

function getProgressStep(status) {
    if (status === 'delivered') return 3;
    if (status === 'on_the_way') return 2;
    if (status === 'pending' || status === 'assigned') return 1;
    return 0;
}

export default function RiderDashboard() {
    const auth = useAuth();
    const isAdmin = auth?.user?.role === 'admin';
    const currentRiderName = auth?.user?.name || '';
    const currentRiderId = auth?.user?.id || null;

    const [orders, setOrders] = useState(() => getOrders().map(normalizeRiderOrder));
    const [selectedRider, setSelectedRider] = useState(() => (isAdmin ? 'all' : 'mine'));
    const [activeTab, setActiveTab] = useState('active');
    const [searchQuery, setSearchQuery] = useState('');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(() => new Date());
    const [updatingCode, setUpdatingCode] = useState('');
    const [confirmOrder, setConfirmOrder] = useState(null);
    const [emptyReturnedCheck, setEmptyReturnedCheck] = useState(true);

    const fetchOrders = useCallback(async (showSpinner = false) => {
        if (showSpinner) setIsRefreshing(true);
        try {
            const res = await api.get('/orders');
            const list = res.data?.data || res.data?.orders;
            if (Array.isArray(list)) {
                setOrders(list.map(normalizeRiderOrder));
                setLastUpdated(new Date());
            }
        } catch {
            // Demo/offline fallback already loaded from demoStore
        } finally {
            if (showSpinner) setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders(false);
        const timer = setInterval(() => {
            fetchOrders(false);
        }, 30000);
        return () => clearInterval(timer);
    }, [fetchOrders]);

    useEffect(() => {
        if (!isAdmin) {
            setSelectedRider('mine');
        }
    }, [isAdmin]);

    const riderOptions = useMemo(() => {
        const names = new Set(RIDERS);
        if (currentRiderName) names.add(currentRiderName);
        for (const o of orders) {
            if (o.assignedRider) names.add(o.assignedRider);
        }
        return Array.from(names);
    }, [orders, currentRiderName]);

    const scopedOrders = useMemo(() => {
        if (!isAdmin || selectedRider === 'mine') {
            return orders.filter(
                (o) =>
                    (currentRiderId && o.riderId === currentRiderId) ||
                    (currentRiderName && o.assignedRider === currentRiderName) ||
                    o.status === 'pending'
            );
        }
        if (selectedRider === 'all') return orders;
        return orders.filter((o) => o.assignedRider === selectedRider);
    }, [orders, isAdmin, selectedRider, currentRiderId, currentRiderName]);

    const tabCounts = useMemo(() => {
        const counts = { active: 0, pending: 0, delivered: 0, all: scopedOrders.length };
        for (const o of scopedOrders) {
            if (o.status === 'pending' || o.status === 'assigned') {
                counts.pending += 1;
                counts.active += 1;
            } else if (o.status === 'on_the_way') {
                counts.active += 1;
            } else if (o.status === 'delivered') {
                counts.delivered += 1;
            }
        }
        return counts;
    }, [scopedOrders]);

    const filteredOrders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return scopedOrders.filter((o) => {
            if (activeTab === 'active' && !['pending', 'assigned', 'on_the_way'].includes(o.status)) {
                return false;
            }
            if (activeTab === 'pending' && !['pending', 'assigned'].includes(o.status)) {
                return false;
            }
            if (activeTab === 'delivered' && o.status !== 'delivered') {
                return false;
            }
            if (!q) return true;
            return (
                o.orderCode?.toLowerCase().includes(q) ||
                o.customerName?.toLowerCase().includes(q) ||
                o.customerPhone?.toLowerCase().includes(q) ||
                o.area?.toLowerCase().includes(q) ||
                o.address?.toLowerCase().includes(q)
            );
        });
    }, [scopedOrders, activeTab, searchQuery]);

    const kpis = useMemo(() => {
        let cashCollected = 0;
        let activeCount = 0;
        let deliveredCount = 0;
        let emptyCylinders = 0;

        for (const o of scopedOrders) {
            if (o.status === 'delivered') {
                if (!o.cashSettled) {
                    cashCollected += Number(o.totalPrice) || 0;
                }
                deliveredCount += 1;
                if (o.orderType === 'refill' && o.emptyReturned !== false) {
                    emptyCylinders += Number(o.quantity) || 1;
                }
            } else if (o.status !== 'cancelled') {
                activeCount += 1;
            }
        }
        return { cashCollected, activeCount, deliveredCount, emptyCylinders };
    }, [scopedOrders]);

    const handleStatusChange = async (order, nextStatus, extra = {}) => {
        const orderCode = order.orderCode;
        setUpdatingCode(orderCode);
        setOrders((prev) =>
            prev.map((o) =>
                o.orderCode === orderCode
                    ? {
                          ...o,
                          status: nextStatus,
                          ...(nextStatus === 'on_the_way' && currentRiderName && !o.assignedRider
                              ? { assignedRider: currentRiderName }
                              : {}),
                          ...extra,
                      }
                    : o
            )
        );
        updateOrderStatus(orderCode, nextStatus);

        try {
            const payload = {
                status: nextStatus,
                ...(nextStatus === 'on_the_way' && currentRiderId ? { riderId: currentRiderId } : {}),
            };
            await api.patch(`/orders/${order.id || orderCode}/status`, payload);
        } catch {
            // Demo/offline fallback already updated in demoStore
        } finally {
            setUpdatingCode('');
        }
    };

    const openDeliveryConfirm = (order) => {
        setEmptyReturnedCheck(order.orderType === 'refill');
        setConfirmOrder(order);
    };

    const submitDeliveryConfirm = async () => {
        if (!confirmOrder) return;
        const target = confirmOrder;
        setConfirmOrder(null);
        await handleStatusChange(target, 'delivered', {
            emptyReturned: target.orderType === 'refill' ? emptyReturnedCheck : false,
        });
    };

    const formattedTime = useMemo(() => {
        const hh = String(lastUpdated.getHours()).padStart(2, '0');
        const mm = String(lastUpdated.getMinutes()).padStart(2, '0');
        return `${toBnDigits(hh)}:${toBnDigits(mm)}`;
    }, [lastUpdated]);

    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 app-container w-full py-6 space-y-5">
                {/* হেডার ও রাইডার ফিল্টার */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="badge-brand">রাইডার ড্যাশবোর্ড</span>
                            {currentRiderName && (
                                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 rounded-full">
                                    {currentRiderName}
                                </span>
                            )}
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                আপডেট: {formattedTime}
                            </span>
                        </div>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            ডেলিভারি ও ক্যাশ কালেকশন
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => fetchOrders(true)}
                            disabled={isRefreshing}
                            className="btn-outline text-xs py-2.5 px-3 shrink-0"
                            aria-label="তালিকা রিফ্রেশ করুন"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden sm:inline">রিফ্রেশ</span>
                        </button>

                        {isAdmin && (
                            <select
                                value={selectedRider}
                                onChange={(e) => setSelectedRider(e.target.value)}
                                aria-label="রাইডার বাছাই করুন"
                                className="ui-input sm:w-48"
                            >
                                <option value="all">সকল রাইডার</option>
                                {riderOptions.map((rider) => (
                                    <option key={rider} value={rider}>
                                        {rider}
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                </div>

                {/* ৪টি KPI সামারি কার্ড */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="ui-card flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Wallet className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">হাতে থাকা ক্যাশ</p>
                            <p className="text-lg sm:text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                                ৳{toBnDigits(kpis.cashCollected.toLocaleString('en-US'))}
                            </p>
                        </div>
                    </div>

                    <div className="ui-card flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand-soft dark:bg-orange-950/50 text-brand dark:text-orange-400 flex items-center justify-center shrink-0">
                            <Bike className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">চলমান ডেলিভারি</p>
                            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                                {toBnDigits(kpis.activeCount)}টি
                            </p>
                        </div>
                    </div>

                    <div className="ui-card flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                            <PackageCheck className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">সম্পন্ন অর্ডার</p>
                            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                                {toBnDigits(kpis.deliveredCount)}টি
                            </p>
                        </div>
                    </div>

                    <div className="ui-card flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <RotateCcw className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">খালি সিলিন্ডার</p>
                            <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                                {toBnDigits(kpis.emptyCylinders)}টি
                            </p>
                        </div>
                    </div>
                </section>

                {/* স্ট্যাটাস ট্যাব ও সার্চ */}
                <section className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                        {STATUS_TABS.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                                        isActive
                                            ? 'bg-brand text-white shadow-sm'
                                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-brand/50'
                                    }`}
                                >
                                    {tab.label} ({toBnDigits(tabCounts[tab.id] || 0)})
                                </button>
                            );
                        })}
                    </div>

                    <div className="relative md:w-72">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="অর্ডার কোড, ফোন বা এলাকা খুঁজুন..."
                            className="ui-input pl-9 text-xs"
                        />
                    </div>
                </section>

                {/* ডেলিভারি লিস্ট */}
                <section className="space-y-3">
                    {filteredOrders.length === 0 ? (
                        <div className="ui-card text-center py-10 space-y-2">
                            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                                {searchQuery.trim()
                                    ? 'আপনার সার্চের সাথে কোনো অর্ডার মেলেনি।'
                                    : 'এই ক্যাটাগরিতে কোনো ডেলিভারি অর্ডার নেই।'}
                            </p>
                            {searchQuery.trim() && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery('')}
                                    className="btn-outline text-xs py-1.5 px-3"
                                >
                                    সার্চ রিসেট করুন
                                </button>
                            )}
                        </div>
                    ) : (
                        filteredOrders.map((order) => {
                            const step = getProgressStep(order.status);
                            const hasGps =
                                order.latitude !== null &&
                                order.latitude !== undefined &&
                                order.latitude !== '' &&
                                order.longitude !== null &&
                                order.longitude !== undefined &&
                                order.longitude !== '';
                            const mapQuery = encodeURIComponent(
                                [order.address, order.area, 'চাঁপাইনবাবগঞ্জ'].filter(Boolean).join(', ')
                            );
                            const mapUrl = hasGps
                                ? `https://www.google.com/maps/dir/?api=1&destination=${order.latitude},${order.longitude}`
                                : `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
                            const isBusy = updatingCode === order.orderCode;

                            return (
                                <article key={order.orderCode} className="ui-card space-y-3">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <span className="badge-brand">{order.orderCode}</span>
                                                <span className={ORDER_STATUS_META[order.status]?.badgeClass || 'badge-brand'}>
                                                    {ORDER_STATUS_META[order.status]?.label || order.status}
                                                </span>
                                                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                                    {order.orderType === 'new_package' ? 'নতুন প্যাকেজ' : 'রিফিল'}
                                                </span>
                                            </div>
                                            <h2 className="font-bold text-base text-slate-900 dark:text-white mt-1.5">
                                                {order.customerName}
                                            </h2>
                                        </div>
                                        <p className="text-lg font-extrabold text-brand dark:text-orange-400 shrink-0">
                                            ৳{toBnDigits(order.totalPrice.toLocaleString('en-US'))}
                                        </p>
                                    </div>

                                    {/* মিনি প্রগ্রেস স্টেপার */}
                                    {step > 0 && (
                                        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                                            {['কনফার্মড', 'পথে আছে', 'সম্পন্ন'].map((label, idx) => {
                                                const active = step >= idx + 1;
                                                return (
                                                    <div key={label} className="space-y-1">
                                                        <div
                                                            className={`h-1.5 rounded-full transition-colors ${
                                                                active
                                                                    ? step === 3
                                                                        ? 'bg-emerald-500'
                                                                        : 'bg-brand'
                                                                    : 'bg-slate-200 dark:bg-slate-800'
                                                            }`}
                                                        />
                                                        <p
                                                            className={`text-[10px] font-medium ${
                                                                active
                                                                    ? 'text-slate-700 dark:text-slate-200'
                                                                    : 'text-slate-400 dark:text-slate-500'
                                                            }`}
                                                        >
                                                            {label}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                                        {(order.address || order.area) && (
                                            <p className="flex items-start gap-1.5">
                                                <MapPin className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
                                                <span>
                                                    {order.address || order.area}
                                                    {order.address && order.area && !order.address.includes(order.area)
                                                        ? ` (${order.area})`
                                                        : ''}
                                                </span>
                                            </p>
                                        )}
                                        <p>
                                            সিলিন্ডার:{' '}
                                            <strong>
                                                {order.brand} ({toBnDigits(order.weightKg)} কেজি) × {toBnDigits(order.quantity)}টি
                                            </strong>
                                            {order.assignedRider && ` • রাইডার: ${order.assignedRider}`}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        {order.customerPhone && (
                                            <a
                                                href={`tel:${order.customerPhone}`}
                                                className="btn-outline text-xs py-2 px-3"
                                            >
                                                <PhoneCall className="w-3.5 h-3.5" />
                                                <span>কল করুন</span>
                                            </a>
                                        )}

                                        {(hasGps || order.address || order.area) && (
                                            <a
                                                href={mapUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={`btn-outline text-xs py-2 px-3 ${
                                                    hasGps
                                                        ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                                                        : ''
                                                }`}
                                            >
                                                <Navigation className="w-3.5 h-3.5" />
                                                <span>{hasGps ? 'সঠিক ম্যাপ (GPS)' : 'ম্যাপ'}</span>
                                            </a>
                                        )}

                                        {(order.status === 'pending' || order.status === 'assigned') && (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => handleStatusChange(order, 'on_the_way')}
                                                className="btn-dark text-xs py-2 px-3.5 flex-1 disabled:opacity-60"
                                            >
                                                <Truck className="w-3.5 h-3.5" />
                                                <span>ডেলিভারি শুরু করুন</span>
                                            </button>
                                        )}

                                        {order.status === 'on_the_way' && (
                                            <button
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => openDeliveryConfirm(order)}
                                                className="btn-primary text-xs py-2 px-3.5 flex-1 disabled:opacity-60"
                                            >
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>ডেলিভারি সম্পন্ন & ক্যাশ নিন</span>
                                            </button>
                                        )}
                                    </div>
                                </article>
                            );
                        })
                    )}
                </section>
            </main>

            {/* ডেলিভারি কনফার্মেশন মোডাল */}
            {confirmOrder && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="delivery-confirm-title"
                >
                    <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-xl animate-slideUp">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <span className="badge-brand">{confirmOrder.orderCode}</span>
                                <h3
                                    id="delivery-confirm-title"
                                    className="text-lg font-bold text-slate-900 dark:text-white mt-1"
                                >
                                    ডেলিভারি কনফার্মেশন
                                </h3>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    গ্রাহক: {confirmOrder.customerName}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setConfirmOrder(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                aria-label="বন্ধ করুন"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-3.5 flex items-center justify-between">
                            <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                                আদায়কৃত COD পরিমাণ
                            </span>
                            <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
                                ৳{toBnDigits(confirmOrder.totalPrice.toLocaleString('en-US'))}
                            </span>
                        </div>

                        {confirmOrder.orderType === 'refill' && (
                            <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                <input
                                    type="checkbox"
                                    checked={emptyReturnedCheck}
                                    onChange={(e) => setEmptyReturnedCheck(e.target.checked)}
                                    className="w-4 h-4 accent-orange-600 rounded"
                                />
                                <div className="text-xs">
                                    <p className="font-semibold text-slate-800 dark:text-slate-100">
                                        খালি সিলিন্ডার বুঝে নেওয়া হয়েছে ({toBnDigits(confirmOrder.quantity)}টি)
                                    </p>
                                    <p className="text-slate-500 dark:text-slate-400">
                                        রিফিল অর্ডারের জন্য খালি সিলিন্ডার সংগ্রহ নিশ্চিত করুন
                                    </p>
                                </div>
                            </label>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setConfirmOrder(null)}
                                className="btn-outline text-xs py-2.5 px-4 flex-1"
                            >
                                বাতিল
                            </button>
                            <button
                                type="button"
                                onClick={submitDeliveryConfirm}
                                className="btn-primary text-xs py-2.5 px-4 flex-1"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                <span>কনফার্ম করুন</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}
