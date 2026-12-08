const express = require("express");
const Progress = require("../models/Progress");
const Course = require("../models/Course");
const Lesson = require("../models/Lesson");
const User = require("../models/User");
const StudentProfile = require("../models/StudentProfile");
const { authMiddleware, requireRoles } = require("../middleware/authMiddleware");
const { requireStudentAccess } = require("../middleware/studentAccess");

const router = express.Router();
router.use(authMiddleware);

router.get('/:courseId', requireRoles('student'), async (req, res) => {
  try {
    let progress = await Progress.findOne({
      userId: req.user.id,
      courseId: req.params.courseId
    }).populate('completedLessons', 'title order');

    // Якщо прогресу немає - створити
    if (!progress) {
      progress = new Progress({
        userId: req.user.id,
        courseId: req.params.courseId
      });
      await progress.save();
    }

    res.json({ success: true, data: progress });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні прогресу', error: error.message });
  }
});

// Відмітити урок як завершений
router.post('/:courseId/complete', requireRoles('student'), async (req, res) => {
  try {
    const { lessonId } = req.body;

    // Перевірка чи існує урок
    const [lesson, course] = await Promise.all([
      Lesson.findById(lessonId),
      Course.findById(req.params.courseId),
    ]);
    if (!lesson) {
      return res.status(404).json({ success: false, message: 'Урок не знайдено' });
    }
    if (!course || lesson.courseId.toString() !== course._id.toString() || !course.isPublished) {
      return res.status(403).json({ success: false, message: 'Немає доступу до цього уроку' });
    }

    // Знайти або створити прогрес
    let progress = await Progress.findOne({
      userId: req.user.id,
      courseId: req.params.courseId
    });

    if (!progress) {
      progress = new Progress({
        userId: req.user.id,
        courseId: req.params.courseId
      });
    }

    // Додати урок до завершених (якщо ще не додано)
    if (!progress.completedLessons.includes(lessonId)) {
      progress.completedLessons.push(lessonId);
    }

    progress.lastAccessedLesson = lessonId;

    // Порахувати прогрес
    const totalLessons = await Lesson.countDocuments({ courseId: req.params.courseId });
    progress.progress = totalLessons > 0 ? Math.round((progress.completedLessons.length / totalLessons) * 100) : 0;

    // Якщо всі уроки завершені - встановити completedAt
    if (progress.progress === 100 && !progress.completedAt) {
      progress.completedAt = new Date();
    }

    await progress.save();

    res.json({ success: true, data: progress });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при оновленні прогресу', error: error.message });
  }
});

router.get('/admin/students', requireRoles('admin', 'trainer'), async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === 'trainer') filter.trainerId = req.user.id;
    const profiles = await StudentProfile.find(filter)
      .populate('user', 'username email role createdAt')
      .sort({ createdAt: -1 });
    const students = profiles.filter((profile) => profile.user && ['student', 'user'].includes(profile.user.role));

    res.json({ success: true, data: students });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні студентів', error: error.message });
  }
});

router.get('/admin/student/:userId', requireRoles('admin', 'trainer'), async (req, res) => {
  try {
    const accessible = await requireStudentAccess(req, res, req.params.userId);
    if (!accessible) return;
    const student = await User.findById(req.params.userId).select('-password');

    if (!student) {
      return res.status(404).json({ success: false, message: 'Студента не знайдено' });
    }
    const profile = await StudentProfile.findOne({ user: student._id }).populate('trainerId', 'username');

    const progresses = await Progress.find({ userId: req.params.userId })
      .populate('courseId', 'title imageUrl category')
      .populate('completedLessons', 'title')
      .sort({ updatedAt: -1 });

    // Додати інформацію про кількість уроків в кожному курсі
    const progressesWithDetails = await Promise.all(
      progresses.map(async (progress) => {
        const totalLessons = await Lesson.countDocuments({ courseId: progress.courseId._id });
        return {
          ...progress.toObject(),
          totalLessons,
          completedCount: progress.completedLessons.length
        };
      })
    );

    res.json({
      success: true,
      data: {
        student: { ...student.toObject(), profile },
        courses: progressesWithDetails
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Помилка при отриманні прогресу студента', error: error.message });
  }
});

module.exports = router;
