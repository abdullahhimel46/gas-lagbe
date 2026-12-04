import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './swagger.js';
import cylindersRouter from './routes/cylinders.routes.js';
import areasRouter from './routes/areas.routes.js';
import inquiriesRouter from './routes/inquiries.routes.js';
import authRouter from './routes/auth.routes.js';
import ordersRouter from './routes/orders.routes.js';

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

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok' });
});

app.use('/api/cylinders', cylindersRouter);
app.use('/api/areas', areasRouter);
app.use('/api/b2b-inquiries', inquiriesRouter);
app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);

// সার্ভার চালু করা
if (process.env.NODE_ENV !== 'production') {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Swagger Docs available at http://localhost:${PORT}/api-docs`);
  });
}

export default app;
