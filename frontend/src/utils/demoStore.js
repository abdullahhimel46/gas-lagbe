/**
 * demoStore.js — Frontend localStorage-based offline/demo data store.
 * - Seeds default cylinders, orders, and riders when no backend data is available.
 * - Manages cylinder stock/pricing, COD order placement, tracking, and rider assignment.
 * - Stores per-customer saved delivery area, address, and valve size (22mm/20mm) preferences.
 * - Provides Bengali digit formatting (toBnDigits) and order status metadata (ORDER_STATUS_META).
 */

const ORDERS_KEY = 'gas_lagbe_demo_orders_v1';
const CYLINDERS_KEY = 'gas_lagbe_demo_cylinders_v1';
const CUSTOMER_PROFILES_KEY = 'gas_lagbe_demo_customer_profiles_v1';

export const RIDERS = ['রহিম উদ্দিন', 'করিম শেখ', 'সোহেল রানা'];

export const ORDER_STATUS_META = {
    pending: {
        label: 'অপেক্ষমান',
        badgeClass: 'badge-brand',
    },
    assigned: {
        label: 'রাইডার নির্ধারিত',
        badgeClass: 'badge-brand',
    },
    on_the_way: {
        label: 'পথে আছে',
        badgeClass: 'inline-flex items-center text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-0.5 rounded-full',
    },
    delivered: {
        label: 'ডেলিভারি সম্পন্ন',
        badgeClass: 'badge-success',
    },
    cancelled: {
        label: 'বাতিল',
        badgeClass: 'badge-danger',
    },
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export const toBnDigits = (val) =>
    String(val ?? '').replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const SEED_CYLINDERS = [
    {
        id: 1,
        brand: 'বসুন্ধরা',
        weightKg: 12,
        refillPrice: 1450,
        newPackagePrice: 2850,
        filledStock: 25,
        emptyStock: 12,
    },
    {
        id: 2,
        brand: 'ওমেরা',
        weightKg: 12,
        refillPrice: 1450,
        newPackagePrice: 2800,
        filledStock: 18,
        emptyStock: 9,
    },
    {
        id: 3,
        brand: 'যমুনা',
        weightKg: 12,
        refillPrice: 1440,
        newPackagePrice: 2750,
        filledStock: 10,
        emptyStock: 6,
    },
    {
        id: 4,
        brand: 'ফ্রেশ',
        weightKg: 35,
        refillPrice: 4100,
        newPackagePrice: 7500,
        filledStock: 6,
        emptyStock: 2,
    },
    {
        id: 5,
        brand: 'বসুন্ধরা',
        weightKg: 45,
        refillPrice: 5250,
        newPackagePrice: 9400,
        filledStock: 4,
        emptyStock: 1,
    },
];

const SEED_ORDERS = [
    {
        orderCode: 'GL-1001',
        customerName: 'মোঃ রফিকুল ইসলাম',
        customerPhone: '01711223344',
        area: 'সদর',
        address: 'বাড়ি ১২, হাসপাতাল রোড, সদর, চাঁপাইনবাবগঞ্জ',
        cylinderId: 1,
        brand: 'বসুন্ধরা',
        weightKg: 12,
        orderType: 'refill',
        quantity: 1,
        totalPrice: 1450,
        status: 'on_the_way',
        assignedRider: 'রহিম উদ্দিন',
        createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    },
    {
        orderCode: 'GL-1002',
        customerName: 'নুসরাত জাহান',
        customerPhone: '01819556677',
        area: 'নিউ মার্কেট',
        address: 'ফ্ল্যাট ৩বি, নিউ মার্কেট সংলগ্ন, চাঁপাইনবাবগঞ্জ',
        cylinderId: 2,
        brand: 'ওমেরা',
        weightKg: 12,
        orderType: 'new_package',
        quantity: 1,
        totalPrice: 2800,
        status: 'pending',
        assignedRider: '',
        createdAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
    },
    {
        orderCode: 'GL-1003',
        customerName: 'হোটেল রাজমহল',
        customerPhone: '01912889900',
        area: 'কলেজ পাড়া',
        address: 'কলেজ পাড়া মেইন রোড (শিবগঞ্জ ও গোমস্তাপুর রুটের মোড়)',
        cylinderId: 4,
        brand: 'ফ্রেশ',
        weightKg: 35,
        orderType: 'refill',
        quantity: 2,
        totalPrice: 8200,
        status: 'delivered',
        assignedRider: 'করিম শেখ',
        createdAt: new Date(Date.now() - 110 * 60 * 1000).toISOString(),
    },
];

function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (!raw) {
            localStorage.setItem(key, JSON.stringify(fallback));
            return structuredClone(fallback);
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
        }
        localStorage.setItem(key, JSON.stringify(fallback));
        return structuredClone(fallback);
    } catch {
        return structuredClone(fallback);
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // ignore storage quota/private mode errors
    }
}

