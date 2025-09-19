const express = require('express');
const { body, validationResult } = require('express-validator');
const { getAdminFirestore } = require('../config/firebase');
const { authenticateToken, requireTeacher, requireStudent } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/courses
// @desc    Get all courses (with optional filtering)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { category, level, search, limit = 20, offset = 0 } = req.query;
    
    let query = db.collection('courses').where('isPublished', '==', true);
    
    if (category) {
      query = query.where('category', '==', category);
    }
    
    if (level) {
      query = query.where('level', '==', level);
    }

    const snapshot = await query
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .get();

    const courses = [];
    snapshot.forEach(doc => {
      const courseData = doc.data();
      courses.push({
        id: doc.id,
        ...courseData,
        // Calculate average rating
        averageRating: courseData.ratings?.length > 0 
          ? courseData.ratings.reduce((sum, rating) => sum + rating.rating, 0) / courseData.ratings.length
          : 0,
        // Count enrolled students
        enrolledCount: courseData.enrolledStudents?.length || 0
      });
    });

    // Apply search filter if provided
    let filteredCourses = courses;
    if (search) {
      const searchTerm = search.toLowerCase();
      filteredCourses = courses.filter(course => 
        course.title.toLowerCase().includes(searchTerm) ||
        course.description.toLowerCase().includes(searchTerm) ||
        course.tags.some(tag => tag.toLowerCase().includes(searchTerm))
      );
    }

    res.json({
      success: true,
      courses: filteredCourses,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: filteredCourses.length
      }
    });
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch courses',
      error: error.message
    });
  }
});

// @route   GET /api/courses/:id
// @desc    Get single course by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const db = getAdminFirestore();
    const courseDoc = await db.collection('courses').doc(req.params.id).get();

    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();
    
    // Get course lessons
    const lessonsSnapshot = await db
      .collection('lessons')
      .where('courseId', '==', req.params.id)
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
      course: {
        id: courseDoc.id,
        ...courseData,
        lessons,
        averageRating: courseData.ratings?.length > 0 
          ? courseData.ratings.reduce((sum, rating) => sum + rating.rating, 0) / courseData.ratings.length
          : 0,
        enrolledCount: courseData.enrolledStudents?.length || 0
      }
    });
  } catch (error) {
    console.error('Get course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course',
      error: error.message
    });
  }
});

// @route   POST /api/courses
// @desc    Create a new course
// @access  Private (Teacher/Admin)
router.post('/', authenticateToken, requireTeacher, [
  body('title').trim().isLength({ min: 1, max: 200 }),
  body('description').trim().isLength({ min: 10, max: 2000 }),
  body('category').isIn(['programming', 'design', 'business', 'marketing', 'data-science', 'other']),
  body('level').isIn(['beginner', 'intermediate', 'advanced']),
  body('tags').isArray().isLength({ min: 1, max: 10 }),
  body('price').isNumeric().isFloat({ min: 0 }),
  body('duration').isNumeric().isInt({ min: 1 })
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
    const courseData = {
      ...req.body,
      instructorId: req.user.uid,
      instructorName: `${req.user.name || 'Unknown'}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      isPublished: false,
      enrolledStudents: [],
      ratings: [],
      totalLessons: 0,
      totalDuration: 0
    };

    const courseRef = await db.collection('courses').add(courseData);

    res.status(201).json({
      success: true,
      message: 'Course created successfully',
      course: {
        id: courseRef.id,
        ...courseData
      }
    });
  } catch (error) {
    console.error('Create course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create course',
      error: error.message
    });
  }
});

// @route   PUT /api/courses/:id
// @desc    Update a course
// @access  Private (Teacher/Admin)
router.put('/:id', authenticateToken, requireTeacher, [
  body('title').optional().trim().isLength({ min: 1, max: 200 }),
  body('description').optional().trim().isLength({ min: 10, max: 2000 }),
  body('category').optional().isIn(['programming', 'design', 'business', 'marketing', 'data-science', 'other']),
  body('level').optional().isIn(['beginner', 'intermediate', 'advanced']),
  body('tags').optional().isArray().isLength({ min: 1, max: 10 }),
  body('price').optional().isNumeric().isFloat({ min: 0 }),
  body('duration').optional().isNumeric().isInt({ min: 1 })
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
    const courseDoc = await db.collection('courses').doc(req.params.id).get();

    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();

    // Check if user is the instructor or admin
    if (courseData.instructorId !== req.user.uid && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this course'
      });
    }

    const updateData = {
      ...req.body,
      updatedAt: new Date()
    };

    await db.collection('courses').doc(req.params.id).update(updateData);

    res.json({
      success: true,
      message: 'Course updated successfully'
    });
  } catch (error) {
    console.error('Update course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update course',
      error: error.message
    });
  }
});

// @route   POST /api/courses/:id/enroll
// @desc    Enroll in a course
// @access  Private (Student)
router.post('/:id/enroll', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const courseId = req.params.id;

    // Check if course exists
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();

    // Check if already enrolled
    if (courseData.enrolledStudents?.includes(req.user.uid)) {
      return res.status(400).json({
        success: false,
        message: 'Already enrolled in this course'
      });
    }

    // Add student to course
    await db.collection('courses').doc(courseId).update({
      enrolledStudents: [...(courseData.enrolledStudents || []), req.user.uid]
    });

    // Add course to student's enrolled courses
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    const userData = userDoc.data();
    
    await db.collection('users').doc(req.user.uid).update({
      enrolledCourses: [...(userData.enrolledCourses || []), courseId],
      'stats.coursesEnrolled': (userData.stats?.coursesEnrolled || 0) + 1
    });

    res.json({
      success: true,
      message: 'Successfully enrolled in course'
    });
  } catch (error) {
    console.error('Enroll course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to enroll in course',
      error: error.message
    });
  }
});

// @route   POST /api/courses/:id/rate
// @desc    Rate a course
// @access  Private (Student)
router.post('/:id/rate', authenticateToken, requireStudent, [
  body('rating').isInt({ min: 1, max: 5 }),
  body('review').optional().trim().isLength({ max: 1000 })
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
    const courseId = req.params.id;
    const { rating, review } = req.body;

    // Check if user is enrolled
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();
    if (!courseData.enrolledStudents?.includes(req.user.uid)) {
      return res.status(403).json({
        success: false,
        message: 'Must be enrolled to rate this course'
      });
    }

    // Update course rating
    const existingRatings = courseData.ratings || [];
    const userRatingIndex = existingRatings.findIndex(r => r.userId === req.user.uid);
    
    const newRating = {
      userId: req.user.uid,
      rating,
      review: review || '',
      createdAt: new Date()
    };

    if (userRatingIndex >= 0) {
      existingRatings[userRatingIndex] = newRating;
    } else {
      existingRatings.push(newRating);
    }

    await db.collection('courses').doc(courseId).update({
      ratings: existingRatings
    });

    res.json({
      success: true,
      message: 'Rating submitted successfully'
    });
  } catch (error) {
    console.error('Rate course error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit rating',
      error: error.message
    });
  }
});

module.exports = router;
