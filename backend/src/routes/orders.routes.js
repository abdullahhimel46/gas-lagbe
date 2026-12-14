import { Router } from 'express';
import crypto from 'node:crypto';
import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { areas, cylinders, orderItems, orders, riderCashLedger, users } from '../db/schema.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

function generateTrackingCode() {
  const num = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(1).toString('hex').toUpperCase();
  return `GL-${num}${suffix}`;
}

async function attachItemsToOrders(orderRows) {
  if (orderRows.length === 0) return [];
  const orderIds = orderRows.map((o) => o.id);
  const items = await db
    .select({
      orderId: orderItems.orderId,
      cylinderId: orderItems.cylinderId,
      orderType: orderItems.orderType,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
      brand: cylinders.brand,
      weightKg: cylinders.weightKg,
    })
    .from(orderItems)
    .leftJoin(cylinders, eq(orderItems.cylinderId, cylinders.id))
    .where(inArray(orderItems.orderId, orderIds));

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.orderId)) itemsByOrder.set(item.orderId, []);
    itemsByOrder.get(item.orderId).push(item);
  }

  return orderRows.map((o) => ({
    ...o,
    items: itemsByOrder.get(o.id) || [],
  }));
}

const VALID_ORDER_STATUSES = ['pending', 'assigned', 'on_the_way', 'delivered', 'cancelled'];

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: List recent orders (admin only)
 *     tags: [Orders]
 */
router.get('/', requireAuth, requireRole('admin', 'rider'), async (req, res) => {
  try {
    const baseQuery = db
      .select({
        id: orders.id,
        trackingCode: orders.trackingCode,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        deliveryAddress: orders.deliveryAddress,
        latitude: orders.latitude,
        longitude: orders.longitude,
        totalAmount: orders.totalAmount,
        paymentMethod: orders.paymentMethod,
        status: orders.status,
        riderId: orders.riderId,
        riderName: users.name,
        areaName: areas.bnName,
        cashSettled: sql`COALESCE(${riderCashLedger.isSettledWithAdmin}, false)`,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .leftJoin(users, eq(orders.riderId, users.id))
      .leftJoin(areas, eq(orders.areaId, areas.id))
      .leftJoin(riderCashLedger, eq(orders.id, riderCashLedger.orderId));

    const currentUserId = req.user.id || req.user.userId;
    const rows =
      req.user.role === 'rider' && currentUserId
        ? await baseQuery
            .where(or(eq(orders.riderId, currentUserId), eq(orders.status, 'pending')))
            .orderBy(desc(orders.createdAt))
            .limit(100)
        : await baseQuery.orderBy(desc(orders.createdAt)).limit(100);

    const enriched = await attachItemsToOrders(rows);
    return res.json({ success: true, data: enriched, orders: enriched });
  } catch (err) {
    console.error('GET /api/orders error:', err);
    return res.status(500).json({
      success: false,
      message: 'অর্ডার তালিকা লোড করতে সমস্যা হয়েছে।',
    });
  }
});

/**
 * @swagger
 * /api/orders/{id}/status:
 *   patch:
 *     summary: Update order status or rider assignment (admin or rider)
 *     tags: [Orders]
 */
router.patch('/:id/status', requireAuth, requireRole('admin', 'rider'), async (req, res) => {
  try {
    const rawId = String(req.params.id || '').trim();
    const numericId = Number(rawId);
    const isNumeric = Number.isInteger(numericId) && numericId > 0;

    const { status, riderId } = req.body;
    if (!status || !VALID_ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'সঠিক অর্ডার স্ট্যাটাস দিন।',
      });
    }

    const updates = {
      status,
      updatedAt: new Date(),
      ...(status === 'delivered' ? { deliveredAt: new Date() } : {}),
    };

    if (riderId !== undefined) {
      const parsedRiderId = riderId === null || riderId === '' ? null : Number(riderId);
      if (parsedRiderId !== null && (!Number.isInteger(parsedRiderId) || parsedRiderId <= 0)) {
        return res.status(400).json({
          success: false,
          message: 'সঠিক রাইডার আইডি দিন।',
        });
      }
      updates.riderId = parsedRiderId;
    }

    const whereClause = isNumeric
      ? eq(orders.id, numericId)
      : eq(orders.trackingCode, rawId.toUpperCase());

    if (req.user.role === 'rider') {
      const currentUserId = req.user.id || req.user.userId;
      const [existing] = await db
        .select({ id: orders.id, riderId: orders.riderId, status: orders.status })
        .from(orders)
        .where(whereClause)
        .limit(1);

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'অর্ডারটি খুঁজে পাওয়া যায়নি।',
        });
      }

      if (existing.riderId && existing.riderId !== currentUserId) {
        return res.status(403).json({
          success: false,
          message: 'আপনি অন্য রাইডারের অর্ডার আপডেট করতে পারবেন না।',
        });
      }

      if (updates.riderId !== undefined && updates.riderId !== currentUserId) {
        return res.status(403).json({
          success: false,
          message: 'রাইডার অন্য রাইডারকে অর্ডার অ্যাসাইন করতে পারবেন না।',
        });
      }

      if (!existing.riderId && status === 'on_the_way' && currentUserId) {
        updates.riderId = currentUserId;
      }
    }

    const [updated] = await db
      .update(orders)
      .set(updates)
      .where(whereClause)
      .returning();

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'অর্ডারটি খুঁজে পাওয়া যায়নি।',
      });
    }

    if (updated.status === 'delivered' && updated.riderId) {
      await db
        .insert(riderCashLedger)
        .values({
          riderId: updated.riderId,
          orderId: updated.id,
          amountCollected: updated.totalAmount,
          isSettledWithAdmin: false,
        })
        .onConflictDoNothing({ target: riderCashLedger.orderId });
    }

    return res.json({ success: true, data: updated, order: updated });
  } catch (err) {
    console.error('PATCH /api/orders/:id/status error:', err);
    return res.status(500).json({
      success: false,
      message: 'অর্ডার স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।',
    });
  }
});

