const express = require("express");
const News = require("../models/News");
const { authMiddleware, optionalAuth, adminOnly } = require("../middleware/authMiddleware");
const { deleteNewsImage, uploadNewsImage } = require("../utils/newsImages");

const router = express.Router();

function readPublishedAt(body) {
  if (!Object.prototype.hasOwnProperty.call(body, 'publishedAt')) {
    return { provided: false, value: undefined, valid: true };
  }
  if (body.publishedAt === null || body.publishedAt === '') {
    return { provided: true, value: undefined, valid: true };
  }
  const value = new Date(body.publishedAt);
  return { provided: true, value, valid: !Number.isNaN(value.getTime()) };
}

async function removeNewsImage(imageUrl) {
  try {
    await deleteNewsImage(imageUrl);
  } catch (error) {
    console.error('Failed to clean up news image', {
      code: error.code || 'BLOB_DELETE_FAILED',
      causeCode: error.cause && error.cause.code,
      causeName: error.cause && error.cause.name,
    });
  }
}

// Отримати всі опубліковані новини (публічний доступ)
router.get('/', async (req, res) => {
  try {
    const { category, limit = 10, page = 1 } = req.query;

    const filter = { isPublished: true };
    if (category) filter.category = category;

    const newsList = await News.find(filter)
      .populate('author', 'username')
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await News.countDocuments(filter);

    res.json({
      success: true,
      data: newsList,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні новин', error: error.message });
  }
});

// Отримати одну новину за ID (публічний доступ)
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const news = await News.findById(req.params.id)
      .populate('author', 'username');

    if (!news) {
      return res.status(404).json({ success: false, message: 'Новина не знайдена' });
    }

    // Показувати неопубліковані новини тільки адмінам
    if (!news.isPublished && (!req.user || req.user.role !== 'admin')) {
      return res.status(404).json({ success: false, message: 'Новина не знайдена' });
    }

    res.json({ success: true, data: news });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні новини', error: error.message });
  }
});

// Додавання новини (тільки адміністратори)
router.post('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { title, content, imageUrl, category, tags, isPublished } = req.body;
    const publication = readPublishedAt(req.body);
    if (!publication.valid) {
      return res.status(400).json({ success: false, message: 'Некоректна дата публікації' });
    }
    const storedImageUrl = await uploadNewsImage(imageUrl);

    const newsData = {
      title,
      content,
      author: req.user.id,
      imageUrl: storedImageUrl,
      category,
      tags,
      isPublished
    };

    if (isPublished) {
      newsData.publishedAt = publication.value || new Date();
    } else if (publication.provided) {
      newsData.publishedAt = publication.value;
    }

    const newNews = new News(newsData);
    try {
      await newNews.save();
    } catch (error) {
      if (storedImageUrl !== imageUrl) await removeNewsImage(storedImageUrl);
      throw error;
    }

    res.status(201).json({ success: true, data: newNews });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
      console.error('Failed to create news', {
        code: error.code || 'NEWS_CREATE_FAILED',
        causeCode: error.cause && error.cause.code,
        causeName: error.cause && error.cause.name,
        name: error.name,
      });
    }
    res.status(statusCode).json({
      success: false,
      message: error.statusCode ? error.message : 'Помилка при додаванні новини',
    });
  }
});

// Оновлення новини (тільки адміністратори)
router.put('/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const news = await News.findById(req.params.id);

    if (!news) {
      return res.status(404).json({ success: false, message: 'Новина не знайдена' });
    }

    const { title, content, imageUrl, category, tags, isPublished } = req.body;
    const publication = readPublishedAt(req.body);
    if (!publication.valid) {
      return res.status(400).json({ success: false, message: 'Некоректна дата публікації' });
    }
    const previousImageUrl = news.imageUrl;
    let storedImageUrl;

    // Оновити поля
    if (title !== undefined) news.title = title;
    if (content !== undefined) news.content = content;
    if (imageUrl !== undefined) {
      storedImageUrl = await uploadNewsImage(imageUrl);
      news.imageUrl = storedImageUrl;
    }
    if (category !== undefined) news.category = category;
    if (tags !== undefined) news.tags = tags;
    if (publication.provided) news.publishedAt = publication.value;

    if (isPublished !== undefined) {
      if (isPublished && !news.isPublished && !publication.value) {
        news.publishedAt = new Date();
      }
      news.isPublished = isPublished;
    }

    try {
      await news.save();
    } catch (error) {
      if (storedImageUrl && storedImageUrl !== previousImageUrl) await removeNewsImage(storedImageUrl);
      throw error;
    }
    if (previousImageUrl !== news.imageUrl) await removeNewsImage(previousImageUrl);

    res.json({ success: true, data: news });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    if (statusCode >= 500) {
      console.error('Failed to update news', {
        code: error.code || 'NEWS_UPDATE_FAILED',
        causeCode: error.cause && error.cause.code,
        causeName: error.cause && error.cause.name,
        name: error.name,
      });
    }
    res.status(statusCode).json({
      success: false,
      message: error.statusCode ? error.message : 'Помилка при оновленні новини',
    });
  }
});

// Видалення новини (тільки адміністратори)
router.delete("/:id", authMiddleware, adminOnly, async (req, res) => {
  try {
    const newsItem = await News.findByIdAndDelete(req.params.id);

    if (!newsItem) {
      return res.status(404).json({ success: false, message: "Новина не знайдена" });
    }

    await removeNewsImage(newsItem.imageUrl);
    res.json({ success: true, message: "Новина успішно видалена" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Помилка видалення новини", error: error.message });
  }
});

module.exports = router;
