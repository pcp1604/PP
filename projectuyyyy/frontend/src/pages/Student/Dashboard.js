import React from 'react';
import { useQuery } from 'react-query';
import { 
  BookOpen, 
  Clock, 
  Trophy, 
  TrendingUp, 
  PlayCircle,
  Brain,
  Target,
  Calendar
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import api, { endpoints } from '../../config/api';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import Button from '../../components/UI/Button';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();

  // Fetch dashboard data
  const { data: progressData, isLoading: progressLoading } = useQuery(
    'student-progress',
    () => api.get(endpoints.progress.overview).then(res => res.data),
    {
      refetchInterval: 30000, // Refetch every 30 seconds
    }
  );

  const { data: recommendations, isLoading: recommendationsLoading } = useQuery(
    'ai-recommendations',
    () => api.post(endpoints.ai.recommendations, {}).then(res => res.data),
    {
      enabled: !!user,
    }
  );

  if (progressLoading) {
    return <LoadingSpinner text="Loading your dashboard..." />;
  }

  const stats = progressData?.overview?.stats || {};
  const recentAttempts = progressData?.overview?.recentAttempts || [];
  const courseProgress = progressData?.overview?.courseProgress || [];

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {user?.firstName}! 👋
        </h1>
        <p className="text-primary-100 mb-4">
          Ready to continue your learning journey? Let's see what's next.
        </p>
        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-1">
            <Trophy className="h-4 w-4" />
            <span>{stats.streak || 0} day streak</span>
          </div>
          <div className="flex items-center space-x-1">
            <BookOpen className="h-4 w-4" />
            <span>{stats.coursesEnrolled || 0} courses enrolled</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="h-4 w-4" />
            <span>{Math.round((stats.totalStudyTime || 0) / 60)} hours studied</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-primary-100 rounded-lg">
              <BookOpen className="h-6 w-6 text-primary-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-secondary-600">Courses</p>
              <p className="text-2xl font-bold text-secondary-900">
                {stats.coursesEnrolled || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-success-100 rounded-lg">
              <PlayCircle className="h-6 w-6 text-success-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-secondary-600">Lessons Completed</p>
              <p className="text-2xl font-bold text-secondary-900">
                {stats.lessonsCompleted || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-warning-100 rounded-lg">
              <Target className="h-6 w-6 text-warning-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-secondary-600">Quizzes Taken</p>
              <p className="text-2xl font-bold text-secondary-900">
                {stats.quizzesTaken || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center">
            <div className="p-2 bg-error-100 rounded-lg">
              <Trophy className="h-6 w-6 text-error-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-secondary-600">Badges Earned</p>
              <p className="text-2xl font-bold text-secondary-900">
                {stats.badges?.length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Course Progress */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-secondary-900">Course Progress</h2>
            <Link to="/student/courses">
              <Button variant="ghost" size="sm">View All</Button>
            </Link>
          </div>
          
          {courseProgress.length > 0 ? (
            <div className="space-y-4">
              {courseProgress.slice(0, 3).map((course) => (
                <div key={course.courseId} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium text-secondary-900">{course.courseTitle}</h3>
                    <span className="text-sm text-secondary-600">
                      {course.progressPercentage}%
                    </span>
                  </div>
                  <div className="progress">
                    <div 
                      className="progress-bar"
                      style={{ width: `${course.progressPercentage}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-sm text-secondary-600">
                    <span>{course.completedLessons} of {course.totalLessons} lessons</span>
                    <span>{course.lastAccessed ? new Date(course.lastAccessed).toLocaleDateString() : 'Never'}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <BookOpen className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
              <p className="text-secondary-600 mb-4">No courses enrolled yet</p>
              <Link to="/student/courses">
                <Button>Browse Courses</Button>
              </Link>
            </div>
          )}
        </div>

        {/* AI Recommendations */}
        <div className="card p-6">
          <div className="flex items-center mb-4">
            <Brain className="h-5 w-5 text-primary-600 mr-2" />
            <h2 className="text-lg font-semibold text-secondary-900">AI Recommendations</h2>
          </div>
          
          {recommendationsLoading ? (
            <LoadingSpinner size="sm" text="Getting recommendations..." />
          ) : recommendations?.recommendations?.length > 0 ? (
            <div className="space-y-3">
              {recommendations.recommendations.slice(0, 3).map((rec, index) => (
                <div key={index} className="p-3 bg-primary-50 rounded-lg">
                  <h4 className="font-medium text-secondary-900 mb-1">{rec.title}</h4>
                  <p className="text-sm text-secondary-600 mb-2">{rec.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-primary-600 font-medium">
                      {rec.type?.toUpperCase()}
                    </span>
                    <Button size="sm" variant="outline">
                      {rec.action || 'View'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Brain className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
              <p className="text-secondary-600">No recommendations available</p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-secondary-900">Recent Activity</h2>
          <Link to="/student/progress">
            <Button variant="ghost" size="sm">View All</Button>
          </Link>
        </div>
        
        {recentAttempts.length > 0 ? (
          <div className="space-y-3">
            {recentAttempts.slice(0, 5).map((attempt) => (
              <div key={attempt.id} className="flex items-center space-x-3 p-3 bg-secondary-50 rounded-lg">
                <div className="p-2 bg-primary-100 rounded-lg">
                  <Target className="h-4 w-4 text-primary-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-secondary-900">Quiz Completed</p>
                  <p className="text-sm text-secondary-600">
                    Score: {attempt.score}% • {attempt.passed ? 'Passed' : 'Failed'}
                  </p>
                </div>
                <div className="text-sm text-secondary-500">
                  {new Date(attempt.completedAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
            <p className="text-secondary-600">No recent activity</p>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/student/courses">
          <div className="card p-6 hover-lift cursor-pointer">
            <div className="flex items-center space-x-3">
              <BookOpen className="h-8 w-8 text-primary-600" />
              <div>
                <h3 className="font-semibold text-secondary-900">Browse Courses</h3>
                <p className="text-sm text-secondary-600">Discover new learning opportunities</p>
              </div>
            </div>
          </div>
        </Link>

        <Link to="/student/ai-tutor">
          <div className="card p-6 hover-lift cursor-pointer">
            <div className="flex items-center space-x-3">
              <Brain className="h-8 w-8 text-primary-600" />
              <div>
                <h3 className="font-semibold text-secondary-900">AI Tutor</h3>
                <p className="text-sm text-secondary-600">Get help with your studies</p>
              </div>
            </div>
          </div>
        </Link>

        <Link to="/student/progress">
          <div className="card p-6 hover-lift cursor-pointer">
            <div className="flex items-center space-x-3">
              <TrendingUp className="h-8 w-8 text-primary-600" />
              <div>
                <h3 className="font-semibold text-secondary-900">View Progress</h3>
                <p className="text-sm text-secondary-600">Track your learning journey</p>
              </div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
