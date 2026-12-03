import { ShoppingCart } from 'lucide-react';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBnDigits = (val) =>
    String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

export default function CylinderCard({ cylinder, orderType, onSelect }) {
    const isOutOfStock = cylinder.filledStock <= 0;
    const price =
        orderType === 'refill' ? cylinder.refillPrice : cylinder.newPackagePrice;

    return (
        <article
            className={`${
                isOutOfStock ? 'ui-card opacity-80' : 'ui-card-interactive'
            } flex flex-col justify-between gap-4`}
        >
            <div className="flex items-start justify-between gap-3">
                <div>
                    <span className="badge-brand">
                        {toBnDigits(cylinder.weightKg)} কেজি
                    </span>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white mt-1.5 leading-snug">
                        {cylinder.brand}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {orderType === 'refill'
                            ? 'শুধু গ্যাস রিফিল (খালি বদল)'
                            : 'নতুন সিলিন্ডার + গ্যাস'}
                    </p>
                </div>

                <div className="text-right shrink-0">
                    <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                        ৳{toBnDigits(price.toLocaleString('en-US'))}
                    </p>
                    <div className="mt-1">
                        {isOutOfStock ? (
                            <span className="badge-danger">স্টক শেষ</span>
                        ) : (
                            <span className="badge-success">
                                স্টকে আছে ({toBnDigits(cylinder.filledStock)}টি)
                            </span>
                        )}
                    </div>
                </div>
            </div>

            <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => onSelect(cylinder)}
                className="btn-dark w-full text-sm"
            >
                <ShoppingCart className="w-4 h-4" />
                <span>{isOutOfStock ? 'স্টক নেই' : 'অর্ডার করুন'}</span>
            </button>
        </article>
    );
}
