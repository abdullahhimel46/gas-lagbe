import { useMemo, useState } from 'react';
import {
    CheckCircle2,
    Flame,
    Package,
    ShoppingBag,
    Truck,
    Wallet,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import {
    assignRider,
    getCylinders,
    getOrders,
    ORDER_STATUS_META,
    RIDERS,
    toBnDigits,
    updateCylinderStockAndPrice,
    updateOrderStatus,
} from '../utils/demoStore';

export default function AdminDashboard() {
    const [orders, setOrders] = useState(() => getOrders());
    const [cylinders, setCylinders] = useState(() => getCylinders());
    const [savedToast, setSavedToast] = useState('');

    const showToast = (msg) => {
        setSavedToast(msg);
        setTimeout(() => setSavedToast(''), 2000);
    };

    const stats = useMemo(() => {
        const totalOrders = orders.length;
        const activeDeliveries = orders.filter((o) => o.status !== 'delivered').length;
        const todayCash = orders
            .filter((o) => o.status === 'delivered')
            .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
        const totalFilledStock = cylinders.reduce(
            (sum, c) => sum + (Number(c.filledStock) || 0),
            0
        );
        return { totalOrders, activeDeliveries, todayCash, totalFilledStock };
    }, [orders, cylinders]);

    const handleAssignRider = (orderCode, riderName) => {
        setOrders(assignRider(orderCode, riderName));
        showToast(`${orderCode}-এ রাইডার আপডেট হয়েছে`);
    };

    const handleStatusChange = (orderCode, status) => {
        setOrders(updateOrderStatus(orderCode, status));
        showToast(`${orderCode}-এর স্ট্যাটাস আপডেট হয়েছে`);
    };

    const handleStockPriceChange = (id, field, value) => {
        setCylinders(updateCylinderStockAndPrice(id, { [field]: value }));
    };

    const summaryCards = [
        {
            label: 'মোট অর্ডার',
            value: `${toBnDigits(stats.totalOrders)}টি`,
            icon: ShoppingBag,
            iconClass: 'text-brand dark:text-orange-400 bg-brand-soft dark:bg-orange-950/50',
        },
        {
            label: 'চলমান ডেলিভারি',
            value: `${toBnDigits(stats.activeDeliveries)}টি`,
            icon: Truck,
            iconClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
        },
        {
            label: 'আজকের ক্যাশ কালেকশন',
            value: `৳${toBnDigits(stats.todayCash.toLocaleString('en-US'))}`,
            icon: Wallet,
            iconClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
        },
        {
            label: 'মোট ভরা সিলিন্ডার স্টক',
            value: `${toBnDigits(stats.totalFilledStock)}টি`,
            icon: Flame,
            iconClass: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/50',
        },
    ];

    return (
        <div className="min-h-screen flex flex-col bg-canvas dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
            <Navbar />

            <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <span className="badge-brand">গোডাউন অ্যাডমিন প্যানেল</span>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            অর্ডার, রাইডার ও স্টক ম্যানেজমেন্ট
                        </h1>
                    </div>

                    {savedToast && (
                        <span className="badge-success gap-1.5 py-1 px-3">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {savedToast}
                        </span>
                    )}
                </div>

                {/* ১. সামারি কার্ড */}
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {summaryCards.map(({ label, value, icon: Icon, iconClass }) => (
                        <div key={label} className="ui-card flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}>
                                <Icon className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                                    {label}
                                </p>
                                <p className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                                    {value}
                                </p>
                            </div>
                        </div>
                    ))}
                </section>

                {/* ২. অর্ডার ও রাইডার ম্যানেজমেন্ট টেবিল */}
                <section className="ui-card p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                            সাম্প্রতিক অর্ডারসমূহ
                        </h2>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                            মোট {toBnDigits(orders.length)}টি অর্ডার
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm border-collapse">
                            <thead>
                                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs">
                                    <th className="py-2.5 pr-3">অর্ডার</th>
                                    <th className="py-2.5 px-3">গ্রাহক ও এলাকা</th>
                                    <th className="py-2.5 px-3">বিল</th>
                                    <th className="py-2.5 px-3">রাইডার অ্যাসাইন</th>
                                    <th className="py-2.5 pl-3">স্ট্যাটাস</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {orders.map((order) => (
                                    <tr key={order.orderCode} className="align-middle">
                                        <td className="py-3 pr-3 whitespace-nowrap">
                                            <span className="badge-brand">{order.orderCode}</span>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                                {order.brand} {toBnDigits(order.weightKg)} কেজি × {toBnDigits(order.quantity)}
                                            </p>
                                        </td>
                                        <td className="py-3 px-3 min-w-[170px]">
                                            <p className="font-semibold text-slate-900 dark:text-white">
                                                {order.customerName}
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                {order.customerPhone} • {order.area}
                                            </p>
                                        </td>
                                        <td className="py-3 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                            ৳{toBnDigits(order.totalPrice.toLocaleString('en-US'))}
                                        </td>
                                        <td className="py-3 px-3 min-w-[155px]">
                                            <select
                                                value={order.assignedRider}
                                                onChange={(e) =>
                                                    handleAssignRider(order.orderCode, e.target.value)
                                                }
                                                className="ui-input py-1.5 px-2.5 text-xs"
                                            >
                                                <option value="">রাইডার বাছাই করুন</option>
                                                {RIDERS.map((rider) => (
                                                    <option key={rider} value={rider}>
                                                        {rider}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                        <td className="py-3 pl-3 min-w-[150px]">
                                            <select
                                                value={order.status}
                                                onChange={(e) =>
                                                    handleStatusChange(order.orderCode, e.target.value)
                                                }
                                                className="ui-input py-1.5 px-2.5 text-xs"
                                            >
                                                {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                                                    <option key={key} value={key}>
                                                        {meta.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* ৩. দ্রুত স্টক ও দাম এডিটর */}
                <section className="ui-card p-4 sm:p-5 space-y-3">
                    <div className="flex items-center gap-2">
                        <Package className="w-5 h-5 text-brand" />
                        <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                            কুইক স্টক ও রিফিল মূল্য আপডেট
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {cylinders.map((item) => (
                            <div
                                key={item.id}
                                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 space-y-3"
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-900 dark:text-white">
                                        {item.brand}
                                    </span>
                                    <span className="badge-brand">
                                        {toBnDigits(item.weightKg)} কেজি
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="ui-label text-[11px]">ভরা স্টক</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={item.filledStock}
                                            onChange={(e) =>
                                                handleStockPriceChange(
                                                    item.id,
                                                    'filledStock',
                                                    e.target.value
                                                )
                                            }
                                            className="ui-input py-1.5 px-2 text-xs"
                                        />
                                    </div>
                                    <div>
                                        <label className="ui-label text-[11px]">খালি স্টক</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={item.emptyStock ?? 0}
                                            onChange={(e) =>
                                                handleStockPriceChange(
                                                    item.id,
                                                    'emptyStock',
                                                    e.target.value
                                                )
                                            }
                                            className="ui-input py-1.5 px-2 text-xs"
                                        />
                                    </div>
                                    <div>
                                        <label className="ui-label text-[11px]">রিফিল (৳)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={item.refillPrice}
                                            onChange={(e) =>
                                                handleStockPriceChange(
                                                    item.id,
                                                    'refillPrice',
                                                    e.target.value
                                                )
                                            }
                                            className="ui-input py-1.5 px-2 text-xs"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}
