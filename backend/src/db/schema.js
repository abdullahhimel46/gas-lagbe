import { sql, relations } from 'drizzle-orm';
import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  decimal,
  pgEnum,
  index,
  uniqueIndex,
  check,
} from 'drizzle-orm/pg-core';

// ==================== ENUMS ====================

export const roleEnum = pgEnum('role', ['customer', 'rider', 'admin']);

export const valveSizeEnum = pgEnum('valve_size', ['22mm', '20mm']);

export const compatibleValveEnum = pgEnum('compatible_valve', ['22mm', '20mm', 'universal']);

export const riderApprovalStatusEnum = pgEnum('rider_approval_status', [
  'pending',
  'approved',
  'rejected',
  'suspended',
]);

export const orderItemTypeEnum = pgEnum('order_item_type', ['cylinder', 'accessory']);

export const orderTypeEnum = pgEnum('order_type', ['refill', 'new_package']);

export const orderStatusEnum = pgEnum('order_status', [
  'pending',
  'assigned',
  'on_the_way',
  'delivered',
  'cancelled',
]);

export const paymentMethodEnum = pgEnum('payment_method', ['COD', 'bKash', 'Nagad']);

export const inventoryChangeTypeEnum = pgEnum('inventory_change_type', [
  'plant_refill',
  'order_delivery',
  'empty_return',
  'damaged',
  'manual_adjust',
]);

export const inquiryStatusEnum = pgEnum('inquiry_status', [
  'new',
  'contacted',
  'converted',
  'closed',
]);

// ==================== TABLES ====================

// ১. ডেলিভারি এরিয়া টেবিল (চাঁপাইনবাবগঞ্জের এলাকা ও চার্জ)
export const areas = pgTable('areas', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  bnName: text('bn_name').notNull(),
  deliveryCharge: integer('delivery_charge').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  check('areas_delivery_charge_non_negative', sql`${t.deliveryCharge} >= 0`),
]);

// ২. ইউজার টেবিল (Customer, Rider, Admin)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: roleEnum('role').default('customer').notNull(),
  defaultAddress: text('default_address'),
  defaultAreaId: integer('default_area_id').references(() => areas.id, { onDelete: 'set null' }),
  latitude: decimal('latitude', { precision: 10, scale: 7 }),
  longitude: decimal('longitude', { precision: 10, scale: 7 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('users_role_idx').on(t.role),
]);

// ৩. রাইডার প্রোফাইল (ডকুমেন্ট ও অ্যাডমিন অ্যাপ্রুভাল স্ট্যাটাস)
export const riderProfiles = pgTable('rider_profiles', {
  userId: integer('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  nidNumber: text('nid_number'),
  drivingLicense: text('driving_license'),
  areaId: integer('area_id').references(() => areas.id, { onDelete: 'set null' }),
  approvalStatus: riderApprovalStatusEnum('approval_status').default('pending').notNull(),
  isAvailable: boolean('is_available').default(false).notNull(),
  approvedBy: integer('approved_by').references(() => users.id, { onDelete: 'set null' }),
  approvedAt: timestamp('approved_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('rider_profiles_status_avail_idx').on(t.approvalStatus, t.isAvailable),
  index('rider_profiles_area_idx').on(t.areaId),
]);

// ৪. গোডাউন সিলিন্ডার ইনভেন্টরি (ব্র্যান্ড, ওজন ও ভাল্ব সাইজ অনুযায়ী)
export const cylinders = pgTable('cylinders', {
  id: serial('id').primaryKey(),
  brand: text('brand').notNull(),
  weightKg: integer('weight_kg').notNull(),
  valveSize: valveSizeEnum('valve_size').default('22mm').notNull(),
  refillPrice: integer('refill_price').notNull(),
  newPackagePrice: integer('new_package_price').notNull(),
  filledStock: integer('filled_stock').default(0).notNull(),
  emptyStock: integer('empty_stock').default(0).notNull(),
  damagedStock: integer('damaged_stock').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  uniqueIndex('cylinders_brand_weight_valve_uidx').on(t.brand, t.weightKg, t.valveSize),
  check('cylinders_weight_positive', sql`${t.weightKg} > 0`),
  check('cylinders_price_non_negative', sql`${t.refillPrice} >= 0 AND ${t.newPackagePrice} >= 0`),
  check('cylinders_stock_non_negative', sql`${t.filledStock} >= 0 AND ${t.emptyStock} >= 0 AND ${t.damagedStock} >= 0`),
]);

// ৫. আনুষঙ্গিক পণ্য (রেগুলেটর, পাইপ, চুলা)
export const accessories = pgTable('accessories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  compatibleValve: compatibleValveEnum('compatible_valve').default('universal').notNull(),
  price: integer('price').notNull(),
  stock: integer('stock').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  check('accessories_price_stock_non_negative', sql`${t.price} >= 0 AND ${t.stock} >= 0`),
]);

// ৬. অর্ডার টেবিল (অবশ্যই রেজিস্টার্ড কাস্টমার; তবে phone দিয়ে লগইন ছাড়াই ট্র্যাকিংযোগ্য)
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  trackingCode: text('tracking_code').notNull().unique(),
  customerId: integer('customer_id')
    .references(() => users.id, { onDelete: 'restrict' })
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  riderId: integer('rider_id').references(() => users.id, { onDelete: 'set null' }),
  areaId: integer('area_id').references(() => areas.id, { onDelete: 'set null' }),
  deliveryAddress: text('delivery_address').notNull(),
  latitude: decimal('latitude', { precision: 10, scale: 7 }),
  longitude: decimal('longitude', { precision: 10, scale: 7 }),
  subtotal: integer('subtotal').notNull(),
  deliveryCharge: integer('delivery_charge').default(0).notNull(),
  totalAmount: integer('total_amount').notNull(),
  paymentMethod: paymentMethodEnum('payment_method').default('COD').notNull(),
  paymentTrxId: text('payment_trx_id'),
  isPaid: boolean('is_paid').default(false).notNull(),
  status: orderStatusEnum('status').default('pending').notNull(),
  cancellationReason: text('cancellation_reason'),
  deliveredAt: timestamp('delivered_at'),
  reminderSentAt: timestamp('reminder_sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('orders_customer_id_idx').on(t.customerId),
  index('orders_customer_phone_idx').on(t.customerPhone),
  index('orders_rider_id_idx').on(t.riderId),
  index('orders_status_idx').on(t.status),
  index('orders_created_at_idx').on(t.createdAt),
  check('orders_amounts_non_negative', sql`${t.subtotal} >= 0 AND ${t.deliveryCharge} >= 0 AND ${t.totalAmount} >= 0`),
]);

