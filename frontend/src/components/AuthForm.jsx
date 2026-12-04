import { useState } from 'react';
import {
    Bike,
    CheckCircle2,
    CreditCard,
    Eye,
    EyeOff,
    FileText,
    Lock,
    MapPin,
    Phone,
    ShieldCheck,
    User,
} from 'lucide-react';
import api from '../api/axios';
import useDeliveryAreas from '../hooks/useDeliveryAreas';
import { useAuth } from '../context/AuthContext';

const AUTH_CONFIG = {
    login: {
        badge: 'সাইন ইন',
        title: 'আপনার অ্যাকাউন্টে প্রবেশ করুন',
        subtitle: 'দ্রুত অর্ডার ও ডেলিভারি ট্র্যাকিংয়ের জন্য সাইন ইন করুন।',
        submitLabel: 'সাইন ইন করুন',
        submittingLabel: 'যাচাই করা হচ্ছে...',
        endpoint: '/auth/login',
        successTitle: 'সাইন ইন সফল হয়েছে!',
        successMessage: 'আপনাকে হোমপেজে নিয়ে যাওয়া হচ্ছে...',
        switchPrompt: 'নতুন ব্যবহারকারী?',
        switchLabel: 'নতুন অ্যাকাউন্ট খুলুন',
        switchHref: '/register',
    },
    register: {
        badge: 'নতুন অ্যাকাউন্ট',
        title: 'ফ্রি অ্যাকাউন্ট তৈরি করুন',
        subtitle: 'একবার ঠিকানা সেভ করলে প্রতিবার ১-ক্লিকে গ্যাস অর্ডার করতে পারবেন।',
        submitLabel: 'অ্যাকাউন্ট তৈরি করুন',
        submittingLabel: 'তৈরি হচ্ছে...',
        endpoint: '/auth/register',
        successTitle: 'অ্যাকাউন্ট তৈরি সফল হয়েছে!',
        successMessage: 'আপনার অ্যাকাউন্ট প্রস্তুত—এখনই অর্ডার করতে পারবেন।',
        switchPrompt: 'আগে থেকেই অ্যাকাউন্ট আছে?',
        switchLabel: 'সাইন ইন করুন',
        switchHref: '/login',
    },
    rider_login: {
        badge: 'রাইডার পোর্টাল',
        title: 'রাইডার অ্যাকাউন্টে প্রবেশ করুন',
        subtitle: 'অ্যাসাইন করা ডেলিভারি দেখতে ও স্ট্যাটাস আপডেট করতে সাইন ইন করুন।',
        submitLabel: 'রাইডার সাইন ইন',
        submittingLabel: 'যাচাই করা হচ্ছে...',
        endpoint: '/auth/rider/login',
        successTitle: 'রাইডার সাইন ইন সফল হয়েছে!',
        successMessage: 'আপনাকে রাইডার ড্যাশবোর্ডে নিয়ে যাওয়া হচ্ছে...',
        switchPrompt: 'নতুন রাইডার?',
        switchLabel: 'রাইডার হিসেবে যোগ দিন',
        switchHref: '/rider/register',
    },
    rider_register: {
        badge: 'রাইডার হিসেবে যোগ দিন',
        title: 'ফ্রি রাইডার অ্যাকাউন্ট তৈরি করুন',
        subtitle: 'আপনার এনআইডি, ড্রাইভিং লাইসেন্স ও মোবাইল নম্বর দিয়ে আবেদন করুন।',
        submitLabel: 'আবেদন জমা দিন',
        submittingLabel: 'জমা হচ্ছে...',
        endpoint: '/auth/rider/register',
        successTitle: 'আবেদন জমা হয়েছে!',
        successMessage: 'অ্যাডমিন অ্যাপ্রুভ করলে আপনি ডেলিভারি নিতে পারবেন।',
        switchPrompt: 'আগে থেকেই রাইডার অ্যাকাউন্ট আছে?',
        switchLabel: 'রাইডার সাইন ইন করুন',
        switchHref: '/rider/login',
    },
};