/**
 * @swagger
 * /api/orders/ledger/{riderId}/settle:
 *   post:
 *     summary: Settle all unsettled cash for a rider (admin only)
 *     tags: [Orders]
 */
router.post('/ledger/:riderId/settle', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const parsedRiderId = Number(req.params.riderId);
    if (!Number.isInteger(parsedRiderId) || parsedRiderId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'সঠিক রাইডার আইডি দিন।',
      });
    }

    const settledBy = req.user.id || req.user.userId || null;
    const settledRows = await db
      .update(riderCashLedger)
      .set({
        isSettledWithAdmin: true,
        settledBy,
        settledAt: new Date(),
      })
      .where(
        and(
          eq(riderCashLedger.riderId, parsedRiderId),
          eq(riderCashLedger.isSettledWithAdmin, false)
        )
      )
      .returning();

    return res.json({
      success: true,
      settledCount: settledRows.length,
    });
  } catch (err) {
    console.error('POST /api/orders/ledger/:riderId/settle error:', err);
    return res.status(500).json({
      success: false,
      message: 'ক্যাশ সেটলমেন্ট করতে সমস্যা হয়েছে।',
    });
  }
});

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Place a new LPG cylinder order (authenticated customer)
 *     tags: [Orders]
 */
router.post('/', requireAuth, requireRole('customer', 'admin'), async (req, res) => {
  try {
    const {
      customerName,
      phone,
      customerPhone,
      address,
      deliveryAddress,
      latitude,
      longitude,
      areaId,
      paymentMethod = 'COD',
      items,
      cylinderId,
      orderType,
      quantity,
    } = req.body;

    const cleanName = String(customerName || '').trim();
    const cleanPhone = String(customerPhone || phone || '').trim();
    const cleanAddress = String(deliveryAddress || address || '').trim();

    if (!cleanName || !cleanPhone || !cleanAddress) {
      return res.status(400).json({
        success: false,
        message: 'নাম, মোবাইল নম্বর এবং ডেলিভারি ঠিকানা অবশ্যই দিতে হবে।',
      });
    }

    const rawItems = Array.isArray(items) && items.length > 0
      ? items
      : cylinderId
        ? [{ cylinderId, orderType: orderType || 'refill', quantity: quantity || 1 }]
        : [];

    if (rawItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'অর্ডার করার জন্য অন্তত একটি সিলিন্ডার নির্বাচন করুন।',
      });
    }

    for (const item of rawItems) {
      const qty = Number(item.quantity);
      if (!item.cylinderId || !Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({
          success: false,
          message: 'সঠিক সিলিন্ডার ও পরিমাণ (কমপক্ষে ১) দিন।',
        });
      }
      if (!['refill', 'new_package'].includes(item.orderType)) {
        return res.status(400).json({
          success: false,
          message: 'অর্ডারের ধরন refill অথবা new_package হতে হবে।',
        });
      }
    }

    const customerId = req.user.id;

    // Fetch cylinders & validate stock
    const cylIds = [...new Set(rawItems.map((i) => Number(i.cylinderId)))];
    const cylRows = await db
      .select()
      .from(cylinders)
      .where(inArray(cylinders.id, cylIds));

    const cylMap = new Map(cylRows.map((c) => [c.id, c]));
    let subtotal = 0;
    const preparedItems = [];

    for (const item of rawItems) {
      const cyl = cylMap.get(Number(item.cylinderId));
      if (!cyl) {
        return res.status(404).json({
          success: false,
          message: `সিলিন্ডার (ID: ${item.cylinderId}) পাওয়া যায়নি।`,
        });
      }
      const qty = Number(item.quantity);
      if (cyl.filledStock < qty) {
        return res.status(400).json({
          success: false,
          message: `${cyl.brand} (${cyl.weightKg} কেজি) পর্যাপ্ত স্টকে নেই।`,
        });
      }
      const unitPrice = item.orderType === 'new_package' ? cyl.newPackagePrice : cyl.refillPrice;
      subtotal += unitPrice * qty;
      preparedItems.push({
        cylinderId: cyl.id,
        orderType: item.orderType,
        quantity: qty,
        unitPrice,
      });
    }

    // Delivery charge from area if provided
    let deliveryCharge = 0;
    const parsedAreaId = areaId ? Number(areaId) : null;
    if (parsedAreaId) {
      const [area] = await db
        .select({ deliveryCharge: areas.deliveryCharge })
        .from(areas)
        .where(eq(areas.id, parsedAreaId))
        .limit(1);
      if (area) deliveryCharge = area.deliveryCharge;
    }

    const totalAmount = subtotal + deliveryCharge;
    const trackingCode = generateTrackingCode();
    const validPayment = ['COD', 'bKash', 'Nagad'].includes(paymentMethod) ? paymentMethod : 'COD';

    const parsedLat = latitude !== undefined && latitude !== null && latitude !== '' ? Number(latitude) : null;
    const parsedLng = longitude !== undefined && longitude !== null && longitude !== '' ? Number(longitude) : null;
    const hasValidCoords =
      parsedLat !== null &&
      parsedLng !== null &&
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180;

    const createdOrder = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          trackingCode,
          customerId,
          customerName: cleanName,
          customerPhone: cleanPhone,
          areaId: parsedAreaId,
          deliveryAddress: cleanAddress,
          ...(hasValidCoords
            ? {
                latitude: parsedLat.toFixed(7),
                longitude: parsedLng.toFixed(7),
              }
            : {}),
          subtotal,
          deliveryCharge,
          totalAmount,
          paymentMethod: validPayment,
          status: 'pending',
        })
        .returning();

      for (const item of preparedItems) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          itemType: 'cylinder',
          cylinderId: item.cylinderId,
          orderType: item.orderType,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          emptyReturned: 0,
        });

        await tx
          .update(cylinders)
          .set({ filledStock: sql`${cylinders.filledStock} - ${item.quantity}` })
          .where(eq(cylinders.id, item.cylinderId));
      }

      return order;
    });

    return res.status(201).json({
      success: true,
      order: {
        ...createdOrder,
        items: preparedItems,
      },
    });
  } catch (err) {
    console.error('POST /api/orders error:', err);
    return res.status(500).json({
      success: false,
      message: 'অর্ডার তৈরি করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    });
  }
});