// ৭. অর্ডার আইটেম টেবিল (মাল্টি-আইটেম, অ্যাক্সেসরিজ, প্রাইস স্ন্যাপশট ও খালি সিলিন্ডার ফেরত হিসাব)
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  itemType: orderItemTypeEnum('item_type').notNull(),
  cylinderId: integer('cylinder_id').references(() => cylinders.id, { onDelete: 'restrict' }),
  accessoryId: integer('accessory_id').references(() => accessories.id, { onDelete: 'restrict' }),
  orderType: orderTypeEnum('order_type'), // cylinder হলে 'refill' বা 'new_package', accessory হলে null
  quantity: integer('quantity').default(1).notNull(),
  unitPrice: integer('unit_price').notNull(),
  emptyReturned: integer('empty_returned').default(0).notNull(), // রিফিল ডেলিভারিতে কাস্টমার কয়টি খালি ফেরত দিল
}, (t) => [
  index('order_items_order_id_idx').on(t.orderId),
  check('order_items_qty_positive', sql`${t.quantity} > 0`),
  check('order_items_price_non_negative', sql`${t.unitPrice} >= 0`),
  check('order_items_empty_returned_valid', sql`${t.emptyReturned} >= 0 AND ${t.emptyReturned} <= ${t.quantity}`),
  check(
    'order_items_target_ref_check',
    sql`(${t.itemType} = 'cylinder' AND ${t.cylinderId} IS NOT NULL AND ${t.accessoryId} IS NULL AND ${t.orderType} IS NOT NULL)
     OR (${t.itemType} = 'accessory' AND ${t.accessoryId} IS NOT NULL AND ${t.cylinderId} IS NULL AND ${t.orderType} IS NULL)`
  ),
]);

// ৮. রাইডার ক্যাশ লেজার (অর্ডার প্রতি ক্যাশ সংগ্রহ ও অ্যাডমিন সেটেলমেন্ট)
export const riderCashLedger = pgTable('rider_cash_ledger', {
  id: serial('id').primaryKey(),
  riderId: integer('rider_id')
    .references(() => users.id, { onDelete: 'restrict' })
    .notNull(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'restrict' })
    .notNull()
    .unique(),
  amountCollected: integer('amount_collected').notNull(),
  isSettledWithAdmin: boolean('is_settled_with_admin').default(false).notNull(),
  settledBy: integer('settled_by').references(() => users.id, { onDelete: 'set null' }),
  settledAt: timestamp('settled_at'),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('rider_cash_ledger_rider_settled_idx').on(t.riderId, t.isSettledWithAdmin),
  check('rider_cash_ledger_amount_non_negative', sql`${t.amountCollected} >= 0`),
]);

