import { Router } from 'express';
import { db } from '../db/index.js';
import { cylinders } from '../db/schema.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

/**
 * @swagger
 * /api/cylinders:
 *   get:
 *     summary: গোডাউনের সব সিলিন্ডার ও স্টক দেখুন
 *     tags: [Cylinders]
 *     responses:
 *       200:
 *         description: সিলিন্ডারের তালিকা সফলভাবে পাওয়া গেছে
 */
router.get('/', async (req, res) => {
  try {
    const allCylinders = await db.select().from(cylinders);
    res.json({ success: true, data: allCylinders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/cylinders:
 *   post:
 *     summary: গোডাউনে নতুন ব্র্যান্ডের সিলিন্ডার যোগ করুন (Admin)
 *     tags: [Cylinders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - brand
 *               - weightKg
 *               - refillPrice
 *               - newPackagePrice
 *             properties:
 *               brand:
 *                 type: string
 *                 example: Bashundhara
 *               weightKg:
 *                 type: integer
 *                 example: 12
 *               valveSize:
 *                 type: string
 *                 enum: [22mm, 20mm]
 *                 example: 22mm
 *               refillPrice:
 *                 type: integer
 *                 example: 1450
 *               newPackagePrice:
 *                 type: integer
 *                 example: 2800
 *               filledStock:
 *                 type: integer
 *                 example: 50
 *               emptyStock:
 *                 type: integer
 *                 example: 10
 *     responses:
 *       201:
 *         description: সিলিন্ডার সফলভাবে যোগ হয়েছে
 */
router.post('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const { brand, weightKg, valveSize, refillPrice, newPackagePrice, filledStock, emptyStock } = req.body;
    const [newCylinder] = await db
      .insert(cylinders)
      .values({
        brand,
        weightKg,
        valveSize: valveSize || '22mm',
        refillPrice,
        newPackagePrice,
        filledStock: filledStock || 0,
        emptyStock: emptyStock || 0,
      })
      .returning();

    res.status(201).json({ success: true, data: newCylinder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
