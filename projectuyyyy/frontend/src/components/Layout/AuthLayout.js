import React from 'react';
import { Outlet } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Brain, GraduationCap } from 'lucide-react';

const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-secondary-100 flex">
      {/* Left side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-black opacity-10"></div>
        <div className="relative z-10 flex flex-col justify-center px-12 text-white">
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <div className="h-12 w-12 bg-white bg-opacity-20 rounded-lg flex items-center justify-center">
                <Brain className="h-8 w-8" />
              </div>
              <h1 className="text-3xl font-bold">AI Learning</h1>
            </div>
            <p className="text-xl text-primary-100 mb-6">
              The future of education is here
            </p>
            <p className="text-primary-200 leading-relaxed">
              Experience personalized learning with AI-powered recommendations, 
              automated quiz generation, attention tracking, and intelligent tutoring. 
              Join thousands of students and teachers already transforming education.
            </p>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-primary-300 rounded-full"></div>
              <span className="text-primary-100">Personalized learning paths</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-primary-300 rounded-full"></div>
              <span className="text-primary-100">AI-generated quizzes</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-primary-300 rounded-full"></div>
              <span className="text-primary-100">Real-time attention tracking</span>
            </div>
            <div className="flex items-center space-x-3">
              <div className="h-2 w-2 bg-primary-300 rounded-full"></div>
              <span className="text-primary-100">Intelligent AI tutor</span>
            </div>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute top-20 right-20 h-32 w-32 bg-white bg-opacity-10 rounded-full"></div>
        <div className="absolute bottom-20 left-20 h-24 w-24 bg-white bg-opacity-10 rounded-full"></div>
        <div className="absolute top-1/2 right-10 h-16 w-16 bg-white bg-opacity-10 rounded-full"></div>
      </div>

      {/* Right side - Auth form */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-md mx-auto">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="h-10 w-10 bg-primary-600 rounded-lg flex items-center justify-center">
                <Brain className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-secondary-900">AI Learning</h1>
            </div>
          </div>

          {/* Auth form */}
          <div className="bg-white rounded-lg shadow-soft p-8">
            <Outlet />
          </div>

          {/* Footer */}
          <div className="mt-8 text-center">
            <p className="text-sm text-secondary-600">
              © 2024 AI Learning Platform. All rights reserved.
            </p>
            <div className="mt-4 flex justify-center space-x-6 text-sm text-secondary-500">
              <Link to="/privacy" className="hover:text-primary-600 transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="hover:text-primary-600 transition-colors">
                Terms of Service
              </Link>
              <Link to="/support" className="hover:text-primary-600 transition-colors">
                Support
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