// ৯. গোডাউন ইনভেন্টরি মুভমেন্ট লগ (খালি সিলিন্ডার ফেরা, প্ল্যান্ট রিফিল, ড্যামেজ অডিট)
export const inventoryLogs = pgTable('inventory_logs', {
  id: serial('id').primaryKey(),
  cylinderId: integer('cylinder_id')
    .references(() => cylinders.id, { onDelete: 'restrict' })
    .notNull(),
  changeType: inventoryChangeTypeEnum('change_type').notNull(),
  filledDelta: integer('filled_delta').default(0).notNull(),
  emptyDelta: integer('empty_delta').default(0).notNull(),
  damagedDelta: integer('damaged_delta').default(0).notNull(),
  orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
  actorId: integer('actor_id').references(() => users.id, { onDelete: 'set null' }),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('inventory_logs_cylinder_id_idx').on(t.cylinderId),
  index('inventory_logs_order_id_idx').on(t.orderId),
]);

// ১০. B2B বাল্ক ইনকোয়ারি টেবিল (রেস্টুরেন্ট, হোটেল ও বাণিজ্যিক কাস্টমার)
export const b2bInquiries = pgTable('b2b_inquiries', {
  id: serial('id').primaryKey(),
  businessName: text('business_name').notNull(),
  contactName: text('contact_name').notNull(),
  phone: text('phone').notNull(),
  areaId: integer('area_id').references(() => areas.id, { onDelete: 'set null' }),
  estimatedQty: integer('estimated_qty'),
  message: text('message'),
  status: inquiryStatusEnum('status').default('new').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('b2b_inquiries_status_idx').on(t.status),
]);

// ==================== DRIZZLE RELATIONS ====================

export const areasRelations = relations(areas, ({ many }) => ({
  users: many(users),
  riderProfiles: many(riderProfiles),
  orders: many(orders),
  b2bInquiries: many(b2bInquiries),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  defaultArea: one(areas, {
    fields: [users.defaultAreaId],
    references: [areas.id],
  }),
  riderProfile: one(riderProfiles, {
    fields: [users.id],
    references: [riderProfiles.userId],
  }),
  customerOrders: many(orders, { relationName: 'customerOrders' }),
  riderOrders: many(orders, { relationName: 'riderOrders' }),
  cashLedgerEntries: many(riderCashLedger, { relationName: 'riderLedger' }),
}));

export const riderProfilesRelations = relations(riderProfiles, ({ one }) => ({
  user: one(users, {
    fields: [riderProfiles.userId],
    references: [users.id],
  }),
  area: one(areas, {
    fields: [riderProfiles.areaId],
    references: [areas.id],
  }),
  approver: one(users, {
    fields: [riderProfiles.approvedBy],
    references: [users.id],
  }),
}));

export const cylindersRelations = relations(cylinders, ({ many }) => ({
  orderItems: many(orderItems),
  inventoryLogs: many(inventoryLogs),
}));

export const accessoriesRelations = relations(accessories, ({ many }) => ({
  orderItems: many(orderItems),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(users, {
    fields: [orders.customerId],
    references: [users.id],
    relationName: 'customerOrders',
  }),
  rider: one(users, {
    fields: [orders.riderId],
    references: [users.id],
    relationName: 'riderOrders',
  }),
  area: one(areas, {
    fields: [orders.areaId],
    references: [areas.id],
  }),
  items: many(orderItems),
  cashLedgerEntry: one(riderCashLedger, {
    fields: [orders.id],
    references: [riderCashLedger.orderId],
  }),
  inventoryLogs: many(inventoryLogs),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  cylinder: one(cylinders, {
    fields: [orderItems.cylinderId],
    references: [cylinders.id],
  }),
  accessory: one(accessories, {
    fields: [orderItems.accessoryId],
    references: [accessories.id],
  }),
}));

export const riderCashLedgerRelations = relations(riderCashLedger, ({ one }) => ({
  rider: one(users, {
    fields: [riderCashLedger.riderId],
    references: [users.id],
    relationName: 'riderLedger',
  }),
  order: one(orders, {
    fields: [riderCashLedger.orderId],
    references: [orders.id],
  }),
  settler: one(users, {
    fields: [riderCashLedger.settledBy],
    references: [users.id],
  }),
}));

export const inventoryLogsRelations = relations(inventoryLogs, ({ one }) => ({
  cylinder: one(cylinders, {
    fields: [inventoryLogs.cylinderId],
    references: [cylinders.id],
  }),
  order: one(orders, {
    fields: [inventoryLogs.orderId],
    references: [orders.id],
  }),
  actor: one(users, {
    fields: [inventoryLogs.actorId],
    references: [users.id],
  }),
}));

export const b2bInquiriesRelations = relations(b2bInquiries, ({ one }) => ({
  area: one(areas, {
    fields: [b2bInquiries.areaId],
    references: [areas.id],
  }),
}));
