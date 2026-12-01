import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger.js';
import { db } from './db/index.js';
import { cylinders } from './db/schema.js';

const app = express();
app.use(cors());
app.use(express.json());

// শুধুমাত্র লোকাল ডেভেলপমেন্টে Swagger চালু থাকবে, লাইভ সার্ভারে বন্ধ থাকবে
if (process.env.NODE_ENV !== 'production') {
  const CSS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui.min.css';
  const JS_URLS = [
    'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-bundle.js',
    'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-standalone-preset.js',
  ];

  

  app.use(
    '/api-docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      customCssUrl: CSS_URL,
      customJs: JS_URLS,
    })
  );
}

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

app.get('/api/cylinders', async (req, res) => {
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
 *     summary: গোডাউনে নতুন ব্র্যান্ডের সিলিন্ডার যোগ করুন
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


app.post('/api/cylinders', async (req, res) => {
  try {
    const { brand, weightKg, refillPrice, newPackagePrice, filledStock, emptyStock } = req.body;
    const [newCylinder] = await db
      .insert(cylinders)
      .values({
        brand,
        weightKg,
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

// সার্ভার চালু করা
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Swagger Docs available at http://localhost:${PORT}/api-docs`);
  });
}

export default app;
