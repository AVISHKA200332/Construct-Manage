require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./Model/UserModel');

const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://Admin:1jRinOK59GDesfiB@cluster0.pmkuy4i.mongodb.net/construct-manage?retryWrites=true&w=majority';

const DEMO_SUPERVISORS = [
  {
    name: 'Nuwan Wickramasinghe',
    gmail: 'nuwan.sup@gmail.com',
    phone: '0772345601',
    role: 'Site Supervisor',
    age: 34,
    address: 'No. 22, Nawala Road, Rajagiriya',
    password: 'password123',
  },
  {
    name: 'Tharindu Jayasinghe',
    gmail: 'tharindu.sup@gmail.com',
    phone: '0772345602',
    role: 'Site Supervisor',
    age: 31,
    address: 'No. 15, Temple Road, Dehiwala',
    password: 'password123',
  },
  {
    name: 'Pradeep Kumara',
    gmail: 'pradeep.sup@gmail.com',
    phone: '0772345603',
    role: 'Site Supervisor',
    age: 37,
    address: 'No. 40, Katugastota Road, Kandy',
    password: 'password123',
  },
  {
    name: 'Sanjaya Rathnayake',
    gmail: 'sanjaya.sup@gmail.com',
    phone: '0772345604',
    role: 'Site Supervisor',
    age: 33,
    address: 'No. 8, Wakwella Road, Galle',
    password: 'password123',
  },
  {
    name: 'Mahesh Senanayake',
    gmail: 'mahesh.sup@gmail.com',
    phone: '0772345605',
    role: 'Site Supervisor',
    age: 36,
    address: 'No. 63, Negombo Road, Ja-Ela',
    password: 'password123',
  },
];

async function seedSupervisors() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.log('Connected to MongoDB');

    let inserted = 0;
    let skipped = 0;

    for (const data of DEMO_SUPERVISORS) {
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
    console.error('Seed supervisors failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedSupervisors();
