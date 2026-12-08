require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

async function main() {
  const [emailValue, role] = process.argv.slice(2);
  const email = typeof emailValue === 'string' ? emailValue.trim().toLowerCase() : '';
  if (!email || !['admin', 'trainer'].includes(role)) {
    throw new Error('Usage: npm run assign:staff -- <email> <admin|trainer>');
  }
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  try {
    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOneAndUpdate(
      { email },
      { $set: { role, approvalStatus: 'approved' } },
      { new: true, runValidators: true },
    );
    if (!user) throw new Error('Registered account not found');
    console.log(`Assigned ${role} role to the registered account.`);
  } finally {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
