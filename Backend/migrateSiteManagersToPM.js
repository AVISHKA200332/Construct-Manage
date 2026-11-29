require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./Model/UserModel');

const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://Admin:1jRinOK59GDesfiB@cluster0.pmkuy4i.mongodb.net/construct-manage?retryWrites=true&w=majority';

async function migrate() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    const res = await User.updateMany(
      { role: 'Site Manager' },
      { $set: { role: 'Project Manager' } }
    );
    console.log(`Migrated Site Manager -> Project Manager: matched=${res.matchedCount}, modified=${res.modifiedCount}`);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

migrate();
