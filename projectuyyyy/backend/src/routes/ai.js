const express = require('express');
const { body, validationResult } = require('express-validator');
const { getAdminFirestore } = require('../config/firebase');
const { authenticateToken, requireStudent } = require('../middleware/auth');
const axios = require('axios');
const router = express.Router();

// @route   POST /api/ai/recommendations
// @desc    Get personalized learning recommendations
// @access  Private (Student)
router.post('/recommendations', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const userId = req.user.uid;

    // Get user progress and preferences
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data();

    // Get user's course progress
    const progressSnapshot = await db
      .collection('courseProgress')
      .where('userId', '==', userId)
      .get();

    const courseProgress = [];
    progressSnapshot.forEach(doc => {
      courseProgress.push(doc.data());
    });

    // Get user's quiz performance
    const quizAttemptsSnapshot = await db
      .collection('quizAttempts')
      .where('userId', '==', userId)
      .orderBy('completedAt', 'desc')
      .limit(20)
      .get();

    const recentQuizAttempts = [];
    quizAttemptsSnapshot.forEach(doc => {
      recentQuizAttempts.push(doc.data());
    });

    // Call AI service for recommendations
    try {
      const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/api/recommendations`, {
        userProfile: {
          userId,
          preferences: userData.profile?.preferences || {},
          stats: userData.stats || {}
        },
        courseProgress,
        recentQuizAttempts
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.AI_SERVICE_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      res.json({
        success: true,
        recommendations: aiResponse.data.recommendations
      });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      res.status(500).json({
        success: false,
        message: 'Failed to get AI recommendations',
        error: aiError.message
      });
    }
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch recommendations',
      error: error.message
    });
  }
});

// @route   POST /api/ai/chat
// @desc    Chat with AI tutor
// @access  Private (Student)
router.post('/chat', authenticateToken, requireStudent, [
  body('message').trim().isLength({ min: 1, max: 1000 }),
  body('context').optional().isObject()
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

    const { message, context } = req.body;
    const userId = req.user.uid;

    // Get user's current course context if available
    const db = getAdminFirestore();
    let courseContext = null;
    
    if (context?.courseId) {
      const courseDoc = await db.collection('courses').doc(context.courseId).get();
      if (courseDoc.exists) {
        courseContext = courseDoc.data();
      }
    }

    // Call AI service for chat response
    try {
      const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/api/chat`, {
        message,
        userId,
        context: {
          course: courseContext,
          lesson: context?.lessonId ? await getLessonContext(context.lessonId, db) : null
        }
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.AI_SERVICE_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      // Save chat history
      await db.collection('chatHistory').add({
        userId,
        message,
        response: aiResponse.data.response,
        context,
        timestamp: new Date()
      });

      res.json({
        success: true,
        response: aiResponse.data.response
      });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      res.status(500).json({
        success: false,
        message: 'Failed to get AI response',
        error: aiError.message
      });
    }
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process chat message',
      error: error.message
    });
  }
});

// @route   POST /api/ai/attention-tracking
// @desc    Process attention tracking data
// @access  Private (Student)
router.post('/attention-tracking', authenticateToken, requireStudent, [
  body('sessionId').isLength({ min: 1 }),
  body('attentionData').isArray(),
  body('lessonId').optional().isLength({ min: 1 })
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

    const { sessionId, attentionData, lessonId } = req.body;
    const userId = req.user.uid;

    // Call AI service to analyze attention data
    try {
      const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/api/attention-tracking`, {
        sessionId,
        userId,
        attentionData,
        lessonId
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.AI_SERVICE_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      // Save attention tracking session
      const db = getAdminFirestore();
      await db.collection('attentionSessions').add({
        sessionId,
        userId,
        lessonId,
        attentionData,
        analysis: aiResponse.data.analysis,
        timestamp: new Date()
      });

      res.json({
        success: true,
        analysis: aiResponse.data.analysis
      });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      res.status(500).json({
        success: false,
        message: 'Failed to analyze attention data',
        error: aiError.message
      });
    }
  } catch (error) {
    console.error('Attention tracking error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process attention data',
      error: error.message
    });
  }
});

// @route   GET /api/ai/chat/history
// @desc    Get chat history with AI tutor
// @access  Private (Student)
router.get('/chat/history', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { limit = 50, offset = 0 } = req.query;
    const userId = req.user.uid;

    const chatHistorySnapshot = await db
      .collection('chatHistory')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(parseInt(limit))
      .offset(parseInt(offset))
      .get();

    const chatHistory = [];
    chatHistorySnapshot.forEach(doc => {
      chatHistory.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      chatHistory
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch chat history',
      error: error.message
    });
  }
});

// Helper function to get lesson context
async function getLessonContext(lessonId, db) {
  try {
    const lessonDoc = await db.collection('lessons').doc(lessonId).get();
    if (lessonDoc.exists) {
      return lessonDoc.data();
    }
    return null;
  } catch (error) {
    console.error('Error getting lesson context:', error);
    return null;
  }
}

module.exports = router;