/**
 * @swagger
 * /api/orders/track:
 *   get:
 *     summary: Track orders by customer phone or tracking code
 *     tags: [Orders]
 */
router.get('/track', async (req, res) => {
  try {
    const query = String(req.query.phone || '').trim();
    if (!query) {
      return res.status(400).json({
        success: false,
        message: 'ট্র্যাক করতে মোবাইল নম্বর অথবা অর্ডার কোড দিন।',
      });
    }

    const matchedOrders = await db
      .select({
        id: orders.id,
        trackingCode: orders.trackingCode,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        deliveryAddress: orders.deliveryAddress,
        latitude: orders.latitude,
        longitude: orders.longitude,
        totalAmount: orders.totalAmount,
        paymentMethod: orders.paymentMethod,
        status: orders.status,
        riderName: users.name,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .leftJoin(users, eq(orders.riderId, users.id))
      .where(or(eq(orders.customerPhone, query), eq(orders.trackingCode, query.toUpperCase())))
      .orderBy(desc(orders.createdAt))
      .limit(5);

    if (matchedOrders.length === 0) {
      return res.json({
        success: true,
        data: null,
        orders: [],
      });
    }

    const enriched = await attachItemsToOrders(matchedOrders);

    return res.json({
      success: true,
      data: enriched[0],
      orders: enriched,
    });
  } catch (err) {
    console.error('GET /api/orders/track error:', err);
    return res.status(500).json({
      success: false,
      message: 'অর্ডার ট্র্যাক করতে সমস্যা হয়েছে।',
    });
  }
});

export default router;
