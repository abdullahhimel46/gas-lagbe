import { Router } from 'express';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { areas } from '../db/schema.js';

const router = Router();

/**
 * @swagger
 * /api/areas:
 *   get:
 *     summary: সক্রিয় ডেলিভারি এলাকাগুলোর তালিকা দেখুন
 *     tags: [Areas]
 *     responses:
 *       200:
 *         description: ডেলিভারি এলাকার তালিকা সফলভাবে পাওয়া গেছে
 */
router.get('/', async (req, res) => {
  try {
    const activeAreas = await db
      .select({
        id: areas.id,
        name: areas.name,
        bnName: areas.bnName,
        deliveryCharge: areas.deliveryCharge,
      })
      .from(areas)
      .where(eq(areas.isActive, true))
      .orderBy(asc(areas.id));

    res.json({ success: true, data: activeAreas });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
