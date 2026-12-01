import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  decimal,
  pgEnum,
} from 'drizzle-orm/pg-core';

// ইউজার রোল: কাস্টমার, ডেলিভারি ম্যান (রাইডার), এবং অ্যাডমিন
export const roleEnum = pgEnum('role', ['customer', 'rider', 'admin']);

// অর্ডারের ধরন: রিফিল (খালি সিলিন্ডার বদল) নাকি নতুন প্যাকেজ
export const orderTypeEnum = pgEnum('order_type', ['refill', 'new_package']);

// অর্ডার স্ট্যাটাস
export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'assigned',
  'on_the_way',
  'delivered',
  'cancelled',
]);

// ১. ইউজার টেবিল (Customer, Rider, Admin)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull().unique(), // লগইন ও OTP-এর জন্য
  password: text('password'), // অ্যাডমিন বা রাইডারের জন্য
  role: roleEnum('role').default('customer').notNull(),
  address: text('address'),
  latitude: decimal('latitude', { precision: 10, scale: 7 }), // ম্যাপ পিন
  longitude: decimal('longitude', { precision: 10, scale: 7 }),
  isAvailable: boolean('is_available').default(true), // রাইডার ফ্রি আছে কি না
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ২. গোডাউন ইনভেন্টরি টেবিল (ব্র্যান্ড ও সাইজ অনুযায়ী স্টক)
export const cylinders = pgTable('cylinders', {
  id: serial('id').primaryKey(),
  brand: text('brand').notNull(), // যেমন: Bashundhara, Omera, Jamuna, Fresh
  weightKg: integer('weight_kg').notNull(), // যেমন: 12, 35, 45
  refillPrice: integer('refill_price').notNull(), // শুধু গ্যাসের দাম
  newPackagePrice: integer('new_package_price').notNull(), // সিলিন্ডার + গ্যাসের দাম
  filledStock: integer('filled_stock').default(0).notNull(), // গোডাউনে ভরা সিলিন্ডার
  emptyStock: integer('empty_stock').default(0).notNull(), // গোডাউনে খালি সিলিন্ডার
  damagedStock: integer('damaged_stock').default(0).notNull(), // লিকেজ বা নষ্ট সিলিন্ডার
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ৩. আনুষঙ্গিক পণ্য (চুলা, রেগুলেটর, পাইপ)
export const accessories = pgTable('accessories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(), // যেমন: High Pressure Regulator, Gas Pipe
  price: integer('price').notNull(),
  stock: integer('stock').default(0).notNull(),
});

// ৪. অর্ডার টেবিল
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  customerId: integer('customer_id')
    .references(() => users.id)
    .notNull(),
  riderId: integer('rider_id').references(() => users.id), // যে ডেলিভারি ম্যানকে অ্যাসাইন করা হবে
  cylinderId: integer('cylinder_id')
    .references(() => cylinders.id)
    .notNull(),
  orderType: orderTypeEnum('order_type').notNull(), // 'refill' বা 'new_package'
  quantity: integer('quantity').default(1).notNull(),
  emptyCylindersReturned: integer('empty_cylinders_returned').default(0).notNull(), // রাইডার কয়টি খালি সিলিন্ডার ফেরত পেল
  deliveryAddress: text('delivery_address').notNull(),
  deliveryCharge: integer('delivery_charge').default(0).notNull(),
  totalAmount: integer('total_amount').notNull(),
  paymentMethod: text('payment_method').default('COD').notNull(), // COD, bKash, Nagad
  isPaid: boolean('is_paid').default(false).notNull(),
  status: orderStatusEnum('status').default('pending').notNull(),
  deliveredAt: timestamp('delivered_at'), // ২৫ দিন পর রিমাইন্ডার পাঠানোর কাজে লাগবে
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ৫. রাইডার ক্যাশ লেজার (দিন শেষে রাইডারের কাছ থেকে টাকা বুঝে নেওয়ার হিসাব)
export const riderCashLedger = pgTable('rider_cash_ledger', {
  id: serial('id').primaryKey(),
  riderId: integer('rider_id')
    .references(() => users.id)
    .notNull(),
  orderId: integer('order_id').references(() => orders.id),
  amountCollected: integer('amount_collected').notNull(), // রাইডার কাস্টমারের থেকে কত নিয়েছে
  isSettledWithAdmin: boolean('is_settled_with_admin').default(false).notNull(), // গোডাউনে জমা দিয়েছে কি না
  createdAt: timestamp('created_at').defaultNow().notNull(),
});