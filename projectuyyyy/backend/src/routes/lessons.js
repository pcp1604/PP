const express = require('express');
const { body, validationResult } = require('express-validator');
const { getAdminFirestore } = require('../config/firebase');
const { authenticateToken, requireTeacher, requireStudent } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/lessons/course/:courseId
// @desc    Get all lessons for a course
// @access  Public
router.get('/course/:courseId', async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { courseId } = req.params;

    const lessonsSnapshot = await db
      .collection('lessons')
      .where('courseId', '==', courseId)
      .orderBy('order', 'asc')
      .get();

    const lessons = [];
    lessonsSnapshot.forEach(doc => {
      lessons.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      lessons
    });
  } catch (error) {
    console.error('Get lessons error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lessons',
      error: error.message
    });
  }
});

// @route   GET /api/lessons/:id
// @desc    Get single lesson by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const db = getAdminFirestore();
    const lessonDoc = await db.collection('lessons').doc(req.params.id).get();

    if (!lessonDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const lessonData = lessonDoc.data();

    // Get lesson content
    const contentSnapshot = await db
      .collection('lessonContent')
      .where('lessonId', '==', req.params.id)
      .orderBy('order', 'asc')
      .get();

    const content = [];
    contentSnapshot.forEach(doc => {
      content.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      lesson: {
        id: lessonDoc.id,
        ...lessonData,
        content
      }
    });
  } catch (error) {
    console.error('Get lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch lesson',
      error: error.message
    });
  }
});

// @route   POST /api/lessons
// @desc    Create a new lesson
// @access  Private (Teacher/Admin)
router.post('/', authenticateToken, requireTeacher, [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('description').trim().isLength({ min: 10, max: 1000 }),
  body('courseId').isLength({ min: 1 }),
  body('order').isInt({ min: 1 }),
  body('duration').isInt({ min: 1 }),
  body('type').isIn(['video', 'text', 'interactive', 'quiz'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const db = getAdminFirestore();
    const { courseId } = req.body;

    // Verify course exists and user is instructor
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();
    if (courseData.instructorId !== req.user.uid && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add lessons to this course'
      });
    }

    const lessonData = {
      ...req.body,
      instructorId: req.user.uid,
      createdAt: new Date(),
      updatedAt: new Date(),
      isPublished: false,
      completedBy: []
    };

    const lessonRef = await db.collection('lessons').add(lessonData);

    // Update course total lessons count
    await db.collection('courses').doc(courseId).update({
      totalLessons: (courseData.totalLessons || 0) + 1,
      totalDuration: (courseData.totalDuration || 0) + lessonData.duration
    });

    res.status(201).json({
      success: true,
      message: 'Lesson created successfully',
      lesson: {
        id: lessonRef.id,
        ...lessonData
      }
    });
  } catch (error) {
    console.error('Create lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create lesson',
      error: error.message
    });
  }
});

// @route   PUT /api/lessons/:id
// @desc    Update a lesson
// @access  Private (Teacher/Admin)
router.put('/:id', authenticateToken, requireTeacher, [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().trim().isLength({ min: 10, max: 1000 }),
  body('order').optional().isInt({ min: 1 }),
  body('duration').optional().isInt({ min: 1 }),
  body('type').optional().isIn(['video', 'text', 'interactive', 'quiz'])
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const db = getAdminFirestore();
    const lessonDoc = await db.collection('lessons').doc(req.params.id).get();

    if (!lessonDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const lessonData = lessonDoc.data();

    // Check if user is the instructor or admin
    if (lessonData.instructorId !== req.user.uid && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this lesson'
      });
    }

    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    await db.collection('lessons').doc(req.params.id).update(updateData);

    res.json({
      success: true,
      message: 'Lesson updated successfully'
    });
  } catch (error) {
    console.error('Update lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update lesson',
      error: error.message
    });
  }
});

// @route   POST /api/lessons/:id/complete
// @desc    Mark lesson as completed
// @access  Private (Student)
router.post('/:id/complete', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const lessonId = req.params.id;

    // Check if lesson exists
    const lessonDoc = await db.collection('lessons').doc(lessonId).get();
    if (!lessonDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Lesson not found'
      });
    }

    const lessonData = lessonDoc.data();

    // Check if already completed
    if (lessonData.completedBy?.includes(req.user.uid)) {
      return res.status(400).json({
        success: false,
        message: 'Lesson already completed'
      });
    }

    // Mark lesson as completed
    await db.collection('lessons').doc(lessonId).update({
      completedBy: [...(lessonData.completedBy || []), req.user.uid]
    });

    // Update user progress
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    const userData = userDoc.data();
    
    await db.collection('users').doc(req.user.uid).update({
      'stats.lessonsCompleted': (userData.stats?.lessonsCompleted || 0) + 1,
      'stats.totalStudyTime': (userData.stats?.totalStudyTime || 0) + lessonData.duration
    });

    // Update course progress
    const courseDoc = await db.collection('courses').doc(lessonData.courseId).get();
    const courseData = courseDoc.data();
    
    if (courseData.enrolledStudents?.includes(req.user.uid)) {
      // Update user's course progress
      const progressDoc = await db.collection('courseProgress')
        .where('userId', '==', req.user.uid)
        .where('courseId', '==', lessonData.courseId)
        .limit(1)
        .get();

      if (progressDoc.empty) {
        // Create new progress record
        await db.collection('courseProgress').add({
          userId: req.user.uid,
          courseId: lessonData.courseId,
          completedLessons: [lessonId],
          progressPercentage: 0,
          lastAccessed: new Date(),
          createdAt: new Date()
        });
      } else {
        // Update existing progress
        const progressData = progressDoc.docs[0].data();
        const completedLessons = [...(progressData.completedLessons || []), lessonId];
        const totalLessons = courseData.totalLessons || 1;
        const progressPercentage = Math.round((completedLessons.length / totalLessons) * 100);

        await db.collection('courseProgress').doc(progressDoc.docs[0].id).update({
          completedLessons,
          progressPercentage,
          lastAccessed: new Date()
        });
      }
    }

    res.json({
      success: true,
      message: 'Lesson marked as completed'
    });
  } catch (error) {
    console.error('Complete lesson error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark lesson as completed',
      error: error.message
    });
  }
});

module.exports = router;
