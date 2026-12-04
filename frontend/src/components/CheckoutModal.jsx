import { useState } from 'react';
import { CheckCircle2, Minus, Plus, Truck, X } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { addOrder, toBnDigits } from '../utils/demoStore';

export default function CheckoutModal({ cylinder, orderType, onClose, onOrderCreated }) {
    const auth = useAuth();
    const [formData, setFormData] = useState({
        customerName: auth?.user?.name || '',
        phone: auth?.user?.phone || '',
        address: auth?.user?.address || '',
        quantity: 1,
    });
    const [submitting, setSubmitting] = useState(false);
    const [createdOrder, setCreatedOrder] = useState(null);
    const [error, setError] = useState('');
    const [isAuthError, setIsAuthError] = useState(false);

    if (!cylinder) return null;

    const unitPrice =
        orderType === 'refill' ? cylinder.refillPrice : cylinder.newPackagePrice;
    const maxQty = Math.max(1, cylinder.filledStock || 1);
    const totalPrice = unitPrice * formData.quantity;
    const orderTypeLabel =
        orderType === 'refill'
            ? 'গ্যাস রিফিল (খালি সিলিন্ডার বদল)'
            : 'নতুন সিলিন্ডার প্যাকেজ';

    const updateQuantity = (delta) => {
        setFormData((prev) => ({
            ...prev,
            quantity: Math.min(maxQty, Math.max(1, prev.quantity + delta)),
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        setIsAuthError(false);

        const payload = {
            cylinderId: cylinder.id,
            brand: cylinder.brand,
            weightKg: cylinder.weightKg,
            orderType,
            quantity: formData.quantity,
            totalPrice,
            customerName: formData.customerName.trim(),
            phone: formData.phone.trim(),
            address: formData.address.trim(),
            paymentMethod: 'COD',
        };

        try {
            const res = await api.post('/orders', payload);
            const serverOrder = res.data?.order || null;
            const saved = addOrder({
                ...payload,
                ...(serverOrder?.trackingCode ? { orderCode: serverOrder.trackingCode } : {}),
            });
            setCreatedOrder(saved);
            onOrderCreated?.(saved);
        } catch (err) {
            if (err.response?.status === 401) {
                setIsAuthError(true);
                setError('অর্ডার করতে অনুগ্রহ করে প্রথমে লগইন করুন।');
            } else if (err.response?.data?.message) {
                setError(err.response.data.message);
            } else {
                console.log('অফলাইন ডেমো মোডে অর্ডার সংরক্ষিত:', err.message);
                const saved = addOrder(payload);
                setCreatedOrder(saved);
                onOrderCreated?.(saved);
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={onClose}
        >
            <div
                className="bg-white dark:bg-slate-900 w-full max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-xl border border-transparent dark:border-slate-800 space-y-4 max-h-[92vh] overflow-y-auto animate-slide-up"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="badge-brand">
                                {toBnDigits(cylinder.weightKg)} কেজি
                            </span>
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                                {orderTypeLabel}
                            </span>
                        </div>
                        <h3 className="font-bold text-lg text-slate-900 dark:text-white mt-1">
                            {cylinder.brand} এলপিজি সিলিন্ডার
                        </h3>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="বন্ধ করুন"
                        className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition cursor-pointer shrink-0"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {createdOrder ? (
                    <div className="py-5 text-center space-y-3.5 animate-slide-up">
                        <div className="relative w-16 h-16 mx-auto">
                            <img
                                src="/logo.jpg"
                                alt="গ্যাস লাগবে"
                                className="w-16 h-16 rounded-2xl object-cover shadow-md border border-slate-200 dark:border-slate-700"
                            />
                            <CheckCircle2 className="w-6 h-6 text-emerald-500 bg-white dark:bg-slate-900 rounded-full absolute -bottom-1 -right-1 shadow-xs" />
                        </div>
                        <div className="space-y-1">
                            <span className="badge-brand">
                                অর্ডার কোড: {createdOrder.orderCode}
                            </span>
                            <h4 className="font-bold text-xl text-slate-900 dark:text-white">
                                অর্ডার কনফার্ম হয়েছে!
                            </h4>
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                অর্ডার ট্র্যাক করতে কোডটি ({createdOrder.orderCode}) বা আপনার মোবাইল নম্বর ব্যবহার করুন।
                            </p>
                        </div>

                        <div className="ui-card bg-slate-50 dark:bg-slate-800/70 text-left text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                            <div className="flex justify-between gap-2">
                                <span>সিলিন্ডার:</span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                    {cylinder.brand} ({toBnDigits(cylinder.weightKg)} কেজি) ×{' '}
                                    {toBnDigits(formData.quantity)}টি
                                </span>
                            </div>
                            <div className="flex justify-between gap-2">
                                <span>পেমেন্ট পদ্ধতি:</span>
                                <span className="font-semibold text-slate-900 dark:text-white">
                                    ক্যাশ অন ডেলিভারি (bKash / Nagad / নগদ)
                                </span>
                            </div>
                            <div className="flex justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-700">
                                <span className="font-semibold text-slate-700 dark:text-slate-200">সর্বমোট বিল:</span>
                                <span className="font-bold text-sm text-brand dark:text-orange-400">
                                    ৳{toBnDigits(totalPrice.toLocaleString('en-US'))}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                            <Truck className="w-4 h-4" />
                            <span>ফ্রি সেফটি ও লিকেজ চেকআপ অন্তর্ভুক্ত</span>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-primary w-full text-sm"
                        >
                            ঠিক আছে
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-3.5">
                        <div>
                            <label htmlFor="customerName" className="ui-label">
                                আপনার নাম
                            </label>
                            <input
                                id="customerName"
                                type="text"
                                required
                                placeholder="যেমন: আব্দুল্লাহ হিমেল"
                                value={formData.customerName}
                                onChange={(e) =>
                                    setFormData({ ...formData, customerName: e.target.value })
                                }
                                className="ui-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="customerPhone" className="ui-label">
                                মোবাইল নম্বর
                            </label>
                            <input
                                id="customerPhone"
                                type="tel"
                                required
                                placeholder="017XXXXXXXX"
                                value={formData.phone}
                                onChange={(e) =>
                                    setFormData({ ...formData, phone: e.target.value })
                                }
                                className="ui-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="deliveryAddress" className="ui-label">
                                ডেলিভারি ঠিকানা
                            </label>
                            <textarea
                                id="deliveryAddress"
                                required
                                rows="2"
                                placeholder="বাসা নং, রোড নং, ফ্ল্যাট ও এলাকার নাম..."
                                value={formData.address}
                                onChange={(e) =>
                                    setFormData({ ...formData, address: e.target.value })
                                }
                                className="ui-input resize-none"
                            />
                        </div>

                        <div className="ui-card bg-slate-50/80 flex items-center justify-between py-3">
                            <div>
                                <p className="text-sm font-semibold text-slate-800">
                                    পরিমাণ
                                </p>
                                <p className="text-xs text-slate-500">
                                    প্রতি সিলিন্ডার ৳{toBnDigits(unitPrice.toLocaleString('en-US'))}
                                </p>
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    aria-label="পরিমাণ কমান"
                                    disabled={formData.quantity <= 1}
                                    onClick={() => updateQuantity(-1)}
                                    className="btn-outline px-2.5 py-2 disabled:opacity-40 disabled:pointer-events-none"
                                >
                                    <Minus className="w-4 h-4" />
                                </button>
                                <span className="font-bold text-base w-6 text-center text-slate-900">
                                    {toBnDigits(formData.quantity)}
                                </span>
                                <button
                                    type="button"
                                    aria-label="পরিমাণ বাড়ান"
                                    disabled={formData.quantity >= maxQty}
                                    onClick={() => updateQuantity(1)}
                                    className="btn-outline px-2.5 py-2 disabled:opacity-40 disabled:pointer-events-none"
                                >
                                    <Plus className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
                                <span>{error}</span>
                                {isAuthError && (
                                    <a
                                        href={`/login?redirect=${encodeURIComponent(window.location.pathname)}`}
                                        onClick={onClose}
                                        className="font-bold underline shrink-0 text-red-800 dark:text-red-200"
                                    >
                                        লগইন করুন
                                    </a>
                                )}
                            </div>
                        )}

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
                            <div>
                                <p className="text-[11px] sm:text-xs text-slate-500">
                                    সর্বমোট বিল (ক্যাশ অন ডেলিভারি)
                                </p>
                                <p className="text-2xl font-extrabold text-brand">
                                    ৳{toBnDigits(totalPrice.toLocaleString('en-US'))}
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="btn-primary px-5 py-3 text-xs sm:text-sm shrink-0"
                            >
                                {submitting ? 'অপেক্ষা করুন...' : 'অর্ডার কনফার্ম করুন'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
