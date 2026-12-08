const path = require('node:path');
const mongoose = require('mongoose');
const News = require('../models/News');
const { uploadNewsImage } = require('../utils/newsImages');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

async function migrateNewsImages() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');

  await mongoose.connect(process.env.MONGO_URI);
  try {
    const newsItems = await News.find({ imageUrl: /^data:image\// }).select('_id imageUrl');
    for (const newsItem of newsItems) {
      newsItem.imageUrl = await uploadNewsImage(newsItem.imageUrl, { maxBytes: 12 * 1024 * 1024 });
      await newsItem.save();
      console.log(`Migrated news image for ${newsItem._id}`);
    }
    console.log(`Migrated ${newsItems.length} news image(s)`);
  } finally {
    await mongoose.disconnect();
  }
}

migrateNewsImages().catch((error) => {
  const cause = error.cause;
  console.error('News image migration failed', {
    code: error.code || 'MIGRATION_FAILED',
    name: error.name,
    causeName: cause && cause.name,
    causeCode: cause && cause.code,
  });
  process.exitCode = 1;
});
