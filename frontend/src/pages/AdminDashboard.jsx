import { useEffect, useMemo, useState } from 'react';
import {
    AlertTriangle,
    Building2,
    CheckCircle2,
    Eye,
    Flame,
    Minus,
    Package,
    PhoneCall,
    Plus,
    RotateCcw,
    Save,
    Search,
    ShoppingBag,
    Truck,
    Users,
    Wallet,
    X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import api from '../api/axios';
import useDeliveryAreas from '../hooks/useDeliveryAreas';
import {
    addOrder,
    assignRider,
    getCylinders,
    getOrders,
    ORDER_STATUS_META,
    resetDemoStore,
    RIDERS,
    settleRiderCash,
    toBnDigits,
    updateCylinderStockAndPrice,
    updateOrderStatus,
} from '../utils/demoStore';

const STATUS_SELECT_CLASSES = {
    pending: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
    assigned: 'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-300',
    on_the_way: 'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300',
    delivered: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300',
    cancelled: 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300',
};

const ORDER_FILTERS = [
    { key: 'all', label: 'সবগুলো' },
    { key: 'pending', label: 'পেন্ডিং' },
    { key: 'on_the_way', label: 'পথে আছে' },
    { key: 'delivered', label: 'ডেলিভারড' },
];

const INQUIRY_STATUS_META = {
    new: { label: 'নতুন', className: 'badge-brand' },
    contacted: { label: 'যোগাযোগ হয়েছে', className: 'badge-brand' },
    converted: { label: 'কনভার্টেড', className: 'badge-success' },
    closed: { label: 'বন্ধ', className: 'badge-danger' },
};

const DEFAULT_VISIBLE_LIMIT = 3;

function ShowMoreToggle({ total, expanded, onToggle }) {
    if (total <= DEFAULT_VISIBLE_LIMIT) return null;
    const remaining = total - DEFAULT_VISIBLE_LIMIT;
    return (
        <div className="pt-2 flex justify-center">
            <button
                type="button"
                onClick={onToggle}
                className="btn-outline py-1.5 px-4 text-xs cursor-pointer"
            >
                {expanded ? 'কম দেখুন' : `আরও দেখুন (${toBnDigits(remaining)}টি বাকি)`}
            </button>
        </div>
    );
}

function normalizeAdminOrder(item) {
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
        area: item?.area || item?.areaName || 'সদর',
        address: item?.address || item?.deliveryAddress || '',
        assignedRider: item?.assignedRider || item?.riderName || '',
    };
}