export function getCylinders() {
    return readStorage(CYLINDERS_KEY, SEED_CYLINDERS);
}

export function updateCylinderStockAndPrice(id, updates) {
    const cylinders = getCylinders();
    const updated = cylinders.map((item) => {
        if (item.id !== id) return item;
        return {
            ...item,
            filledStock:
                updates.filledStock !== undefined
                    ? Math.max(0, Number(updates.filledStock) || 0)
                    : item.filledStock,
            emptyStock:
                updates.emptyStock !== undefined
                    ? Math.max(0, Number(updates.emptyStock) || 0)
                    : item.emptyStock,
            refillPrice:
                updates.refillPrice !== undefined
                    ? Math.max(0, Number(updates.refillPrice) || 0)
                    : item.refillPrice,
        };
    });
    writeStorage(CYLINDERS_KEY, updated);
    return updated;
}

export function getOrders() {
    return readStorage(ORDERS_KEY, SEED_ORDERS);
}

export function findOrder(query) {
    const cleaned = String(query || '').trim().toLowerCase();
    if (!cleaned) return null;
    const orders = getOrders();
    return (
        orders.find(
            (order) =>
                order.orderCode.toLowerCase() === cleaned ||
                order.customerPhone.toLowerCase() === cleaned
        ) || null
    );
}

export function addOrder(input) {
    const orders = getOrders();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const orderCode = `GL-${randomNum}`;

    const newOrder = {
        orderCode,
        customerName: input.customerName,
        customerPhone: input.phone || input.customerPhone,
        area: input.area || 'সদর',
        address: input.address,
        cylinderId: input.cylinderId,
        brand: input.brand,
        weightKg: input.weightKg,
        orderType: input.orderType,
        quantity: input.quantity,
        totalPrice: input.totalPrice,
        status: 'pending',
        assignedRider: '',
        createdAt: new Date().toISOString(),
    };

    const nextOrders = [newOrder, ...orders];
    writeStorage(ORDERS_KEY, nextOrders);

    // Decrement filled stock (and increment empty stock on refill)
    const cylinders = getCylinders();
    const nextCylinders = cylinders.map((c) => {
        if (c.id !== input.cylinderId) return c;
        return {
            ...c,
            filledStock: Math.max(0, c.filledStock - (Number(input.quantity) || 1)),
            emptyStock:
                input.orderType === 'refill'
                    ? c.emptyStock + (Number(input.quantity) || 1)
                    : c.emptyStock,
        };
    });
    writeStorage(CYLINDERS_KEY, nextCylinders);

    return newOrder;
}

export function updateOrderStatus(orderCode, status) {
    const orders = getOrders();
    const updated = orders.map((order) =>
        order.orderCode === orderCode ? { ...order, status } : order
    );
    writeStorage(ORDERS_KEY, updated);
    return updated;
}

export function assignRider(orderCode, riderName) {
    const orders = getOrders();
    const updated = orders.map((order) =>
        order.orderCode === orderCode
            ? {
                  ...order,
                  assignedRider: riderName,
                  status:
                      riderName && order.status === 'pending'
                          ? 'on_the_way'
                          : order.status,
              }
            : order
    );
    writeStorage(ORDERS_KEY, updated);
    return updated;
}

const DEFAULT_CUSTOMER_PROFILE = {
    area: 'সদর',
    address: '',
    valveSize: '22mm',
};

function readProfilesMap() {
    try {
        const raw = localStorage.getItem(CUSTOMER_PROFILES_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

export function getCustomerProfile(phone) {
    const key = String(phone || '').trim();
    if (!key) return { ...DEFAULT_CUSTOMER_PROFILE };
    const map = readProfilesMap();
    return {
        ...DEFAULT_CUSTOMER_PROFILE,
        ...(map[key] || {}),
    };
}

export function saveCustomerProfile(phone, updates) {
    const key = String(phone || '').trim();
    const current = getCustomerProfile(key);
    const next = {
        ...current,
        area: updates.area !== undefined ? String(updates.area).trim() || 'সদর' : current.area,
        address: updates.address !== undefined ? String(updates.address).trim() : current.address,
        valveSize: updates.valveSize === '20mm' ? '20mm' : '22mm',
    };
    if (key) {
        const map = readProfilesMap();
        map[key] = next;
        writeStorage(CUSTOMER_PROFILES_KEY, map);
    }
    return next;
}

export function getOrdersByPhone(phone) {
    const cleaned = String(phone || '').trim().toLowerCase();
    if (!cleaned) return [];
    return getOrders().filter(
        (order) => String(order.customerPhone || '').trim().toLowerCase() === cleaned
    );
}
