require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./Model/UserModel');

const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://Admin:1jRinOK59GDesfiB@cluster0.pmkuy4i.mongodb.net/construct-manage?retryWrites=true&w=majority';

const DEMO_SITE_MANAGERS = [
  {
    name: 'Kasun Perera',
    gmail: 'kasun.sm@gmail.com',
    phone: '0771234501',
    role: 'Project Manager',
    age: 38,
    address: 'No. 14, Galle Road, Colombo 03',
    password: 'password123',
  },
  {
    name: 'Nimal Jayawardena',
    gmail: 'nimal.sm@gmail.com',
    phone: '0771234502',
    role: 'Project Manager',
    age: 42,
    address: 'No. 28, Kandy Road, Kadawatha',
    password: 'password123',
  },
  {
    name: 'Chamara Silva',
    gmail: 'chamara.sm@gmail.com',
    phone: '0771234503',
    role: 'Project Manager',
    age: 35,
    address: 'No. 52, High Level Road, Maharagama',
    password: 'password123',
  },
  {
    name: 'Ruwan Fernando',
    gmail: 'ruwan.sm@gmail.com',
    phone: '0771234504',
    role: 'Project Manager',
    age: 40,
    address: 'No. 9, Negombo Road, Wattala',
    password: 'password123',
  },
  {
    name: 'Dinesh Bandara',
    gmail: 'dinesh.sm@gmail.com',
    phone: '0771234505',
    role: 'Project Manager',
    age: 36,
    address: 'No. 71, Peradeniya Road, Kandy',
    password: 'password123',
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.log('Connected to MongoDB');

    let inserted = 0;
    let skipped = 0;

    for (const data of DEMO_SITE_MANAGERS) {
      const existing = await User.findOne({ gmail: data.gmail.toLowerCase() });
      if (existing) {
        console.log(`Skipped (already exists): ${data.name} (${data.gmail})`);
        skipped++;
      } else {
        await User.create(data);
        console.log(`Inserted: ${data.name} (${data.gmail})`);
        inserted++;
      }
    }

    console.log(`Done! Inserted: ${inserted}, Skipped: ${skipped}`);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
