import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Flame,
    PhoneCall,
    RefreshCw,
    ShoppingBag,
    MapPin,
    Clock,
    ShieldCheck,
    CheckCircle2,
    X,
    Truck,
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

// ব্যাকএন্ড বন্ধ থাকলে ডিজাইন দেখার জন্য ফলব্যাক ডাটা
const FALLBACK_CYLINDERS = [
    { id: 1, brand: 'Bashundhara', weightKg: 12, refillPrice: 1450, newPackagePrice: 2850, filledStock: 25 },
    { id: 2, brand: 'Omera', weightKg: 12, refillPrice: 1450, newPackagePrice: 2800, filledStock: 18 },
    { id: 3, brand: 'Jamuna', weightKg: 12, refillPrice: 1440, newPackagePrice: 2750, filledStock: 10 },
    { id: 4, brand: 'Bashundhara', weightKg: 35, refillPrice: 4100, newPackagePrice: 7500, filledStock: 5 },
];

export default function App() {
    const [cylinders, setCylinders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [orderType, setOrderType] = useState('refill'); // 'refill' বা 'new_package'
    const [selectedCylinder, setSelectedCylinder] = useState(null);
    const [orderSuccess, setOrderSuccess] = useState(false);

    // অর্ডার ফর্ম স্টেট
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        address: '',
        quantity: 1,
        paymentMethod: 'COD',
    });

    useEffect(() => {
        const fetchCylinders = async () => {
            try {
                const res = await axios.get(`${API_BASE_URL}/cylinders`);
                if (res.data?.data?.length > 0) {
                    setCylinders(res.data.data);
                } else {
                    setCylinders(FALLBACK_CYLINDERS);
                }
            } catch (err) {
                console.log('Using fallback data:', err.message);
                setCylinders(FALLBACK_CYLINDERS);
            } finally {
                setLoading(false);
            }
        };
        fetchCylinders();
    }, []);

    const getPrice = (item) => {
        return orderType === 'refill' ? item.refillPrice : item.newPackagePrice;
    };

    const handlePlaceOrder = (e) => {
        e.preventDefault();
        // পরবর্তী ধাপে এখানে POST /api/orders কল যুক্ত করা হবে
        setOrderSuccess(true);
        setTimeout(() => {
            setOrderSuccess(false);
            setSelectedCylinder(null);
            setFormData({ ...formData, quantity: 1 });
        }, 2500);
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
            {/* ১. টপ নেভিগেশন বার */}
            <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3 shadow-xs">
                <div className="max-w-3xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="bg-orange-600 p-2 rounded-xl text-white">
                            <Flame className="w-6 h-6 fill-current" />
                        </div>
                        <div>
                            <h1 className="font-bold text-lg leading-tight text-slate-900">QuickGas</h1>
                            <p className="text-xs text-slate-500 flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-orange-600" /> ৩০-৪৫ মিনিটে হোম ডেলিভারি
                            </p>
                        </div>
                    </div>

                    <a
                        href="tel:+8801700000000"
                        className="flex items-center gap-1.5 bg-orange-50 text-orange-700 border border-orange-200 px-3 py-1.5 rounded-full text-sm font-semibold hover:bg-orange-100 transition"
                    >
                        <PhoneCall className="w-4 h-4" /> কল অর্ডার
                    </a>
                </div>
            </header>

            <main className="max-w-3xl mx-auto px-4 pt-5 space-y-6">
                {/* ২. হিরো ব্যানার */}
                <section className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-2xl p-5 text-white shadow-md">
                    <div className="flex justify-between items-center">
                        <div className="space-y-1.5 max-w-[70%]">
                            <span className="inline-block bg-white/20 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                ফ্রি সেফটি ও লিকেজ চেকআপ
                            </span>
                            <h2 className="text-xl sm:text-2xl font-bold leading-snug">
                                রান্নার গ্যাস শেষ? ঘরে বসেই অর্ডার করুন!
                            </h2>
                            <p className="text-orange-100 text-xs sm:text-sm">
                                সঠিক ওজন ও সরকারি নির্ধারিত মূল্যে সরাসরি গোডাউন থেকে ডেলিভারি।
                            </p>
                        </div>
                        <Truck className="w-16 h-16 text-white/80 shrink-0" />
                    </div>
                </section>

                {/* ৩. অর্ডার টাইপ সুইচার (Refill vs New Cylinder) */}
                <section className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            onClick={() => setOrderType('refill')}
                            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition ${orderType === 'refill'
                                    ? 'bg-orange-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                        >
                            <RefreshCw className="w-4 h-4" />
                            গ্যাস রিফিল (খালি বদল)
                        </button>

                        <button
                            onClick={() => setOrderType('new_package')}
                            className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition ${orderType === 'new_package'
                                    ? 'bg-orange-600 text-white shadow-xs'
                                    : 'text-slate-600 hover:bg-slate-100'
                                }`}
                        >
                            <ShoppingBag className="w-4 h-4" />
                            নতুন সিলিন্ডার প্যাকেজ
                        </button>
                    </div>
                </section>

                {/* ৪. সিলিন্ডার ক্যাটালগ গ্রিড */}
                <section className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="font-bold text-base text-slate-800">
                            আপনার পছন্দের ব্র্যান্ড বাছাই করুন
                        </h3>
                        <span className="text-xs text-slate-500">
                            {orderType === 'refill' ? 'শুধু গ্যাসের দাম' : 'সিলিন্ডার + গ্যাসের দাম'}
                        </span>
                    </div>

                    {loading ? (
                        <div className="text-center py-10 text-slate-400">লোড হচ্ছে...</div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {cylinders.map((item) => {
                                const isOutOfStock = item.filledStock <= 0;
                                return (
                                    <div
                                        key={item.id}
                                        className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between hover:border-orange-300 transition"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md">
                                                    {item.weightKg} KG
                                                </span>
                                                <h4 className="font-bold text-lg text-slate-900 mt-1">{item.brand}</h4>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xl font-extrabold text-slate-900">৳{getPrice(item)}</p>
                                                <p className="text-[11px] text-emerald-600 font-medium">
                                                    {isOutOfStock ? (
                                                        <span className="text-red-500">স্টক শেষ</span>
                                                    ) : (
                                                        `স্টকে আছে (${item.filledStock}টি)`
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            disabled={isOutOfStock}
                                            onClick={() => setSelectedCylinder(item)}
                                            className="mt-4 w-full py-2.5 rounded-xl font-semibold text-sm bg-slate-900 text-white hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-400 transition cursor-pointer"
                                        >
                                            {isOutOfStock ? 'স্টক নেই' : 'অর্ডার করুন'}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* ৫. কেন আমাদের থেকে নেবেন (Trust Badges) */}
                <section className="grid grid-cols-3 gap-2.5 pt-2">
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center space-y-1">
                        <Clock className="w-5 h-5 text-orange-600 mx-auto" />
                        <p className="text-xs font-bold text-slate-800">দ্রুত ডেলিভারি</p>
                        <p className="text-[11px] text-slate-500">৩০-৪৫ মিনিটে</p>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center space-y-1">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 mx-auto" />
                        <p className="text-xs font-bold text-slate-800">সঠিক ওজন</p>
                        <p className="text-[11px] text-slate-500">সিল করা সিলিন্ডার</p>
                    </div>
                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-center space-y-1">
                        <CheckCircle2 className="w-5 h-5 text-blue-600 mx-auto" />
                        <p className="text-xs font-bold text-slate-800">ক্যাশ অন ডেলিভারি</p>
                        <p className="text-[11px] text-slate-500">হাতে পেয়ে পেমেন্ট</p>
                    </div>
                </section>
            </main>

            {/* ৬. কুইক অর্ডার মোডাল (Bottom Sheet) */}
            {selectedCylinder && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 animate-in slide-in-from-bottom">
                        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="font-bold text-lg text-slate-900">
                                    {selectedCylinder.brand} ({selectedCylinder.weightKg} KG)
                                </h3>
                                <p className="text-xs text-orange-600 font-medium">
                                    {orderType === 'refill' ? 'রিফিল (খালি সিলিন্ডার ফেরত দিতে হবে)' : 'নতুন সিলিন্ডার প্যাকেজ'}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedCylinder(null)}
                                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {orderSuccess ? (
                            <div className="py-8 text-center space-y-2">
                                <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
                                <h4 className="font-bold text-xl text-slate-900">অর্ডার কনফার্ম হয়েছে!</h4>
                                <p className="text-sm text-slate-500">
                                    আমাদের ডেলিভারি ম্যান শীঘ্রই আপনার ঠিকানায় রওনা হবে।
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handlePlaceOrder} className="space-y-3.5">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">আপনার নাম</label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="যেমন: আব্দুল্লাহ হিমেল"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-orange-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">মোবাইল নম্বর</label>
                                    <input
                                        type="tel"
                                        required
                                        placeholder="017XXXXXXXX"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-orange-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">ডেলিভারি ঠিকানা</label>
                                    <textarea
                                        required
                                        rows="2"
                                        placeholder="বাসা নং, রোড নং, এলাকার নাম..."
                                        value={formData.address}
                                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                        className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-orange-500"
                                    />
                                </div>

                                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                                    <span className="text-sm font-medium text-slate-700">পরিমাণ (সিলিন্ডার):</span>
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setFormData({ ...formData, quantity: Math.max(1, formData.quantity - 1) })
                                            }
                                            className="w-8 h-8 rounded-lg bg-white border border-slate-300 font-bold"
                                        >
                                            -
                                        </button>
                                        <span className="font-bold text-base">{formData.quantity}</span>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, quantity: formData.quantity + 1 })}
                                            className="w-8 h-8 rounded-lg bg-white border border-slate-300 font-bold"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>

                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-xs text-slate-500">সর্বমোট বিল (COD)</p>
                                        <p className="text-xl font-extrabold text-orange-600">
                                            ৳{getPrice(selectedCylinder) * formData.quantity}
                                        </p>
                                    </div>

                                    <button
                                        type="submit"
                                        className="bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3 rounded-xl text-sm shadow-sm transition cursor-pointer"
                                    >
                                        অর্ডার কনফার্ম করুন
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}