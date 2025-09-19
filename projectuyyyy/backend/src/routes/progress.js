const express = require('express');
const { getAdminFirestore } = require('../config/firebase');
const { authenticateToken, requireStudent } = require('../middleware/auth');
const router = express.Router();

// @route   GET /api/progress/overview
// @desc    Get user progress overview
// @access  Private (Student)
router.get('/overview', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const userId = req.user.uid;

    // Get user data
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userData = userDoc.data();

    // Get enrolled courses
    const enrolledCourses = userData.enrolledCourses || [];
    const coursesData = [];

    for (const courseId of enrolledCourses) {
      const courseDoc = await db.collection('courses').doc(courseId).get();
      if (courseDoc.exists) {
        coursesData.push({
          id: courseId,
          ...courseDoc.data()
        });
      }
    }

    // Get course progress for each enrolled course
    const progressData = [];
    for (const courseId of enrolledCourses) {
      const progressSnapshot = await db
        .collection('courseProgress')
        .where('userId', '==', userId)
        .where('courseId', '==', courseId)
        .limit(1)
        .get();

      if (!progressSnapshot.empty) {
        const progress = progressSnapshot.docs[0].data();
        const course = coursesData.find(c => c.id === courseId);
        
        progressData.push({
          courseId,
          courseTitle: course?.title || 'Unknown Course',
          progressPercentage: progress.progressPercentage || 0,
          completedLessons: progress.completedLessons?.length || 0,
          totalLessons: course?.totalLessons || 0,
          lastAccessed: progress.lastAccessed
        });
      }
    }

    // Get recent quiz attempts
    const recentAttemptsSnapshot = await db
      .collection('quizAttempts')
      .where('userId', '==', userId)
      .orderBy('completedAt', 'desc')
      .limit(10)
      .get();

    const recentAttempts = [];
    recentAttemptsSnapshot.forEach(doc => {
      recentAttempts.push({
        id: doc.id,
        ...doc.data()
      });
    });

    // Get study streak
    const streak = userData.stats?.streak || 0;

    res.json({
      success: true,
      overview: {
        user: {
          firstName: userData.firstName,
          lastName: userData.lastName,
          email: userData.email,
          role: userData.role
        },
        stats: userData.stats || {},
        enrolledCourses: coursesData.length,
        courseProgress: progressData,
        recentAttempts,
        streak
      }
    });
  } catch (error) {
    console.error('Get progress overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch progress overview',
      error: error.message
    });
  }
});

// @route   GET /api/progress/course/:courseId
// @desc    Get detailed progress for a specific course
// @access  Private (Student)
router.get('/course/:courseId', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { courseId } = req.params;
    const userId = req.user.uid;

    // Verify user is enrolled in the course
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();
    
    if (!userData.enrolledCourses?.includes(courseId)) {
      return res.status(403).json({
        success: false,
        message: 'Not enrolled in this course'
      });
    }

    // Get course data
    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    const courseData = courseDoc.data();

    // Get course progress
    const progressSnapshot = await db
      .collection('courseProgress')
      .where('userId', '==', userId)
      .where('courseId', '==', courseId)
      .limit(1)
      .get();

    let progressData = null;
    if (!progressSnapshot.empty) {
      progressData = progressSnapshot.docs[0].data();
    }

    // Get all lessons for the course
    const lessonsSnapshot = await db
      .collection('lessons')
      .where('courseId', '==', courseId)
      .orderBy('order', 'asc')
      .get();

    const lessons = [];
    lessonsSnapshot.forEach(doc => {
      const lessonData = doc.data();
      const isCompleted = progressData?.completedLessons?.includes(doc.id) || false;
      
      lessons.push({
        id: doc.id,
        ...lessonData,
        isCompleted
      });
    });

    // Get quiz attempts for this course
    const quizAttemptsSnapshot = await db
      .collection('quizAttempts')
      .where('userId', '==', userId)
      .where('courseId', '==', courseId)
      .orderBy('completedAt', 'desc')
      .get();

    const quizAttempts = [];
    quizAttemptsSnapshot.forEach(doc => {
      quizAttempts.push({
        id: doc.id,
        ...doc.data()
      });
    });

    // Calculate overall progress
    const completedLessons = progressData?.completedLessons?.length || 0;
    const totalLessons = lessons.length;
    const progressPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    res.json({
      success: true,
      course: {
        id: courseId,
        title: courseData.title,
        description: courseData.description,
        instructorName: courseData.instructorName,
        totalLessons,
        totalDuration: courseData.totalDuration
      },
      progress: {
        progressPercentage,
        completedLessons,
        totalLessons,
        lastAccessed: progressData?.lastAccessed || null,
        startedAt: progressData?.createdAt || null
      },
      lessons,
      quizAttempts
    });
  } catch (error) {
    console.error('Get course progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch course progress',
      error: error.message
    });
  }
});

// @route   GET /api/progress/analytics
// @desc    Get learning analytics for the user
// @access  Private (Student)
router.get('/analytics', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const userId = req.user.uid;

    // Get user stats
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();

    // Get all quiz attempts
    const quizAttemptsSnapshot = await db
      .collection('quizAttempts')
      .where('userId', '==', userId)
      .orderBy('completedAt', 'desc')
      .get();

    const quizAttempts = [];
    quizAttemptsSnapshot.forEach(doc => {
      quizAttempts.push(doc.data());
    });

    // Calculate analytics
    const totalQuizzes = quizAttempts.length;
    const passedQuizzes = quizAttempts.filter(attempt => attempt.passed).length;
    const averageScore = totalQuizzes > 0 
      ? Math.round(quizAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / totalQuizzes)
      : 0;

    // Get study time by day (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentAttempts = quizAttempts.filter(attempt => 
      new Date(attempt.completedAt) >= thirtyDaysAgo
    );

    // Group by date
    const studyTimeByDay = {};
    recentAttempts.forEach(attempt => {
      const date = new Date(attempt.completedAt).toISOString().split('T')[0];
      if (!studyTimeByDay[date]) {
        studyTimeByDay[date] = 0;
      }
      studyTimeByDay[date] += attempt.timeSpent || 0;
    });

    // Get course completion rates
    const enrolledCourses = userData.enrolledCourses || [];
    const courseCompletionRates = [];

    for (const courseId of enrolledCourses) {
      const courseDoc = await db.collection('courses').doc(courseId).get();
      if (courseDoc.exists) {
        const courseData = courseDoc.data();
        const progressSnapshot = await db
          .collection('courseProgress')
          .where('userId', '==', userId)
          .where('courseId', '==', courseId)
          .limit(1)
          .get();

        let completionRate = 0;
        if (!progressSnapshot.empty) {
          const progress = progressSnapshot.docs[0].data();
          completionRate = progress.progressPercentage || 0;
        }

        courseCompletionRates.push({
          courseId,
          courseTitle: courseData.title,
          completionRate
        });
      }
    }

    res.json({
      success: true,
      analytics: {
        overview: {
          totalStudyTime: userData.stats?.totalStudyTime || 0,
          coursesEnrolled: enrolledCourses.length,
          lessonsCompleted: userData.stats?.lessonsCompleted || 0,
          quizzesTaken: userData.stats?.quizzesTaken || 0,
          currentStreak: userData.stats?.streak || 0
        },
        quizPerformance: {
          totalQuizzes,
          passedQuizzes,
          passRate: totalQuizzes > 0 ? Math.round((passedQuizzes / totalQuizzes) * 100) : 0,
          averageScore
        },
        studyTimeByDay,
        courseCompletionRates
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
      error: error.message
    });
  }
});

module.exports = router;
