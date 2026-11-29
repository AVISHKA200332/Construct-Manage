require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./Model/UserModel');

const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://Admin:1jRinOK59GDesfiB@cluster0.pmkuy4i.mongodb.net/construct-manage?retryWrites=true&w=majority';

const DEMO_CLIENT = {
  name: 'Saman Wijesinghe',
  gmail: 'client@gmail.com',
  phone: '0779876543',
  role: 'Client',
  age: 44,
  address: 'No. 102, Ward Place, Colombo 07',
  companyDetails: {
    companyName: 'Lanka Urban Holdings',
    companyAddress: '45 Union Place, Colombo 02',
    companyPhone: '0112456789',
    contactPerson: 'Saman Wijesinghe',
  },
  password: 'password123',
};

async function seedClient() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.log('Connected to MongoDB');

    const existing = await User.findOne({ gmail: DEMO_CLIENT.gmail.toLowerCase() });
    if (existing) {
      console.log(`Skipped (already exists): ${existing.name} (${existing.gmail})`);
    } else {
      const created = await User.create(DEMO_CLIENT);
      console.log(`Inserted: ${created.name} (${created.gmail}) [Role: ${created.role}]`);
    }
  } catch (err) {
    console.error('Seed client failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedClient();