export default function AdminDashboard() {
    const deliveryAreas = useDeliveryAreas();
    const areas = Array.isArray(deliveryAreas) ? deliveryAreas : [];

    const [activeTab, setActiveTab] = useState('orders');
    const [orders, setOrders] = useState(() => getOrders());
    const [cylinders, setCylinders] = useState(() => getCylinders());
    const [ridersList, setRidersList] = useState(() =>
        RIDERS.map((name) => ({ id: null, name }))
    );
    const [inquiries, setInquiries] = useState([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [manualModalOpen, setManualModalOpen] = useState(false);
    const [manualForm, setManualForm] = useState({
        customerName: '',
        phone: '',
        area: 'সদর',
        address: '',
        cylinderId: 1,
        orderType: 'refill',
        quantity: 1,
    });
    const [manualSubmitting, setManualSubmitting] = useState(false);
    const [savingCylinderId, setSavingCylinderId] = useState(null);
    const [savedToast, setSavedToast] = useState('');
    const [expandedTabs, setExpandedTabs] = useState({
        orders: false,
        inventory: false,
        riders: false,
        b2b: false,
    });

    const toggleExpand = (tabKey) => {
        setExpandedTabs((prev) => ({ ...prev, [tabKey]: !prev[tabKey] }));
    };

    const showToast = (msg) => {
        setSavedToast(msg);
        setTimeout(() => setSavedToast(''), 2500);
    };

    useEffect(() => {
        let cancelled = false;

        Promise.allSettled([
            api.get('/orders'),
            api.get('/cylinders'),
            api.get('/b2b-inquiries'),
            api.get('/auth/riders'),
        ]).then(([ordersRes, cylindersRes, inquiriesRes, ridersRes]) => {
            if (cancelled) return;

            if (ordersRes.status === 'fulfilled') {
                const list = ordersRes.value?.data?.data || ordersRes.value?.data?.orders;
                if (Array.isArray(list)) {
                    setOrders(list.map(normalizeAdminOrder));
                }
            }

            if (cylindersRes.status === 'fulfilled') {
                const list = cylindersRes.value?.data?.data;
                if (Array.isArray(list) && list.length > 0) {
                    setCylinders(list);
                }
            }

            if (inquiriesRes.status === 'fulfilled') {
                const list = inquiriesRes.value?.data?.data;
                if (Array.isArray(list)) {
                    setInquiries(list);
                }
            }

            if (ridersRes.status === 'fulfilled') {
                const list = ridersRes.value?.data?.data;
                if (Array.isArray(list) && list.length > 0) {
                    setRidersList(list);
                }
            }
        });

        return () => {
            cancelled = true;
        };
    }, []);

    const stats = useMemo(() => {
        const totalOrders = orders.length;
        const activeDeliveries = orders.filter(
            (o) => o.status !== 'delivered' && o.status !== 'cancelled'
        ).length;
        const todayCash = orders
            .filter((o) => o.status === 'delivered')
            .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
        const totalFilledStock = cylinders.reduce(
            (sum, c) => sum + (Number(c.filledStock) || 0),
            0
        );
        return { totalOrders, activeDeliveries, todayCash, totalFilledStock };
    }, [orders, cylinders]);

    const filteredOrders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return orders.filter((order) => {
            const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
            if (!matchesStatus) return false;
            if (!q) return true;
            return (
                String(order.orderCode || '').toLowerCase().includes(q) ||
                String(order.customerPhone || '').toLowerCase().includes(q) ||
                String(order.customerName || '').toLowerCase().includes(q)
            );
        });
    }, [orders, statusFilter, searchQuery]);

    const handleAssignRider = async (order, riderName) => {
        const orderCode = order.orderCode;
        const matchedRider = ridersList.find((r) => r.name === riderName);
        const nextStatus = riderName && order.status === 'pending' ? 'on_the_way' : order.status;

        setOrders((prev) =>
            prev.map((o) =>
                o.orderCode === orderCode
                    ? {
                          ...o,
                          assignedRider: riderName,
                          riderId: matchedRider?.id ?? null,
                          status: nextStatus,
                      }
                    : o
            )
        );
        assignRider(orderCode, riderName);

        try {
            await api.patch(`/orders/${order.id || orderCode}/status`, {
                status: nextStatus,
                riderId: matchedRider?.id ?? null,
            });
            showToast(`${orderCode}-এ রাইডার আপডেট হয়েছে`);
        } catch {
            showToast(`${orderCode}-এ রাইডার লোকালি আপডেট হয়েছে`);
        }
    };

    const handleStatusChange = async (order, status) => {
        const orderCode = order.orderCode;
        setOrders((prev) =>
            prev.map((o) => (o.orderCode === orderCode ? { ...o, status } : o))
        );
        updateOrderStatus(orderCode, status);

        try {
            await api.patch(`/orders/${order.id || orderCode}/status`, { status });
            showToast(`${orderCode}-এর স্ট্যাটাস আপডেট হয়েছে`);
        } catch {
            showToast(`${orderCode}-এর স্ট্যাটাস লোকালি আপডেট হয়েছে`);
        }
    };

    const handleLocalCylinderChange = (id, field, value) => {
        const cleanVal = Math.max(0, Math.floor(Number(value) || 0));
        setCylinders((prev) =>
            prev.map((c) => (c.id === id ? { ...c, [field]: cleanVal } : c))
        );
    };

    const handleSaveCylinder = async (item) => {
        const payload = {
            filledStock: Math.max(0, Math.floor(Number(item.filledStock) || 0)),
            emptyStock: Math.max(0, Math.floor(Number(item.emptyStock) || 0)),
            refillPrice: Math.max(0, Math.floor(Number(item.refillPrice) || 0)),
            newPackagePrice: Math.max(0, Math.floor(Number(item.newPackagePrice) || 0)),
        };

        setSavingCylinderId(item.id);
        updateCylinderStockAndPrice(item.id, payload);

        try {
            await api.patch(`/cylinders/${item.id}`, payload);
        } catch {
            // Demo/offline fallback already saved in demoStore
        } finally {
            setSavingCylinderId(null);
            showToast(`${item.brand} ${toBnDigits(item.weightKg)} কেজি স্টক ও দাম আপডেট হয়েছে!`);
        }
    };

    const riderLedger = useMemo(() => {
        const names = new Set(RIDERS);
        for (const o of orders) {
            if (o.assignedRider) names.add(o.assignedRider);
        }
        return Array.from(names).map((name) => {
            const riderOrders = orders.filter((o) => o.assignedRider === name);
            const activeCount = riderOrders.filter(
                (o) => o.status !== 'delivered' && o.status !== 'cancelled'
            ).length;
            const deliveredOrders = riderOrders.filter((o) => o.status === 'delivered');
            const unsettledCash = deliveredOrders
                .filter((o) => !o.cashSettled)
                .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
            return {
                name,
                activeCount,
                deliveredCount: deliveredOrders.length,
                unsettledCash,
            };
        });
    }, [orders]);

    const handleSettleCash = (riderName) => {
        setOrders((prev) =>
            prev.map((o) =>
                o.assignedRider === riderName && o.status === 'delivered'
                    ? { ...o, cashSettled: true }
                    : o
            )
        );
        settleRiderCash(riderName);
        showToast(`${riderName}-এর ক্যাশ বুঝে নেওয়া হয়েছে`);
    };

    const handleInquiryStatusChange = async (id, status) => {
        setInquiries((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
        try {
            await api.patch(`/b2b-inquiries/${id}`, { status });
            showToast('B2B লিড স্ট্যাটাস আপডেট হয়েছে');
        } catch {
            showToast('স্ট্যাটাস আপডেট করা যায়নি');
        }
    };

    const handleCreateManualOrder = async (e) => {
        e.preventDefault();
        if (!manualForm.customerName.trim() || !manualForm.phone.trim() || !manualForm.address.trim()) {
            return;
        }

        const cyl =
            cylinders.find((c) => Number(c.id) === Number(manualForm.cylinderId)) || cylinders[0];
        if (!cyl) return;

        const qty = Math.max(1, Number(manualForm.quantity) || 1);
        const unitPrice =
            manualForm.orderType === 'new_package' ? cyl.newPackagePrice : cyl.refillPrice;
        const payload = {
            cylinderId: cyl.id,
            brand: cyl.brand,
            weightKg: cyl.weightKg,
            orderType: manualForm.orderType,
            quantity: qty,
            totalPrice: Number(unitPrice || 0) * qty,
            customerName: manualForm.customerName.trim(),
            phone: manualForm.phone.trim(),
            area: manualForm.area || 'সদর',
            address: manualForm.address.trim(),
            paymentMethod: 'COD',
        };

        setManualSubmitting(true);
        try {
            const res = await api.post('/orders', payload);
            const serverOrder = res.data?.order || null;
            const saved = addOrder({
                ...payload,
                ...(serverOrder?.trackingCode ? { orderCode: serverOrder.trackingCode } : {}),
            });
            setOrders((prev) => [
                serverOrder ? normalizeAdminOrder({ ...payload, ...serverOrder }) : saved,
                ...prev,
            ]);
            showToast('ম্যানুয়াল অর্ডার যুক্ত হয়েছে');
        } catch {
            const saved = addOrder(payload);
            setOrders((prev) => [saved, ...prev]);
            showToast('ম্যানুয়াল অর্ডার ডেমো স্টোরে যুক্ত হয়েছে');
        } finally {
            setManualSubmitting(false);
            setManualModalOpen(false);
            setManualForm({
                customerName: '',
                phone: '',
                area: areas[0] || 'সদর',
                address: '',
                cylinderId: cyl.id,
                orderType: 'refill',
                quantity: 1,
            });
        }
    };

    const handleResetDemo = () => {
        const reset = resetDemoStore();
        setOrders(reset.orders);
        setCylinders(reset.cylinders);
        setStatusFilter('all');
        setSearchQuery('');
        showToast('ডেমো ডাটা রিসেট হয়েছে');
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

            <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6 space-y-5">
                {/* হেডার ও ডেমো রিসেট */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <span className="badge-brand">গোডাউন অ্যাডমিন প্যানেল</span>
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                            অর্ডার, রাইডার ও স্টক ম্যানেজমেন্ট
                        </h1>
                    </div>

                    <div className="flex items-center gap-2">
                        {savedToast && (
                            <span className="badge-success gap-1.5 py-1.5 px-3">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {savedToast}
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={handleResetDemo}
                            className="btn-outline inline-flex items-center gap-1.5 py-1.5 px-3 text-xs cursor-pointer"
                            title="ডেমো ডাটা রিসেট করুন"
                        >
                            <RotateCcw className="w-3.5 h-3.5" />
                            ডেমো রিসেট
                        </button>
                    </div>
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

                {/* ২. ট্যাব নেভিগেশন */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                    {[
                        { key: 'orders', label: `অর্ডার (${toBnDigits(orders.length)})`, icon: ShoppingBag },
                        { key: 'inventory', label: `স্টক ও দাম (${toBnDigits(cylinders.length)})`, icon: Package },
                        { key: 'riders', label: 'রাইডার ও ক্যাশ', icon: Users },
                        { key: 'b2b', label: `B2B লিডস (${toBnDigits(inquiries.length)})`, icon: Building2 },
                    ].map(({ key, label, icon: Icon }) => {
                        const active = activeTab === key;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setActiveTab(key)}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                                    active
                                        ? 'bg-orange-600 text-white shadow-sm'
                                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-orange-300'
                                }`}
                            >
                                <Icon className="w-4 h-4" />
                                {label}
                            </button>
                        );
                    })}
                </div>

                {/* ৩. অর্ডার ম্যানেজমেন্ট ট্যাব */}
                {activeTab === 'orders' && (
                    <section className="ui-card p-4 sm:p-5 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                                {ORDER_FILTERS.map((f) => (
                                    <button
                                        key={f.key}
                                        type="button"
                                        onClick={() => setStatusFilter(f.key)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                                            statusFilter === f.key
                                                ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300 border border-orange-300 dark:border-orange-800'
                                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-60">
                                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="অর্ডার কোড বা ফোন নম্বর..."
                                        className="ui-input pl-9 py-1.5 text-xs"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setManualModalOpen(true)}
                                    className="btn-primary inline-flex items-center gap-1.5 py-1.5 px-3 text-xs shrink-0 cursor-pointer"
                                >
                                    <Plus className="w-3.5 h-3.5" />
                                    ম্যানুয়াল অর্ডার
                                </button>
                            </div>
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
                                    {filteredOrders.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="py-8 text-center text-sm text-slate-500 dark:text-slate-400"
                                            >
                                                কোনো অর্ডার পাওয়া যায়নি।
                                            </td>
                                        </tr>
                                    ) : (
                                        (expandedTabs.orders
                                            ? filteredOrders
                                            : filteredOrders.slice(0, DEFAULT_VISIBLE_LIMIT)
                                        ).map((order) => (
                                            <tr key={order.orderCode} className="align-middle">
                                                <td className="py-3 pr-3 whitespace-nowrap">
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedOrder(order)}
                                                            className="badge-brand inline-flex items-center gap-1 hover:opacity-80 cursor-pointer"
                                                            title="বিস্তারিত দেখুন"
                                                        >
                                                            {order.orderCode}
                                                            <Eye className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                                                        {order.brand} {toBnDigits(order.weightKg)} কেজি × {toBnDigits(order.quantity)}
                                                    </p>
                                                </td>
                                                <td className="py-3 px-3 min-w-[180px]">
                                                    <p className="font-semibold text-slate-900 dark:text-white">
                                                        {order.customerName}
                                                    </p>
                                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                                                        <span>{order.customerPhone}</span>
                                                        {order.customerPhone && (
                                                            <a
                                                                href={`tel:${order.customerPhone}`}
                                                                title="গ্রাহককে কল করুন"
                                                                className="text-emerald-600 dark:text-emerald-400 hover:scale-110 transition"
                                                            >
                                                                <PhoneCall className="w-3.5 h-3.5" />
                                                            </a>
                                                        )}
                                                        <span>• {order.area}</span>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-3 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                                                    ৳{toBnDigits((Number(order.totalPrice) || 0).toLocaleString('en-US'))}
                                                </td>
                                                <td className="py-3 px-3 min-w-[155px]">
                                                    <select
                                                        value={order.assignedRider}
                                                        onChange={(e) =>
                                                            handleAssignRider(order, e.target.value)
                                                        }
                                                        className="ui-input py-1.5 px-2.5 text-xs"
                                                    >
                                                        <option value="">রাইডার বাছাই করুন</option>
                                                        {ridersList.map((rider) => (
                                                            <option key={rider.id || rider.name} value={rider.name}>
                                                                {rider.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                                <td className="py-3 pl-3 min-w-[150px]">
                                                    <select
                                                        value={order.status}
                                                        onChange={(e) =>
                                                            handleStatusChange(order, e.target.value)
                                                        }
                                                        className={`ui-input py-1.5 px-2.5 text-xs font-semibold ${
                                                            STATUS_SELECT_CLASSES[order.status] || ''
                                                        }`}
                                                    >
                                                        {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
                                                            <option key={key} value={key}>
                                                                {meta.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <ShowMoreToggle
                            total={filteredOrders.length}
                            expanded={expandedTabs.orders}
                            onToggle={() => toggleExpand('orders')}
                        />
                    </section>
                )}

                {/* ৪. গোডাউন স্টক ও দাম ট্যাব */}
                {activeTab === 'inventory' && (
                    <section className="ui-card p-4 sm:p-5 space-y-4">
                        <div className="flex items-center gap-2">
                            <Package className="w-5 h-5 text-brand" />
                            <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                                কুইক স্টক ও মূল্য আপডেট
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                            {(expandedTabs.inventory
                                ? cylinders
                                : cylinders.slice(0, DEFAULT_VISIBLE_LIMIT)
                            ).map((item) => {
                                const isLowStock = Number(item.filledStock) < 10;
                                return (
                                    <div
                                        key={item.id}
                                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div>
                                                <span className="font-bold text-slate-900 dark:text-white">
                                                    {item.brand}
                                                </span>
                                                <span className="badge-brand ml-2">
                                                    {toBnDigits(item.weightKg)} কেজি
                                                </span>
                                            </div>
                                            {isLowStock && (
                                                <span className="badge-danger inline-flex items-center gap-1">
                                                    <AlertTriangle className="w-3 h-3" />
                                                    স্টক কম!
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5">
                                            {[
                                                { field: 'filledStock', label: 'ভরা স্টক' },
                                                { field: 'emptyStock', label: 'খালি স্টক' },
                                            ].map(({ field, label }) => (
                                                <div key={field}>
                                                    <label className="ui-label text-[11px]">{label}</label>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleLocalCylinderChange(
                                                                    item.id,
                                                                    field,
                                                                    Math.max(0, (Number(item[field]) || 0) - 1)
                                                                )
                                                            }
                                                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                                        >
                                                            <Minus className="w-3 h-3" />
                                                        </button>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={item[field] ?? 0}
                                                            onChange={(e) =>
                                                                handleLocalCylinderChange(
                                                                    item.id,
                                                                    field,
                                                                    e.target.value
                                                                )
                                                            }
                                                            className="ui-input py-1 px-2 text-xs text-center"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleLocalCylinderChange(
                                                                    item.id,
                                                                    field,
                                                                    (Number(item[field]) || 0) + 1
                                                                )
                                                            }
                                                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                                                        >
                                                            <Plus className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-2 gap-2.5">
                                            <div>
                                                <label className="ui-label text-[11px]">রিফিল (৳)</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={item.refillPrice ?? 0}
                                                    onChange={(e) =>
                                                        handleLocalCylinderChange(
                                                            item.id,
                                                            'refillPrice',
                                                            e.target.value
                                                        )
                                                    }
                                                    className="ui-input py-1.5 px-2 text-xs"
                                                />
                                            </div>
                                            <div>
                                                <label className="ui-label text-[11px]">নতুন প্যাকেজ (৳)</label>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={item.newPackagePrice ?? 0}
                                                    onChange={(e) =>
                                                        handleLocalCylinderChange(
                                                            item.id,
                                                            'newPackagePrice',
                                                            e.target.value
                                                        )
                                                    }
                                                    className="ui-input py-1.5 px-2 text-xs"
                                                />
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={savingCylinderId === item.id}
                                            onClick={() => handleSaveCylinder(item)}
                                            className="btn-primary w-full flex items-center justify-center gap-1.5 py-2 text-xs cursor-pointer disabled:opacity-60"
                                        >
                                            <Save className="w-3.5 h-3.5" />
                                            {savingCylinderId === item.id
                                                ? 'সেভ হচ্ছে...'
                                                : 'পরিবর্তন সেভ করুন'}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>

                        <ShowMoreToggle
                            total={cylinders.length}
                            expanded={expandedTabs.inventory}
                            onToggle={() => toggleExpand('inventory')}
                        />
                    </section>
                )}

                {/* ৫. রাইডার ও ক্যাশ লেজার ট্যাব */}
                {activeTab === 'riders' && (
                    <section className="ui-card p-4 sm:p-5 space-y-4">
                        <div className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-brand" />
                            <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                                রাইডার ও ক্যাশ হিসাব
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                            {(expandedTabs.riders
                                ? riderLedger
                                : riderLedger.slice(0, DEFAULT_VISIBLE_LIMIT)
                            ).map((r) => (
                                <div
                                    key={r.name}
                                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 space-y-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-slate-900 dark:text-white">
                                            {r.name}
                                        </span>
                                        <span className="badge-brand">
                                            চলমান {toBnDigits(r.activeCount)}টি
                                        </span>
                                    </div>

                                    <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                                        <p>ডেলিভারি সম্পন্ন: {toBnDigits(r.deliveredCount)}টি</p>
                                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                            হাতে জমা ক্যাশ: ৳{toBnDigits(r.unsettledCash.toLocaleString('en-US'))}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={r.unsettledCash <= 0}
                                        onClick={() => handleSettleCash(r.name)}
                                        className="btn-primary w-full py-2 text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        ক্যাশ বুঝে নিলাম (Settle Cash)
                                    </button>
                                </div>
                            ))}
                        </div>

                        <ShowMoreToggle
                            total={riderLedger.length}
                            expanded={expandedTabs.riders}
                            onToggle={() => toggleExpand('riders')}
                        />
                    </section>
                )}

                {/* ৬. B2B ও রেস্তোরাঁ ইনকোয়ারি ট্যাব */}
                {activeTab === 'b2b' && (
                    <section className="ui-card p-4 sm:p-5 space-y-4">
                        <div className="flex items-center gap-2">
                            <Building2 className="w-5 h-5 text-brand" />
                            <h2 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                                B2B ও রেস্তোরাঁ ইনকোয়ারি
                            </h2>
                        </div>

                        {inquiries.length === 0 ? (
                            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                                এখনো কোনো B2B ইনকোয়ারি আসেনি।
                            </p>
                        ) : (
                            <div className="divide-y divide-slate-100 dark:divide-slate-800">
                                {(expandedTabs.b2b
                                    ? inquiries
                                    : inquiries.slice(0, DEFAULT_VISIBLE_LIMIT)
                                ).map((inq) => (
                                    <div
                                        key={inq.id}
                                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-bold text-sm text-slate-900 dark:text-white">
                                                    {inq.businessName}
                                                </span>
                                                <span className={INQUIRY_STATUS_META[inq.status]?.className || 'badge-brand'}>
                                                    {INQUIRY_STATUS_META[inq.status]?.label || inq.status}
                                                </span>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                                <span>{inq.contactName}</span>
                                                <span>• {inq.phone}</span>
                                                <a
                                                    href={`tel:${inq.phone}`}
                                                    className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1"
                                                >
                                                    <PhoneCall className="w-3.5 h-3.5" />
                                                    কল
                                                </a>
                                                {inq.areaName && <span>• {inq.areaName}</span>}
                                                {inq.estimatedQty && (
                                                    <span>• চাহিদা: {toBnDigits(inq.estimatedQty)}টি</span>
                                                )}
                                            </div>
                                            {inq.message && (
                                                <p className="text-xs text-slate-600 dark:text-slate-300">
                                                    {inq.message}
                                                </p>
                                            )}
                                        </div>

                                        <select
                                            value={inq.status}
                                            onChange={(e) => handleInquiryStatusChange(inq.id, e.target.value)}
                                            className="ui-input py-1.5 px-2.5 text-xs w-full sm:w-40"
                                        >
                                            {Object.entries(INQUIRY_STATUS_META).map(([key, meta]) => (
                                                <option key={key} value={key}>
                                                    {meta.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                        )}

                        <ShowMoreToggle
                            total={inquiries.length}
                            expanded={expandedTabs.b2b}
                            onToggle={() => toggleExpand('b2b')}
                        />
                    </section>
                )}
            </main>

            {/* + ম্যানুয়াল অর্ডার মডাল */}
            {manualModalOpen && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setManualModalOpen(false)}
                >
                    <form
                        onSubmit={handleCreateManualOrder}
                        className="ui-card max-w-md w-full p-5 space-y-3.5"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                            <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                + ম্যানুয়াল অর্ডার এন্ট্রি
                            </h3>
                            <button
                                type="button"
                                onClick={() => setManualModalOpen(false)}
                                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="ui-label text-xs">গ্রাহকের নাম</label>
                                <input
                                    required
                                    value={manualForm.customerName}
                                    onChange={(e) =>
                                        setManualForm((p) => ({ ...p, customerName: e.target.value }))
                                    }
                                    className="ui-input py-1.5 text-xs"
                                    placeholder="মোঃ করিম"
                                />
                            </div>
                            <div>
                                <label className="ui-label text-xs">মোবাইল নম্বর</label>
                                <input
                                    required
                                    value={manualForm.phone}
                                    onChange={(e) =>
                                        setManualForm((p) => ({ ...p, phone: e.target.value }))
                                    }
                                    className="ui-input py-1.5 text-xs"
                                    placeholder="017XXXXXXXX"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="ui-label text-xs">এলাকা</label>
                                <select
                                    value={manualForm.area}
                                    onChange={(e) =>
                                        setManualForm((p) => ({ ...p, area: e.target.value }))
                                    }
                                    className="ui-input py-1.5 text-xs"
                                >
                                    {areas.map((a) => (
                                        <option key={a} value={a}>
                                            {a}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="ui-label text-xs">সিলিন্ডার</label>
                                <select
                                    value={manualForm.cylinderId}
                                    onChange={(e) =>
                                        setManualForm((p) => ({ ...p, cylinderId: Number(e.target.value) }))
                                    }
                                    className="ui-input py-1.5 text-xs"
                                >
                                    {cylinders.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.brand} {toBnDigits(c.weightKg)} কেজি
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div>
                                <label className="ui-label text-xs">অর্ডারের ধরন</label>
                                <select
                                    value={manualForm.orderType}
                                    onChange={(e) =>
                                        setManualForm((p) => ({ ...p, orderType: e.target.value }))
                                    }
                                    className="ui-input py-1.5 text-xs"
                                >
                                    <option value="refill">রিফিল</option>
                                    <option value="new_package">নতুন প্যাকেজ</option>
                                </select>
                            </div>
                            <div>
                                <label className="ui-label text-xs">পরিমাণ</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={manualForm.quantity}
                                    onChange={(e) =>
                                        setManualForm((p) => ({ ...p, quantity: e.target.value }))
                                    }
                                    className="ui-input py-1.5 text-xs"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="ui-label text-xs">বিস্তারিত ঠিকানা</label>
                            <input
                                required
                                value={manualForm.address}
                                onChange={(e) =>
                                    setManualForm((p) => ({ ...p, address: e.target.value }))
                                }
                                className="ui-input py-1.5 text-xs"
                                placeholder="বাসা/দোকান নম্বর, রোড..."
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={manualSubmitting}
                            className="btn-primary w-full py-2 text-xs cursor-pointer disabled:opacity-60"
                        >
                            {manualSubmitting ? 'অর্ডার তৈরি হচ্ছে...' : 'অর্ডার কনফার্ম করুন'}
                        </button>
                    </form>
                </div>
            )}

            {/* অর্ডার ডিটেইলস মডাল */}
            {selectedOrder && (
                <div
                    className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setSelectedOrder(null)}
                >
                    <div
                        className="ui-card max-w-md w-full p-5 space-y-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                            <div>
                                <span className="badge-brand">{selectedOrder.orderCode}</span>
                                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                                    অর্ডার বিস্তারিত
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedOrder(null)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-2 text-sm">
                            <p>
                                <span className="text-slate-500 dark:text-slate-400">গ্রাহক:</span>{' '}
                                <strong>{selectedOrder.customerName}</strong> ({selectedOrder.customerPhone})
                            </p>
                            <p>
                                <span className="text-slate-500 dark:text-slate-400">এলাকা ও ঠিকানা:</span>{' '}
                                {selectedOrder.area}
                                {selectedOrder.address ? ` — ${selectedOrder.address}` : ''}
                            </p>
                            <p>
                                <span className="text-slate-500 dark:text-slate-400">সিলিন্ডার:</span>{' '}
                                {selectedOrder.brand} {toBnDigits(selectedOrder.weightKg)} কেজি ×{' '}
                                {toBnDigits(selectedOrder.quantity)}
                            </p>
                            <p>
                                <span className="text-slate-500 dark:text-slate-400">মোট বিল:</span>{' '}
                                <strong className="text-orange-600 dark:text-orange-400">
                                    ৳{toBnDigits((Number(selectedOrder.totalPrice) || 0).toLocaleString('en-US'))}
                                </strong>{' '}
                                ({selectedOrder.paymentMethod || 'COD'})
                            </p>
                            <p>
                                <span className="text-slate-500 dark:text-slate-400">রাইডার:</span>{' '}
                                {selectedOrder.assignedRider || 'এখনো নির্ধারিত হয়নি'}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}
