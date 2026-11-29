require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./Model/UserModel');
const Project = require('./Model/ProjectModel');

const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb+srv://Admin:1jRinOK59GDesfiB@cluster0.pmkuy4i.mongodb.net/construct-manage?retryWrites=true&w=majority';

function daysFromToday(offsetDays) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

const DEMO_PROJECTS = [
  {
    name: 'Colombo Skyline Commercial Tower',
    client: 'Lanka Urban Holdings',
    clientContact: {
      phone: '0112456789',
      email: 'projects@lankaurban.lk',
      bankAccount: '100234567890',
    },
    status: 'In Progress',
    priority: 'High',
    startDate: daysFromToday(-45),
    endDate: daysFromToday(120),
    budget: 85000000,
    completion: 62,
    description: 'Twelve-story commercial office complex with basement parking and solar facade.',
    location: { address: '45 Union Place', city: 'Colombo' },
  },
  {
    name: 'Kandy Hillside Luxury Villas',
    client: 'Perera Estates Ltd',
    clientContact: {
      phone: '0812233445',
      email: 'info@pereraestates.lk',
      bankAccount: '200345678901',
    },
    status: 'In Progress',
    priority: 'Critical',
    startDate: daysFromToday(-20),
    endDate: daysFromToday(18),
    budget: 42000000,
    completion: 48,
    description: 'Residential gated community featuring six modern eco-friendly villas.',
    location: { address: '18 Hanthana Road', city: 'Kandy' },
  },
  {
    name: 'Galle Fort Heritage Boutique Hotel',
    client: 'Southern Coast Hospitality',
    clientContact: {
      phone: '0912245566',
      email: 'dev@southerncoast.lk',
      bankAccount: '300456789012',
    },
    status: 'Planning',
    priority: 'Medium',
    startDate: daysFromToday(10),
    endDate: daysFromToday(180),
    budget: 65000000,
    completion: 15,
    description: 'Restoration and structural reinforcement of a colonial boutique hotel.',
    location: { address: '12 Church Street', city: 'Galle' },
  },
  {
    name: 'Negombo Logistics Warehouse Hub',
    client: 'Ceylon Freight Solutions',
    clientContact: {
      phone: '0312277889',
      email: 'ops@ceylonfreight.lk',
      bankAccount: '400567890123',
    },
    status: 'On Hold',
    priority: 'High',
    startDate: daysFromToday(-60),
    endDate: daysFromToday(60),
    budget: 54000000,
    completion: 35,
    description: 'High-bay steel warehouse facility with automated loading docks.',
    location: { address: '88 Airport Road', city: 'Katunayake' },
  },
  {
    name: 'Nugegoda Community Medical Center',
    client: 'Metro Health Trust',
    clientContact: {
      phone: '0112812345',
      email: 'admin@metrohealth.lk',
      bankAccount: '500678901234',
    },
    status: 'Completed',
    priority: 'Medium',
    startDate: daysFromToday(-150),
    endDate: daysFromToday(5),
    budget: 38000000,
    completion: 100,
    description: 'Three-story outpatient clinic and diagnostic laboratory building.',
    location: { address: '210 High Level Road', city: 'Nugegoda' },
  },
];

async function seedProjects() {
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    console.log('Connected to MongoDB');

    const managers = await User.find({ role: { $in: ['Project Manager', 'Site Manager'] } }).select('_id name age').lean();
    if (managers.length === 0) {
      console.error('No Site Managers found in database. Run seedSiteManagers.js first.');
      process.exitCode = 1;
      return;
    }

    // Shuffle managers so assignment is random across the 5 projects
    const shuffled = [...managers].sort(() => Math.random() - 0.5);

    let inserted = 0;
    let skipped = 0;

    for (let i = 0; i < DEMO_PROJECTS.length; i++) {
      const projData = DEMO_PROJECTS[i];
      const existing = await Project.findOne({ name: projData.name });
      if (existing) {
        console.log(`Skipped (already exists): ${projData.name}`);
        skipped++;
        continue;
      }

      const assigned = shuffled[i % shuffled.length];
      const doc = new Project({
        ...projData,
        siteManager: assigned._id,
        projectManager: {
          name: assigned.name,
          age: assigned.age || 36,
          experience: 6 + (i % 7),
        },
      });
      await doc.save();
      console.log(`Inserted: "${doc.name}" (${doc.projectId}) -> Assigned Manager: ${assigned.name}`);
      inserted++;
    }

    console.log(`Done! Inserted: ${inserted}, Skipped: ${skipped}`);
  } catch (err) {
    console.error('Seed projects failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProjects();
