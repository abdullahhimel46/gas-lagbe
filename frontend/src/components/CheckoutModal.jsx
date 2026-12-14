import { useState } from 'react';
import { CheckCircle2, LocateFixed, Minus, Plus, Truck, X } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { addOrder, toBnDigits } from '../utils/demoStore';
/*
 * [Optional / Future Feature] Interactive Leaflet + OpenStreetMap Pin Picker Modal
 * Kept commented out for now — re-enable if you want customers to manually drag a pin on a map.
 * import MapPickerModal from './MapPickerModal';
 */

export default function CheckoutModal({ cylinder, orderType, onClose, onOrderCreated }) {
    const auth = useAuth();
    const [formData, setFormData] = useState({
        customerName: auth?.user?.name || '',
        phone: auth?.user?.phone || '',
        address: auth?.user?.address || '',
        latitude: null,
        longitude: null,
        quantity: 1,
    });
    const [locating, setLocating] = useState(false);
    const [locationError, setLocationError] = useState('');
    const [lowAccuracyNote, setLowAccuracyNote] = useState(false);
    // const [showMapPicker, setShowMapPicker] = useState(false); // Leaflet map modal state (commented out)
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

    const handleDetectLocation = () => {
        if (!navigator.geolocation) {
            setLocationError('আপনার ব্রাউজারে GPS লোকেশন সাপোর্ট করে না।');
            return;
        }
        setLocating(true);
        setLocationError('');
        setLowAccuracyNote(false);

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const lat = Number(pos.coords.latitude.toFixed(7));
                const lng = Number(pos.coords.longitude.toFixed(7));
                const accuracyMeters = pos.coords.accuracy || 0;
                let detectedAddress = '';

                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=bn,en`
                    );
                    if (res.ok) {
                        const data = await res.json();
                        detectedAddress = data?.display_name || '';
                    }
                } catch {
                    // Fallback below if reverse geocoding fails
                }

                setFormData((prev) => ({
                    ...prev,
                    latitude: lat,
                    longitude: lng,
                    address: detectedAddress || prev.address || `GPS লোকেশন (${lat}, ${lng})`,
                }));
                if (accuracyMeters > 200) {
                    setLowAccuracyNote(true);
                }
                setLocating(false);
            },
            () => {
                setLocationError('লোকেশন পারমিশন পাওয়া যায়নি। অনুগ্রহ করে ঠিকানা লিখে দিন।');
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
    };

    /*
     * [Commented out] Handler for Leaflet + OpenStreetMap MapPickerModal
     * const handleMapConfirm = ({ latitude, longitude, address }) => {
     *     setFormData((prev) => ({
     *         ...prev,
     *         latitude,
     *         longitude,
     *         address: prev.address.trim()
     *             ? prev.address
     *             : address || `GPS লোকেশন (${latitude}, ${longitude})`,
     *     }));
     *     setShowMapPicker(false);
     * };
     */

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
            ...(formData.latitude !== null && formData.longitude !== null
                ? { latitude: formData.latitude, longitude: formData.longitude }
                : {}),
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
                            <div className="flex items-center justify-between gap-2 mb-1">
                                <label htmlFor="deliveryAddress" className="ui-label mb-0">
                                    ডেলিভারি ঠিকানা
                                </label>
                                <button
                                    type="button"
                                    onClick={handleDetectLocation}
                                    disabled={locating}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:text-brand-dark disabled:opacity-60 cursor-pointer"
                                >
                                    <LocateFixed className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
                                    <span>
                                        {locating
                                            ? 'লোকেশন নেওয়া হচ্ছে...'
                                            : formData.latitude !== null
                                                ? 'GPS আপডেট করুন'
                                                : 'আমার GPS দিন'}
                                    </span>
                                </button>
                            </div>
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
                            {formData.latitude !== null && formData.longitude !== null && (
                                <div className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-2.5 py-1.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                                    <span>✓ সঠিক GPS লোকেশন যুক্ত হয়েছে</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setFormData((prev) => ({
                                                ...prev,
                                                address: '',
                                                latitude: null,
                                                longitude: null,
                                            }));
                                            setLowAccuracyNote(false);
                                        }}
                                        className="underline font-semibold cursor-pointer"
                                    >
                                        মুছুন
                                    </button>
                                </div>
                            )}
                            {lowAccuracyNote && (
                                <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                                    ল্যাপটপ/Wi-Fi থেকে GPS কিছুটা কম নিখুঁত হতে পারে — অনুগ্রহ করে বাসা ও এলাকার নাম ঠিকানা বক্সে যাচাই করুন।
                                </p>
                            )}
                            {locationError && (
                                <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                                    {locationError}
                                </p>
                            )}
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

            {/*
              * [Commented out] Interactive Leaflet + OpenStreetMap Map Picker Modal
              * Re-enable with MapPickerModal import and showMapPicker state if needed later.
              * {showMapPicker && (
              *     <MapPickerModal
              *         initialLat={formData.latitude}
              *         initialLng={formData.longitude}
              *         onConfirm={handleMapConfirm}
              *         onClose={() => setShowMapPicker(false)}
              *     />
              * )}
              */}
        </div>
    );
}
