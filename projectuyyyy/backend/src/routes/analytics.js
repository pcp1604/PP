const express = require('express');
const { getAdminFirestore } = require('../config/firebase');
const { authenticateToken, requireTeacher } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/analytics/overview
// @desc    Get analytics overview for teachers
// @access  Private (Teacher/Admin)
router.get('/overview', authenticateToken, requireTeacher, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const userId = req.user.uid;

    // Get user's courses
    const coursesSnapshot = await db
      .collection('courses')
      .where('instructorId', '==', userId)
      .get();

    const courses = [];
    coursesSnapshot.forEach(doc => {
      courses.push({
        id: doc.id,
        ...doc.data()
      });
    });

    // Get course analytics
    const courseAnalytics = [];
    for (const course of courses) {
      // Get enrollment count
      const enrolledCount = course.enrolledStudents?.length || 0;

      // Get course progress data
      const progressSnapshot = await db
        .collection('courseProgress')
        .where('courseId', '==', course.id)
        .get();

      const progressData = [];
      progressSnapshot.forEach(doc => {
        progressData.push(doc.data());
      });

      // Calculate average progress
      const averageProgress = progressData.length > 0
        ? Math.round(progressData.reduce((sum, p) => sum + (p.progressPercentage || 0), 0) / progressData.length)
        : 0;

      // Get quiz performance for this course
      const quizAttemptsSnapshot = await db
        .collection('quizAttempts')
        .where('courseId', '==', course.id)
        .get();

      const quizAttempts = [];
      quizAttemptsSnapshot.forEach(doc => {
        quizAttempts.push(doc.data());
      });

      const averageQuizScore = quizAttempts.length > 0
        ? Math.round(quizAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / quizAttempts.length)
        : 0;

      courseAnalytics.push({
        courseId: course.id,
        courseTitle: course.title,
        enrolledCount,
        averageProgress,
        averageQuizScore,
        totalQuizAttempts: quizAttempts.length
      });
    }

    // Get overall statistics
    const totalStudents = await getTotalStudents(db);
    const totalCourses = courses.length;
    const totalLessons = await getTotalLessons(db, userId);

    res.json({
      success: true,
      overview: {
        totalStudents,
        totalCourses,
        totalLessons,
        courseAnalytics
      }
    });
  } catch (error) {
    console.error('Get analytics overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics overview',
      error: error.message
    });
  }
});

