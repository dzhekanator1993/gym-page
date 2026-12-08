const assert = require('node:assert/strict');
const { test } = require('node:test');
const { deleteNewsImage, uploadNewsImage } = require('../utils/newsImages');

test('news images accept existing HTTPS URLs without contacting Blob storage', async () => {
  const url = 'https://images.example.com/gym-event.webp';
  assert.equal(await uploadNewsImage(url), url);
  await deleteNewsImage(url);
});

test('news image uploads reject unsupported formats and oversized data before storage', async () => {
  await assert.rejects(
    uploadNewsImage('data:image/svg+xml;base64,PHN2Zz4='),
    (error) => error.statusCode === 400 && error.code === 'INVALID_IMAGE',
  );

  const oversizedData = `data:image/webp;base64,${'A'.repeat(4_194_308)}`;
  await assert.rejects(
    uploadNewsImage(oversizedData),
    (error) => error.statusCode === 413 && error.code === 'IMAGE_TOO_LARGE',
  );
});
