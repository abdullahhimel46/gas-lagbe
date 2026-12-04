import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { db } from './index.js';
import { areas, cylinders, accessories, users } from './schema.js';

const INITIAL_AREAS = [
  { name: 'Baten Kha Mor', bnName: 'বাতেন খাঁ মোড়', deliveryCharge: 30 },
  { name: 'Arambagh', bnName: 'আরামবাগ', deliveryCharge: 30 },
  { name: 'Fakirpara', bnName: 'ফকিরপাড়া', deliveryCharge: 30 },
  { name: 'New Market', bnName: 'নিউমার্কেট', deliveryCharge: 30 },
  { name: 'Boro Indara Mor', bnName: 'বড় ইন্দারা মোড়', deliveryCharge: 30 },
  { name: 'Shanti Mor', bnName: 'শান্তি মোড়', deliveryCharge: 30 },
  { name: 'Bishwaroad Mor', bnName: 'বিশ্বরোড মোড়', deliveryCharge: 40 },
  { name: 'Gabtola', bnName: 'গাবতলা', deliveryCharge: 30 },
  { name: 'Club Super Market Area', bnName: 'ক্লাব সুপার মার্কেট এলাকা', deliveryCharge: 30 },
  { name: 'Puratan Bazar', bnName: 'পুরাতন বাজার', deliveryCharge: 40 },
];

const INITIAL_CYLINDERS = [
  {
    brand: 'Bashundhara',
    weightKg: 12,
    valveSize: '22mm',
    refillPrice: 1450,
    newPackagePrice: 2800,
    filledStock: 40,
    emptyStock: 10,
    damagedStock: 0,
  },
  {
    brand: 'Omera',
    weightKg: 12,
    valveSize: '22mm',
    refillPrice: 1450,
    newPackagePrice: 2850,
    filledStock: 35,
    emptyStock: 8,
    damagedStock: 0,
  },
  {
    brand: 'Jamuna',
    weightKg: 12,
    valveSize: '20mm',
    refillPrice: 1430,
    newPackagePrice: 2750,
    filledStock: 25,
    emptyStock: 5,
    damagedStock: 0,
  },
];

const INITIAL_ACCESSORIES = [
  { name: '22mm Gas Regulator', compatibleValve: '22mm', price: 350, stock: 25 },
  { name: '20mm Gas Regulator', compatibleValve: '20mm', price: 350, stock: 20 },
  { name: 'High Pressure Gas Pipe (1.5m)', compatibleValve: 'universal', price: 220, stock: 30 },
];

async function seed() {
  console.log('Seeding database...');

  await db.insert(areas).values(INITIAL_AREAS).onConflictDoNothing({ target: areas.name });

  await db
    .insert(cylinders)
    .values(INITIAL_CYLINDERS)
    .onConflictDoNothing({ target: [cylinders.brand, cylinders.weightKg, cylinders.valveSize] });

  await db
    .insert(accessories)
    .values(INITIAL_ACCESSORIES)
    .onConflictDoNothing({ target: accessories.name });

  const adminPhone = process.env.SEED_ADMIN_PHONE;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (adminPhone && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await db
      .insert(users)
      .values({
        name: process.env.SEED_ADMIN_NAME || 'Gas Lagbe Admin',
        phone: adminPhone,
        passwordHash,
        role: 'admin',
      })
      .onConflictDoNothing({ target: users.phone });
    console.log('Admin user ensured.');
  } else {
    console.log('Skipping admin seed: set SEED_ADMIN_PHONE and SEED_ADMIN_PASSWORD in .env to seed admin.');
  }

  console.log('Seed completed successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
