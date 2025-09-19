const express = require('express');
const { body, validationResult } = require('express-validator');
const { getAdminFirestore } = require('../config/firebase');
const { authenticateToken, requireTeacher, requireStudent } = require('../middleware/auth');
const axios = require('axios');
const router = express.Router();

// @route   GET /api/quizzes/lesson/:lessonId
// @desc    Get quizzes for a lesson
// @access  Public
router.get('/lesson/:lessonId', async (req, res) => {
  try {
    const db = getAdminFirestore();
    const { lessonId } = req.params;

    const quizzesSnapshot = await db
      .collection('quizzes')
      .where('lessonId', '==', lessonId)
      .orderBy('createdAt', 'desc')
      .get();

    const quizzes = [];
    quizzesSnapshot.forEach(doc => {
      quizzes.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      quizzes
    });
  } catch (error) {
    console.error('Get quizzes error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quizzes',
      error: error.message
    });
  }
});

// @route   GET /api/quizzes/:id
// @desc    Get single quiz by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const db = getAdminFirestore();
    const quizDoc = await db.collection('quizzes').doc(req.params.id).get();

    if (!quizDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    const quizData = quizDoc.data();

    // Get quiz questions
    const questionsSnapshot = await db
      .collection('quizQuestions')
      .where('quizId', '==', req.params.id)
      .orderBy('order', 'asc')
      .get();

    const questions = [];
    questionsSnapshot.forEach(doc => {
      questions.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      quiz: {
        id: quizDoc.id,
        ...quizData,
        questions
      }
    });
  } catch (error) {
    console.error('Get quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz',
      error: error.message
    });
  }
});

// @route   POST /api/quizzes/generate
// @desc    Generate quiz using AI
// @access  Private (Teacher/Admin)
router.post('/generate', authenticateToken, requireTeacher, [
  body('lessonId').isLength({ min: 1 }),
  body('difficulty').isIn(['easy', 'medium', 'hard']),
  body('questionCount').isInt({ min: 1, max: 20 }),
  body('questionTypes').isArray()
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

    const { lessonId, difficulty, questionCount, questionTypes } = req.body;

    // Get lesson content for AI processing
    const db = getAdminFirestore();
    const lessonDoc = await db.collection('lessons').doc(lessonId).get();
    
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
      .where('lessonId', '==', lessonId)
      .orderBy('order', 'asc')
      .get();

    const content = [];
    contentSnapshot.forEach(doc => {
      content.push(doc.data());
    });

    // Call AI service to generate quiz
    try {
      const aiResponse = await axios.post(`${process.env.AI_SERVICE_URL}/api/quiz/generate`, {
        lessonContent: {
          title: lessonData.title,
          description: lessonData.description,
          content: content
        },
        difficulty,
        questionCount,
        questionTypes
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.AI_SERVICE_API_KEY}`,
          'Content-Type': 'application/json'
        }
      });

      const generatedQuiz = aiResponse.data.quiz;

      // Save quiz to database
      const quizData = {
        title: `Quiz: ${lessonData.title}`,
        description: `AI-generated quiz for ${lessonData.title}`,
        lessonId,
        courseId: lessonData.courseId,
        instructorId: req.user.uid,
        difficulty,
        timeLimit: generatedQuiz.timeLimit || 30,
        totalQuestions: generatedQuiz.questions.length,
        isPublished: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const quizRef = await db.collection('quizzes').add(quizData);

      // Save quiz questions
      const questionPromises = generatedQuiz.questions.map((question, index) => {
        return db.collection('quizQuestions').add({
          quizId: quizRef.id,
          question: question.question,
          type: question.type,
          options: question.options || [],
          correctAnswer: question.correctAnswer,
          explanation: question.explanation || '',
          points: question.points || 1,
          order: index + 1,
          createdAt: new Date()
        });
      });

      await Promise.all(questionPromises);

      res.status(201).json({
        success: true,
        message: 'Quiz generated successfully',
        quiz: {
          id: quizRef.id,
          ...quizData
        }
      });
    } catch (aiError) {
      console.error('AI service error:', aiError);
      res.status(500).json({
        success: false,
        message: 'Failed to generate quiz using AI',
        error: aiError.message
      });
    }
  } catch (error) {
    console.error('Generate quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate quiz',
      error: error.message
    });
  }
});

// @route   POST /api/quizzes/:id/submit
// @desc    Submit quiz answers
// @access  Private (Student)
router.post('/:id/submit', authenticateToken, requireStudent, [
  body('answers').isArray().isLength({ min: 1 })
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

    const { answers } = req.body;
    const db = getAdminFirestore();
    const quizId = req.params.id;

    // Get quiz and questions
    const quizDoc = await db.collection('quizzes').doc(quizId).get();
    if (!quizDoc.exists) {
      return res.status(404).json({
        success: false,
        message: 'Quiz not found'
      });
    }

    const quizData = quizDoc.data();
    const questionsSnapshot = await db
      .collection('quizQuestions')
      .where('quizId', '==', quizId)
      .get();

    const questions = [];
    questionsSnapshot.forEach(doc => {
      questions.push({
        id: doc.id,
        ...doc.data()
      });
    });

    // Calculate score
    let correctAnswers = 0;
    const detailedResults = [];

    questions.forEach(question => {
      const userAnswer = answers.find(answer => answer.questionId === question.id);
      const isCorrect = userAnswer && userAnswer.answer === question.correctAnswer;
      
      if (isCorrect) {
        correctAnswers++;
      }

      detailedResults.push({
        questionId: question.id,
        question: question.question,
        userAnswer: userAnswer?.answer || null,
        correctAnswer: question.correctAnswer,
        isCorrect,
        explanation: question.explanation
      });
    });

    const score = Math.round((correctAnswers / questions.length) * 100);
    const passed = score >= 70; // 70% passing grade

    // Save quiz attempt
    const attemptData = {
      userId: req.user.uid,
      quizId,
      lessonId: quizData.lessonId,
      courseId: quizData.courseId,
      answers,
      score,
      correctAnswers,
      totalQuestions: questions.length,
      passed,
      completedAt: new Date(),
      timeSpent: req.body.timeSpent || 0
    };

    const attemptRef = await db.collection('quizAttempts').add(attemptData);

    // Update user stats
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    const userData = userDoc.data();
    
    await db.collection('users').doc(req.user.uid).update({
      'stats.quizzesTaken': (userData.stats?.quizzesTaken || 0) + 1
    });

    res.json({
      success: true,
      message: 'Quiz submitted successfully',
      result: {
        attemptId: attemptRef.id,
        score,
        correctAnswers,
        totalQuestions: questions.length,
        passed,
        detailedResults
      }
    });
  } catch (error) {
    console.error('Submit quiz error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit quiz',
      error: error.message
    });
  }
});

// @route   GET /api/quizzes/:id/attempts
// @desc    Get quiz attempts for a user
// @access  Private (Student)
router.get('/:id/attempts', authenticateToken, requireStudent, async (req, res) => {
  try {
    const db = getAdminFirestore();
    const quizId = req.params.id;

    const attemptsSnapshot = await db
      .collection('quizAttempts')
      .where('userId', '==', req.user.uid)
      .where('quizId', '==', quizId)
      .orderBy('completedAt', 'desc')
      .get();

    const attempts = [];
    attemptsSnapshot.forEach(doc => {
      attempts.push({
        id: doc.id,
        ...doc.data()
      });
    });

    res.json({
      success: true,
      attempts
    });
  } catch (error) {
    console.error('Get quiz attempts error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz attempts',
      error: error.message
    });
  }
});

module.exports = router;
