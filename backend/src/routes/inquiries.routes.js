import { Router } from 'express';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { areas, b2bInquiries } from '../db/schema.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

const VALID_INQUIRY_STATUSES = ['new', 'contacted', 'converted', 'closed'];

/**
 * @swagger
 * /api/b2b-inquiries:
 *   get:
 *     summary: List B2B bulk gas inquiries (Admin)
 *     tags: [Inquiries]
 */
router.get('/', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const rows = await db
      .select({
        id: b2bInquiries.id,
        businessName: b2bInquiries.businessName,
        contactName: b2bInquiries.contactName,
        phone: b2bInquiries.phone,
        areaId: b2bInquiries.areaId,
        areaName: areas.bnName,
        estimatedQty: b2bInquiries.estimatedQty,
        message: b2bInquiries.message,
        status: b2bInquiries.status,
        createdAt: b2bInquiries.createdAt,
      })
      .from(b2bInquiries)
      .leftJoin(areas, eq(b2bInquiries.areaId, areas.id))
      .orderBy(desc(b2bInquiries.createdAt))
      .limit(100);

    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /api/b2b-inquiries error:', err);
    return res.status(500).json({
      success: false,
      message: 'B2B ইনকোয়ারি লোড করতে সমস্যা হয়েছে।',
    });
  }
});

/**
 * @swagger
 * /api/b2b-inquiries/{id}:
 *   patch:
 *     summary: Update B2B inquiry status (Admin)
 *     tags: [Inquiries]
 */
router.patch('/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const inquiryId = Number(req.params.id);
    if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
      return res.status(400).json({ success: false, message: 'সঠিক ইনকোয়ারি আইডি দিন।' });
    }

    const { status } = req.body || {};
    if (!status || !VALID_INQUIRY_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: 'সঠিক স্ট্যাটাস দিন।' });
    }

    const [updated] = await db
      .update(b2bInquiries)
      .set({ status })
      .where(eq(b2bInquiries.id, inquiryId))
      .returning();

    if (!updated) {
      return res.status(404).json({ success: false, message: 'ইনকোয়ারি খুঁজে পাওয়া যায়নি।' });
    }

    return res.json({ success: true, data: updated });
  } catch (err) {
    console.error('PATCH /api/b2b-inquiries/:id error:', err);
    return res.status(500).json({
      success: false,
      message: 'ইনকোয়ারি স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে।',
    });
  }
});

/**
 * @swagger
 * /api/b2b-inquiries:
 *   post:
 *     summary: হোটেল, রেস্টুরেন্ট বা B2B বাল্ক গ্যাস ইনকোয়ারি পাঠান
 *     tags: [Inquiries]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "01711000000"
 *               businessName:
 *                 type: string
 *                 example: Padma Hotel & Restaurant
 *               contactName:
 *                 type: string
 *                 example: Rahim Uddin
 *               areaId:
 *                 type: integer
 *                 example: 1
 *               estimatedQty:
 *                 type: integer
 *                 example: 20
 *               message:
 *                 type: string
 *     responses:
 *       201:
 *         description: B2B ইনকোয়ারি সফলভাবে সংরক্ষিত হয়েছে
 *       400:
 *         description: ভুল বা অসম্পূর্ণ তথ্য
 */
router.post('/', async (req, res) => {
  try {
    const { phone, businessName, contactName, areaId, estimatedQty, message } = req.body || {};

    const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
    if (!cleanPhone || cleanPhone.length < 6 || cleanPhone.length > 20) {
      return res.status(400).json({
        success: false,
        message: 'সঠিক মোবাইল নম্বর প্রদান করুন।',
      });
    }

    let validAreaId = null;
    if (areaId !== undefined && areaId !== null && areaId !== '') {
      const parsedAreaId = Number(areaId);
      if (!Number.isInteger(parsedAreaId) || parsedAreaId <= 0) {
        return res.status(400).json({ success: false, message: 'সঠিক areaId প্রদান করুন।' });
      }
      const [existingArea] = await db
        .select({ id: areas.id })
        .from(areas)
        .where(eq(areas.id, parsedAreaId))
        .limit(1);
      if (!existingArea) {
        return res.status(400).json({ success: false, message: 'নির্বাচিত এলাকা পাওয়া যায়নি।' });
      }
      validAreaId = existingArea.id;
    }

    let validEstimatedQty = null;
    if (estimatedQty !== undefined && estimatedQty !== null && estimatedQty !== '') {
      const parsedQty = Number(estimatedQty);
      if (!Number.isInteger(parsedQty) || parsedQty <= 0) {
        return res.status(400).json({
          success: false,
          message: 'estimatedQty অবশ্যই শূন্যের চেয়ে বড় পূর্ণসংখ্যা হতে হবে।',
        });
      }
      validEstimatedQty = parsedQty;
    }

    const [inquiry] = await db
      .insert(b2bInquiries)
      .values({
        businessName:
          typeof businessName === 'string' && businessName.trim()
            ? businessName.trim()
            : 'B2B Callback Request',
        contactName:
          typeof contactName === 'string' && contactName.trim()
            ? contactName.trim()
            : 'B2B Prospect',
        phone: cleanPhone,
        areaId: validAreaId,
        estimatedQty: validEstimatedQty,
        message: typeof message === 'string' && message.trim() ? message.trim() : null,
      })
      .returning();

    res.status(201).json({ success: true, data: inquiry });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