// @route   GET /api/analytics/course/:courseId
// @desc    Get detailed analytics for a specific course
// @access  Private (Teacher/Admin)
router.get('/course/:courseId', authenticateToken, requireTeacher, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { courseId } = req.params;
    const userId = req.user.uid;

    // Verify user owns the course
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();
    if (courseData.instructorId !== userId && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this course analytics'
      });
    }

    // Get enrolled students
    const enrolledStudents = courseData.enrolledStudents || [];
    const studentData = [];

    for (const studentId of enrolledStudents) {
      const studentDoc = await db.collection('users').doc(studentId).get();
      if (studentDoc.exists) {
        const student = studentDoc.data();

        // Get student's progress
        const progressSnapshot = await db
          .collection('courseProgress')
          .where('userId', '==', studentId)
          .where('courseId', '==', courseId)
          .limit(1)
          .get();

        let progress = null;
        if (!progressSnapshot.empty) {
          progress = progressSnapshot.docs[0].data();
        }

        // Get student's quiz attempts
        const quizAttemptsSnapshot = await db
          .collection('quizAttempts')
          .where('userId', '==', studentId)
          .where('courseId', '==', courseId)
          .orderBy('completedAt', 'desc')
          .get();

        const quizAttempts = [];
        quizAttemptsSnapshot.forEach(doc => {
          quizAttempts.push(doc.data());
        });

        const averageQuizScore = quizAttempts.length > 0
          ? Math.round(quizAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / quizAttempts.length)
          : 0;

        studentData.push({
          userId: studentId,
          firstName: student.firstName,
          lastName: student.lastName,
          email: student.email,
          progress: progress?.progressPercentage || 0,
          completedLessons: progress?.completedLessons?.length || 0,
          totalLessons: courseData.totalLessons || 0,
          averageQuizScore,
          totalQuizAttempts: quizAttempts.length,
          lastAccessed: progress?.lastAccessed || null
        });
      }
    }

    // Get lesson completion rates
    const lessonsSnapshot = await db
      .collection('lessons')
      .where('courseId', '==', courseId)
      .orderBy('order', 'asc')
      .get();

    const lessonAnalytics = [];
    lessonsSnapshot.forEach(doc => {
      const lessonData = doc.data();
      const completedBy = lessonData.completedBy || [];
      const completionRate = enrolledStudents.length > 0
        ? Math.round((completedBy.length / enrolledStudents.length) * 100)
        : 0;

      lessonAnalytics.push({
        lessonId: doc.id,
        title: lessonData.title,
        order: lessonData.order,
        completionRate,
        completedBy: completedBy.length,
        totalStudents: enrolledStudents.length
      });
    });

    // Get quiz performance analytics
    const quizSnapshot = await db
      .collection('quizzes')
      .where('courseId', '==', courseId)
      .get();

    const quizAnalytics = [];
    quizSnapshot.forEach(doc => {
      const quizData = doc.data();
      quizAnalytics.push({
        quizId: doc.id,
        title: quizData.title,
        totalAttempts: 0, // Will be calculated from quiz attempts
        averageScore: 0 // Will be calculated from quiz attempts
      });
    });

    // Calculate quiz performance
    for (const quiz of quizAnalytics) {
      const attemptsSnapshot = await db
        .collection('quizAttempts')
        .where('quizId', '==', quiz.quizId)
        .get();

      const attempts = [];
      attemptsSnapshot.forEach(doc => {
        attempts.push(doc.data());
      });

      quiz.totalAttempts = attempts.length;
      quiz.averageScore = attempts.length > 0
        ? Math.round(attempts.reduce((sum, attempt) => sum + attempt.score, 0) / attempts.length)
        : 0;
    }

    res.json({
      success: true,
      course: {
        id: courseId,
        title: courseData.title,
        description: courseData.description,
        totalStudents: enrolledStudents.length,
        totalLessons: courseData.totalLessons || 0
      },
      studentAnalytics: studentData,
      lessonAnalytics,
      quizAnalytics
    });
  } catch (error) {
    console.error('Get course analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course analytics',
      error: error.message
    });
  }
});

// @route   GET /api/analytics/students
// @desc    Get all students analytics
// @access  Private (Teacher/Admin)
router.get('/students', authenticateToken, requireTeacher, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { limit = 50, offset = 0 } = req.query;

    // Get all students
    const studentsSnapshot = await db
      .collection('users')
      .where('role', '==', 'student')
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .get();

    const students = [];
    studentsSnapshot.forEach(doc => {
      students.push({
        id: doc.id,
        ...doc.data()
      });
    });

    // Get detailed analytics for each student
    const studentAnalytics = [];
    for (const student of students) {
      // Get enrolled courses
      const enrolledCourses = student.enrolledCourses || [];
      const courseData = [];

      for (const courseId of enrolledCourses) {
        const courseDoc = await db.collection('courses').doc(courseId).get();
        if (courseDoc.exists) {
          courseData.push({
            courseId,
            title: courseDoc.data().title
          });
        }
      }

      // Get recent activity
      const recentAttemptsSnapshot = await db
        .collection('quizAttempts')
        .where('userId', '==', student.id)
        .orderBy('completedAt', 'desc')
        .limit(5)
        .get();

      const recentActivity = [];
      recentAttemptsSnapshot.forEach(doc => {
        recentActivity.push({
          type: 'quiz',
          ...doc.data()
        });
      });

      studentAnalytics.push({
        ...student,
        enrolledCourses: courseData,
        recentActivity
      });
    }

    res.json({
      success: true,
      students: studentAnalytics,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        total: students.length
      }
    });
  } catch (error) {
    console.error('Get students analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch students analytics',
      error: error.message
    });
  }
});

// Helper functions
async function getTotalStudents(db) {
  const snapshot = await db.collection('users').where('role', '==', 'student').get();
  return snapshot.size;
}

async function getTotalLessons(db, instructorId) {
  const snapshot = await db
    .collection('lessons')
    .where('instructorId', '==', instructorId)
    .get();
  return snapshot.size;
}

module.exports = router;
