/* eslint-disable no-console */
require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Lead = require('../models/Lead');
const ActivityLog = require('../models/ActivityLog');

const SAMPLE_LEADS = [
  { name: 'Ananya Rao', email: 'ananya.rao@example.com', company: 'Bluewave Retail', status: 'new', source: 'public_form' },
  { name: 'Vikram Singh', email: 'vikram.singh@example.com', company: 'Northline Logistics', status: 'contacted', source: 'referral' },
  { name: 'Priya Menon', email: 'priya.menon@example.com', company: 'Orbit Fintech', status: 'qualified', source: 'public_form' },
  { name: 'Rahul Deshpande', email: 'rahul.d@example.com', company: 'GreenLeaf Foods', status: 'proposal', source: 'linkedin' },
  { name: 'Sara Fernandes', email: 'sara.f@example.com', company: 'Cortex Labs', status: 'won', source: 'public_form' },
  { name: 'Imran Sheikh', email: 'imran.sheikh@example.com', company: 'Vanta Realty', status: 'lost', source: 'referral' },
];

async function seed() {
  await connectDB(process.env.MONGO_URI);
  console.log('[seed] connected to database');

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@digitalheroes.test').toLowerCase();
  const memberEmail = (process.env.SEED_MEMBER_EMAIL || 'member@digitalheroes.test').toLowerCase();

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Admin User',
      email: adminEmail,
      password: process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
      role: 'admin',
    });
    console.log(`[seed] created admin: ${adminEmail}`);
  } else {
    console.log(`[seed] admin already exists: ${adminEmail}`);
  }

  let member = await User.findOne({ email: memberEmail });
  if (!member) {
    member = await User.create({
      name: 'Member User',
      email: memberEmail,
      password: process.env.SEED_MEMBER_PASSWORD || 'Member@12345',
      role: 'member',
    });
    console.log(`[seed] created member: ${memberEmail}`);
  } else {
    console.log(`[seed] member already exists: ${memberEmail}`);
  }

  const existingLeadCount = await Lead.countDocuments();
  if (existingLeadCount === 0) {
    for (let i = 0; i < SAMPLE_LEADS.length; i += 1) {
      const data = SAMPLE_LEADS[i];
      const assignedTo = i % 2 === 0 ? member._id : null;
      const lead = await Lead.create({ ...data, assignedTo });
      await ActivityLog.create({ lead: lead._id, actor: null, action: 'lead_created', meta: { via: 'seed' } });
      if (assignedTo) {
        await ActivityLog.create({
          lead: lead._id,
          actor: admin._id,
          action: 'assigned',
          meta: { from: null, to: assignedTo.toString() },
        });
      }
    }
    console.log(`[seed] created ${SAMPLE_LEADS.length} sample leads`);
  } else {
    console.log('[seed] leads already exist, skipping sample lead creation');
  }

  console.log('[seed] done');
  await disconnectDB();
  process.exit(0);
}

seed().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
