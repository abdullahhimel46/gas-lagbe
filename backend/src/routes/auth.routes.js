import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { and, eq, or } from 'drizzle-orm';
import { db } from '../db/index.js';
import { areas, riderProfiles, users } from '../db/schema.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return secret;
}

function normalizePhone(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\s-]/g, '').trim();
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role, phone: user.phone },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

function sanitizeUser(user, riderProfile = null) {
  const base = {
    id: user.id,
    name: user.name,
    phone: user.phone,
    role: user.role,
    defaultAddress: user.defaultAddress,
    defaultAreaId: user.defaultAreaId,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
  if (riderProfile) {
    base.riderProfile = {
      nidNumber: riderProfile.nidNumber,
      drivingLicense: riderProfile.drivingLicense,
      areaId: riderProfile.areaId,
      approvalStatus: riderProfile.approvalStatus,
      isAvailable: riderProfile.isAvailable,
    };
  }
  return base;
}

async function resolveAreaId(areaInput) {
  if (!areaInput) return null;
  const parsedId = Number(areaInput);
  if (Number.isInteger(parsedId) && parsedId > 0) {
    const [byId] = await db.select({ id: areas.id }).from(areas).where(eq(areas.id, parsedId)).limit(1);
    return byId?.id ?? null;
  }
  if (typeof areaInput === 'string' && areaInput.trim()) {
    const clean = areaInput.trim();
    const [byName] = await db
      .select({ id: areas.id })
      .from(areas)
      .where(or(eq(areas.bnName, clean), eq(areas.name, clean)))
      .limit(1);
    return byName?.id ?? null;
  }
  return null;
}

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: নতুন কাস্টমার অ্যাকাউন্ট তৈরি করুন
 *     tags: [Auth]
 */
router.post('/register', async (req, res) => {
  try {
    const { name, phone, address, area, password } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanPhone = normalizePhone(phone);

    if (!cleanName) {
      return res.status(400).json({ success: false, message: 'আপনার নাম দিন।' });
    }
    if (cleanPhone.length < 11) {
      return res.status(400).json({ success: false, message: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.phone, cleanPhone)).limit(1);
    if (existing) {
      return res.status(409).json({ success: false, message: 'এই মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const defaultAreaId = await resolveAreaId(area);

    const [created] = await db
      .insert(users)
      .values({
        name: cleanName,
        phone: cleanPhone,
        passwordHash,
        role: 'customer',
        defaultAddress: typeof address === 'string' && address.trim() ? address.trim() : null,
        defaultAreaId,
      })
      .returning();

    const token = signToken(created);
    return res.status(201).json({
      success: true,
      data: { token, user: sanitizeUser(created) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: কাস্টমার বা অ্যাডমিন সাইন ইন
 *     tags: [Auth]
 */
router.post('/login', async (req, res) => {
  try {
    const { phone, password } = req.body || {};
    const cleanPhone = normalizePhone(phone);

    if (cleanPhone.length < 11 || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'মোবাইল নম্বর এবং পাসওয়ার্ড দিন।' });
    }

    const [user] = await db.select().from(users).where(eq(users.phone, cleanPhone)).limit(1);
    if (!user) {
      return res.status(401).json({ success: false, message: 'মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।' });
    }
    if (user.role === 'rider') {
      return res.status(403).json({
        success: false,
        message: 'রাইডার হিসেবে সাইন ইন করতে রাইডার পোর্টাল ব্যবহার করুন।',
      });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'আপনার অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।' });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      data: { token, user: sanitizeUser(user) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/auth/rider/register:
 *   post:
 *     summary: নতুন রাইডার আবেদন জমা দিন (Admin Approval Pending)
 *     tags: [Auth]
 */
router.post('/rider/register', async (req, res) => {
  try {
    const { name, phone, nid, drivingLicense, area, password } = req.body || {};
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanPhone = normalizePhone(phone);

    if (!cleanName) {
      return res.status(400).json({ success: false, message: 'আপনার নাম দিন।' });
    }
    if (cleanPhone.length < 11) {
      return res.status(400).json({ success: false, message: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ success: false, message: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
    }

    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.phone, cleanPhone)).limit(1);
    if (existing) {
      return res.status(409).json({ success: false, message: 'এই মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা হয়েছে।' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const areaId = await resolveAreaId(area);

    const result = await db.transaction(async (tx) => {
      const [createdUser] = await tx
        .insert(users)
        .values({
          name: cleanName,
          phone: cleanPhone,
          passwordHash,
          role: 'rider',
          defaultAreaId: areaId,
        })
        .returning();

      const [createdProfile] = await tx
        .insert(riderProfiles)
        .values({
          userId: createdUser.id,
          nidNumber: typeof nid === 'string' && nid.trim() ? nid.trim() : null,
          drivingLicense:
            typeof drivingLicense === 'string' && drivingLicense.trim() ? drivingLicense.trim() : null,
          areaId,
          approvalStatus: 'pending',
          isAvailable: false,
        })
        .returning();

      return sanitizeUser(createdUser, createdProfile);
    });

    return res.status(201).json({
      success: true,
      message: 'আবেদন জমা হয়েছে। অ্যাডমিন অ্যাপ্রুভ করলে সাইন ইন করতে পারবেন।',
      data: { user: result },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/auth/rider/login:
 *   post:
 *     summary: অনুমোদিত রাইডার সাইন ইন
 *     tags: [Auth]
 */
router.post('/rider/login', async (req, res) => {
  try {
    const { phone, password } = req.body || {};
    const cleanPhone = normalizePhone(phone);

    if (cleanPhone.length < 11 || typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'মোবাইল নম্বর এবং পাসওয়ার্ড দিন।' });
    }

    const [user] = await db.select().from(users).where(eq(users.phone, cleanPhone)).limit(1);
    if (!user || user.role !== 'rider') {
      return res.status(401).json({ success: false, message: 'রাইডার অ্যাকাউন্ট পাওয়া যায়নি।' });
    }
    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'আপনার রাইডার অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।' });
    }

    const [profile] = await db
      .select()
      .from(riderProfiles)
      .where(eq(riderProfiles.userId, user.id))
      .limit(1);

    if (!profile || profile.approvalStatus !== 'approved') {
      const statusMessages = {
        pending: 'আপনার রাইডার আবেদন এখনো অ্যাডমিন অ্যাপ্রুভালের অপেক্ষায় আছে।',
        rejected: 'আপনার রাইডার আবেদনটি বাতিল করা হয়েছে।',
        suspended: 'আপনার রাইডার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।',
      };
      return res.status(403).json({
        success: false,
        message: statusMessages[profile?.approvalStatus] || 'রাইডার অ্যাকাউন্ট অনুমোদিত নয়।',
      });
    }

    const token = signToken(user);
    return res.json({
      success: true,
      data: { token, user: sanitizeUser(user, profile) },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: বর্তমান লগইন করা ইউজারের তথ্য দেখুন
 *     tags: [Auth]
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user.id)).limit(1);
    if (!user) {
      return res.status(404).json({ success: false, message: 'ইউজার পাওয়া যায়নি।' });
    }

    let profile = null;
    if (user.role === 'rider') {
      const [found] = await db
        .select()
        .from(riderProfiles)
        .where(eq(riderProfiles.userId, user.id))
        .limit(1);
      profile = found || null;
    }

    return res.json({ success: true, data: sanitizeUser(user, profile) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/auth/riders:
 *   get:
 *     summary: অনুমোদিত রাইডারদের তালিকা দেখুন (Admin)
 *     tags: [Auth]
 */
router.get('/riders', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const statusParam = typeof req.query.status === 'string' ? req.query.status.trim() : 'approved';
    const validStatuses = ['all', 'pending', 'approved', 'rejected'];
    const statusFilter = validStatuses.includes(statusParam) ? statusParam : 'approved';

    const whereClause =
      statusFilter === 'all'
        ? eq(users.role, 'rider')
        : and(eq(users.role, 'rider'), eq(riderProfiles.approvalStatus, statusFilter));

    const selectFields =
      statusFilter === 'approved'
        ? {
            id: users.id,
            name: users.name,
            phone: users.phone,
          }
        : {
            id: users.id,
            name: users.name,
            phone: users.phone,
            approvalStatus: riderProfiles.approvalStatus,
            nidNumber: riderProfiles.nidNumber,
            licenseNumber: riderProfiles.drivingLicense,
          };

    const rows = await db
      .select(selectFields)
      .from(users)
      .innerJoin(riderProfiles, eq(users.id, riderProfiles.userId))
      .where(whereClause);

    return res.json({ success: true, data: rows });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * @swagger
 * /api/auth/riders/{id}/approval:
 *   patch:
 *     summary: রাইডারের অনুমোদন স্ট্যাটাস পরিবর্তন করুন (Admin)
 *     tags: [Auth]
 */
router.patch('/riders/:id/approval', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const riderId = Number(req.params.id);
    if (!Number.isInteger(riderId) || riderId <= 0) {
      return res.status(404).json({
        success: false,
        message: 'রাইডার প্রোফাইল পাওয়া যায়নি।',
      });
    }

    const { status } = req.body || {};

    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'সঠিক স্ট্যাটাস দিন (approved, rejected, অথবা pending)।',
      });
    }

    const updated = await db
      .update(riderProfiles)
      .set({ approvalStatus: status })
      .where(eq(riderProfiles.userId, riderId))
      .returning({
        userId: riderProfiles.userId,
        approvalStatus: riderProfiles.approvalStatus,
      });

    if (!updated.length) {
      return res.status(404).json({
        success: false,
        message: 'রাইডার প্রোফাইল পাওয়া যায়নি।',
      });
    }

    return res.json({ success: true, data: updated[0] });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
