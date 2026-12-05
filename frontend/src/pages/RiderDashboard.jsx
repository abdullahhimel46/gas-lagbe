import { useEffect, useMemo, useState } from 'react';
import { Bike, CheckCircle2, MapPin, PhoneCall, Truck, Wallet } from 'lucide-react';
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

function normalizeRiderOrder(item) {
    const firstItem = Array.isArray(item?.items) && item.items.length > 0 ? item.items[0] : null;
    const quantity = Number(item?.quantity ?? firstItem?.quantity ?? 1) || 1;
    const totalPrice = Number(item?.totalPrice ?? item?.totalAmount ?? 0);

    return {
        ...item,
        orderCode: item?.orderCode || item?.trackingCode || (item?.id ? `GL-${item.id}` : ''),
        brand: item?.brand || firstItem?.brand || '',
        weightKg: item?.weightKg ?? firstItem?.weightKg ?? '',
        quantity,
        totalPrice,
        address: item?.address || item?.deliveryAddress || '',
        assignedRider: item?.assignedRider || item?.riderName || '',
    };
}

export default function RiderDashboard() {
    const auth = useAuth();
    const [orders, setOrders] = useState(() => getOrders());
    const [selectedRider, setSelectedRider] = useState('all');

    useEffect(() => {
        let cancelled = false;
        api.get('/orders')
            .then((res) => {
                if (cancelled) return;
                const list = res.data?.data || res.data?.orders;
                if (Array.isArray(list)) {
                    setOrders(list.map(normalizeRiderOrder));
                }
            })
            .catch(() => {
                // Demo/offline fallback already loaded from demoStore
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const riderOptions = useMemo(() => {
        const names = new Set(RIDERS);
        if (auth?.user?.name) names.add(auth.user.name);
        for (const o of orders) {
            if (o.assignedRider) names.add(o.assignedRider);
        }
        return Array.from(names);
    }, [orders, auth?.user?.name]);

    const visibleOrders = useMemo(() => {
        if (selectedRider === 'all') return orders;
        return orders.filter((o) => o.assignedRider === selectedRider);
    }, [orders, selectedRider]);

    const cashCollected = useMemo(
        () =>
            visibleOrders
                .filter((o) => o.status === 'delivered')
                .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0),
        [visibleOrders]
    );

    const activeCount = useMemo(
        () => visibleOrders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length,
        [visibleOrders]
    );

    const handleStatusChange = async (order, nextStatus) => {
        const orderCode = order.orderCode;
        setOrders((prev) =>
            prev.map((o) => (o.orderCode === orderCode ? { ...o, status: nextStatus } : o))
        );
        updateOrderStatus(orderCode, nextStatus);

        try {
            const payload = {
                status: nextStatus,
                ...(nextStatus === 'on_the_way' && auth?.user?.id ? { riderId: auth.user.id } : {}),
            };
            await api.patch(`/orders/${order.id || orderCode}/status`, payload);
        } catch {
            // Demo/offline fallback already updated in demoStore
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 app-container w-full py-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <span className="badge-brand">রাইডার ড্যাশবোর্ড</span>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            ডেলিভারি ও ক্যাশ কালেকশন
                        </h1>
                    </div>

                    <select
                        value={selectedRider}
                        onChange={(e) => setSelectedRider(e.target.value)}
                        aria-label="রাইডার বাছাই করুন"
                        className="ui-input sm:w-52"
                    >
                        <option value="all">সকল রাইডার</option>
                        {riderOptions.map((rider) => (
                            <option key={rider} value={rider}>
                                {rider}
                            </option>
                        ))}
                    </select>
                </div>

                {/* সামারি কার্ড */}
                <section className="grid grid-cols-2 gap-3">
                    <div className="ui-card flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand-soft dark:bg-orange-950/50 text-brand dark:text-orange-400 flex items-center justify-center shrink-0">
                            <Bike className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">চলমান ডেলিভারি</p>
                            <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                                {toBnDigits(activeCount)}টি
                            </p>
                        </div>
                    </div>

                    <div className="ui-card flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <Wallet className="w-5 h-5" />
                        </div>
                        <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400">ক্যাশ কালেকশন</p>
                            <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                                ৳{toBnDigits(cashCollected.toLocaleString('en-US'))}
                            </p>
                        </div>
                    </div>
                </section>

                {/* ডেলিভারি লিস্ট */}
                <section className="space-y-3">
                    {visibleOrders.length === 0 ? (
                        <div className="ui-card text-center py-8 text-sm text-slate-500 dark:text-slate-400">
                            এই রাইডারের জন্য এখনো কোনো ডেলিভারি অ্যাসাইন করা হয়নি।
                        </div>
                    ) : (
                        visibleOrders.map((order) => (
                            <article key={order.orderCode} className="ui-card space-y-3">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="badge-brand">{order.orderCode}</span>
                                            <span className={ORDER_STATUS_META[order.status]?.badgeClass || 'badge-brand'}>
                                                {ORDER_STATUS_META[order.status]?.label || order.status}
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

                                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                                    <p className="flex items-start gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
                                        <span>{order.address}</span>
                                    </p>
                                    <p>
                                        সিলিন্ডার: <strong>{order.brand} ({toBnDigits(order.weightKg)} কেজি) × {toBnDigits(order.quantity)}টি</strong>
                                        {order.assignedRider && ` • রাইডার: ${order.assignedRider}`}
                                    </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    <a
                                        href={`tel:${order.customerPhone}`}
                                        className="btn-outline text-xs py-2 px-3"
                                    >
                                        <PhoneCall className="w-3.5 h-3.5" />
                                        <span>কল করুন</span>
                                    </a>

                                    {(order.status === 'pending' || order.status === 'assigned') && (
                                        <button
                                            type="button"
                                            onClick={() => handleStatusChange(order, 'on_the_way')}
                                            className="btn-dark text-xs py-2 px-3.5 flex-1"
                                        >
                                            <Truck className="w-3.5 h-3.5" />
                                            <span>ডেলিভারি শুরু করুন</span>
                                        </button>
                                    )}

                                    {order.status === 'on_the_way' && (
                                        <button
                                            type="button"
                                            onClick={() => handleStatusChange(order, 'delivered')}
                                            className="btn-primary text-xs py-2 px-3.5 flex-1"
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>ডেলিভারি সম্পন্ন & ক্যাশ নিন</span>
                                        </button>
                                    )}
                                </div>
                            </article>
                        ))
                    )}
                </section>
            </main>

            <Footer />
        </div>
    );
}
