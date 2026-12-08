require('dotenv').config();
const mongoose = require('mongoose');
const StudentProfile = require('../models/StudentProfile');

async function migrateStudentProfiles() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  await mongoose.connect(process.env.MONGO_URI);

  const users = mongoose.connection.collection('users');
  const legacyStudents = await users.find({ role: { $in: ['student', 'user'] } }).toArray();
  let created = 0;

  for (const user of legacyStudents) {
    let trainerId = null;
    if (user.trainerId && mongoose.isValidObjectId(user.trainerId)) {
      const trainer = await users.findOne({ _id: user.trainerId, role: 'trainer' }, { projection: { _id: 1 } });
      if (trainer) trainerId = trainer._id;
    }

    if (!trainerId && typeof user.trainerName === 'string' && user.trainerName.trim()) {
      const trainer = await users.findOne(
        { username: user.trainerName.trim(), role: 'trainer' },
        { projection: { _id: 1 } },
      );
      if (trainer) trainerId = trainer._id;
    }

    const result = await StudentProfile.updateOne(
      { user: user._id },
      {
        $setOnInsert: {
          user: user._id,
          tariff: user.tariff || 'Basic',
          ...(user.age === undefined ? {} : { age: user.age }),
          trainerId,
          trainerName: user.trainerName || '',
          nutrition: user.nutrition || {},
        },
      },
      { upsert: true, runValidators: true },
    );
    created += result.upsertedCount;
  }

  console.log(`Student profile migration complete: ${created} created, ${legacyStudents.length - created} already present.`);
}

migrateStudentProfiles()
  .catch((error) => {
    console.error('Student profile migration failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  });