function AuthInteractiveBadge({ isRider }) {
    const Icon = isRider ? Bike : User;
    const title = isRider ? 'গ্যাস লাগবে রাইডার পোর্টাল' : 'গ্যাস লাগবে অ্যাকাউন্ট';

    return (
        <div
            title={title}
            className="group w-12 h-12 rounded-2xl bg-brand-soft border border-orange-200 flex items-center justify-center shrink-0 shadow-xs hover:bg-brand hover:border-brand transition-all duration-200 cursor-pointer"
        >
            <Icon className="w-6 h-6 text-brand group-hover:text-white group-hover:scale-110 group-hover:-rotate-6 transition-all duration-200" />
        </div>
    );
}

export default function AuthForm({ mode = 'login', role = 'customer', onNavigate }) {
    const auth = useAuth();
    const deliveryAreas = useDeliveryAreas();
    const configKey = role === 'rider' ? `rider_${mode}` : mode;
    const config = AUTH_CONFIG[configKey] || AUTH_CONFIG.login;
    const isRegister = mode === 'register';
    const isRider = role === 'rider';

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        address: '',
        nid: '',
        drivingLicense: '',
        area: '',
        password: '',
    });
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const updateField = (field) => (e) => {
        setError('');
        setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

    const handleSwitch = (e) => {
        if (!onNavigate) return;
        e.preventDefault();
        onNavigate(config.switchHref);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (formData.phone.trim().length < 11) {
            setError('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।');
            return;
        }
        if (formData.password.length < 6) {
            setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
            return;
        }

        setSubmitting(true);
        const payload = isRegister
            ? isRider
                ? {
                      name: formData.name.trim(),
                      phone: formData.phone.trim(),
                      nid: formData.nid.trim() || undefined,
                      drivingLicense: formData.drivingLicense.trim() || undefined,
                      area: formData.area || undefined,
                      password: formData.password,
                  }
                : {
                      name: formData.name.trim(),
                      phone: formData.phone.trim(),
                      address: formData.address.trim(),
                      password: formData.password,
                  }
            : {
                  phone: formData.phone.trim(),
                  password: formData.password,
              };

        try {
            const res = await api.post(config.endpoint, payload);
            const data = res.data?.data || {};
            const loggedUser = data.user;

            if (!(isRider && isRegister) && data.token && loggedUser) {
                auth?.login(data.token, loggedUser);
            }

            setSuccess(true);
            setTimeout(() => {
                const redirectParam = new URLSearchParams(window.location.search).get('redirect');
                let target = '/';
                if (isRider && isRegister) target = '/rider/login';
                else if (loggedUser?.role === 'rider') target = '/rider';
                else if (loggedUser?.role === 'admin') target = '/admin';
                else if (redirectParam && redirectParam.startsWith('/')) target = redirectParam;

                if (onNavigate) {
                    onNavigate(target);
                } else {
                    window.location.href = target;
                }
            }, 1400);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    'সার্ভারের সাথে সংযোগ করা যায়নি, অনুগ্রহ করে আবার চেষ্টা করুন।'
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="w-full max-w-md mx-auto ui-card p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                    <span className="badge-brand">{config.badge}</span>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                        {config.title}
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                        {config.subtitle}
                    </p>
                </div>
                <AuthInteractiveBadge isRider={isRider} />
            </div>

            {success ? (
                <div className="py-6 text-center space-y-3 animate-slide-up">
                    <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
                    <h2 className="text-lg font-bold text-slate-900">
                        {config.successTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                        {config.successMessage}
                    </p>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                    {error && (
                        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                            {error}
                        </div>
                    )}

                    {isRegister && (
                        <div>
                            <label htmlFor="auth-name" className="ui-label">
                                আপনার নাম
                            </label>
                            <div className="relative">
                                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    id="auth-name"
                                    type="text"
                                    required
                                    value={formData.name}
                                    onChange={updateField('name')}
                                    placeholder="যেমন: আব্দুল্লাহ হিমেল"
                                    className="ui-input pl-10"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label htmlFor="auth-phone" className="ui-label">
                            মোবাইল নম্বর
                        </label>
                        <div className="relative">
                            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                id="auth-phone"
                                type="tel"
                                required
                                value={formData.phone}
                                onChange={updateField('phone')}
                                placeholder="017XXXXXXXX"
                                className="ui-input pl-10"
                            />
                        </div>
                    </div>

                    {isRegister && isRider && (
                        <>
                            <div>
                                <label htmlFor="rider-nid" className="ui-label">
                                    এনআইডি (NID) নম্বর
                                </label>
                                <div className="relative">
                                    <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        id="rider-nid"
                                        type="text"
                                        value={formData.nid}
                                        onChange={updateField('nid')}
                                        placeholder="১০ বা ১৭ সংখ্যার এনআইডি নম্বর"
                                        className="ui-input pl-10"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="rider-license" className="ui-label">
                                    ড্রাইভিং লাইসেন্স নম্বর (ঐচ্ছিক)
                                </label>
                                <div className="relative">
                                    <FileText className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                    <input
                                        id="rider-license"
                                        type="text"
                                        value={formData.drivingLicense}
                                        onChange={updateField('drivingLicense')}
                                        placeholder="ড্রাইভিং লাইসেন্স নম্বর লিখুন"
                                        className="ui-input pl-10"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="rider-area" className="ui-label">
                                    ডেলিভারি এলাকা (ঐচ্ছিক)
                                </label>
                                <div className="relative">
                                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                    <select
                                        id="rider-area"
                                        value={formData.area}
                                        onChange={updateField('area')}
                                        className="ui-input pl-10"
                                    >
                                        <option value="">এলাকা নির্বাচন করুন (ঐচ্ছিক)</option>
                                        {deliveryAreas.map((area) => (
                                            <option key={area} value={area}>
                                                {area}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </>
                    )}

                    {isRegister && !isRider && (
                        <div>
                            <label htmlFor="auth-address" className="ui-label">
                                ডেলিভারি ঠিকানা (ঐচ্ছিক)
                            </label>
                            <div className="relative">
                                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    id="auth-address"
                                    type="text"
                                    value={formData.address}
                                    onChange={updateField('address')}
                                    placeholder="বাসা নং, রোড নং, এলাকা..."
                                    className="ui-input pl-10"
                                />
                            </div>
                        </div>
                    )}

                    <div>
                        <label htmlFor="auth-password" className="ui-label">
                            পাসওয়ার্ড
                        </label>
                        <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                id="auth-password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={formData.password}
                                onChange={updateField('password')}
                                placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                                className="ui-input pl-10 pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary w-full text-sm mt-2"
                    >
                        {submitting ? config.submittingLabel : config.submitLabel}
                    </button>

                    <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 pt-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        <span>আপনার তথ্য সম্পূর্ণ নিরাপদ ও সুরক্ষিত</span>
                    </div>
                </form>
            )}

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3 text-center text-xs text-slate-600 dark:text-slate-400">
                <div>
                    <span>{config.switchPrompt} </span>
                    <a
                        href={config.switchHref}
                        onClick={handleSwitch}
                        className="font-bold text-brand hover:text-brand-dark transition"
                    >
                        {config.switchLabel}
                    </a>
                </div>

                {!isRider && (
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        <a
                            href="/rider/login"
                            onClick={(e) => {
                                if (!onNavigate) return;
                                e.preventDefault();
                                onNavigate('/rider/login');
                            }}
                            className="group ui-card-interactive bg-brand-soft/70 dark:bg-orange-950/30 border-orange-200/80 dark:border-orange-800/60 p-3 flex items-center justify-between gap-3 text-left"
                        >
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-orange-200 dark:border-orange-800/70 flex items-center justify-center shrink-0">
                                    <Bike className="w-4 h-4 text-brand group-hover:translate-x-0.5 group-hover:-rotate-6 transition-transform" />
                                </div>
                                <div>
                                    <p className="font-bold text-slate-900 dark:text-white text-xs">
                                        আপনি কি রাইডার?
                                    </p>
                                    <p className="font-semibold text-brand dark:text-orange-400 group-hover:text-brand-dark text-xs transition">
                                        রাইডার পোর্টালে নিয়ে যান
                                    </p>
                                </div>
                            </div>
                            <span className="text-brand font-bold text-sm group-hover:translate-x-0.5 transition-transform">
                                →
                            </span>
                        </a>
                    </div>
                )}
            </div>
        </div>
    );
}
