import axios from 'axios';
import { auth } from './firebase';

// Create axios instance
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    const user = auth.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      } catch (error) {
        console.error('Error getting auth token:', error);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid, redirect to login
      auth.signOut();
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// API endpoints
export const endpoints = {
  // Auth
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
    profile: '/auth/profile',
    logout: '/auth/logout'
  },
  
  // Courses
  courses: {
    list: '/courses',
    detail: (id) => `/courses/${id}`,
    create: '/courses',
    update: (id) => `/courses/${id}`,
    enroll: (id) => `/courses/${id}/enroll`,
    rate: (id) => `/courses/${id}/rate`
  },
  
  // Lessons
  lessons: {
    byCourse: (courseId) => `/lessons/course/${courseId}`,
    detail: (id) => `/lessons/${id}`,
    create: '/lessons',
    update: (id) => `/lessons/${id}`,
    complete: (id) => `/lessons/${id}/complete`
  },
  
  // Quizzes
  quizzes: {
    byLesson: (lessonId) => `/quizzes/lesson/${lessonId}`,
    detail: (id) => `/quizzes/${id}`,
    generate: '/quizzes/generate',
    submit: (id) => `/quizzes/${id}/submit`,
    attempts: (id) => `/quizzes/${id}/attempts`
  },
  
  // Progress
  progress: {
    overview: '/progress/overview',
    course: (courseId) => `/progress/course/${courseId}`,
    analytics: '/progress/analytics'
  },
  
  // AI
  ai: {
    recommendations: '/ai/recommendations',
    chat: '/ai/chat',
    attentionTracking: '/ai/attention-tracking',
    chatHistory: '/ai/chat/history'
  },
  
  // Analytics
  analytics: {
    overview: '/analytics/overview',
    course: (courseId) => `/analytics/course/${courseId}`,
    students: '/analytics/students'
  },
  
  // Users
  users: {
    list: '/users',
    detail: (id) => `/users/${id}`,
    update: (id) => `/users/${id}`,
    delete: (id) => `/users/${id}`,
    updateRole: (id) => `/users/${id}/role`
  }
};

export default api;
