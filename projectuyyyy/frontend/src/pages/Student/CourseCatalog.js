import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { Search, Filter, Star, Clock, Users, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { endpoints } from '../../config/api';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import Button from '../../components/UI/Button';

const CourseCatalog = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');

  const { data: courses, isLoading, error } = useQuery(
    ['courses', searchTerm, selectedCategory, selectedLevel],
    () => {
      const params = new URLSearchParams();
      if (searchTerm) params.append('search', searchTerm);
      if (selectedCategory) params.append('category', selectedCategory);
      if (selectedLevel) params.append('level', selectedLevel);
      
      return api.get(`${endpoints.courses.list}?${params.toString()}`).then(res => res.data);
    }
  );

  const categories = [
    { value: '', label: 'All Categories' },
    { value: 'programming', label: 'Programming' },
    { value: 'design', label: 'Design' },
    { value: 'business', label: 'Business' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'data-science', label: 'Data Science' },
    { value: 'other', label: 'Other' }
  ];

  const levels = [
    { value: '', label: 'All Levels' },
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' }
  ];

  if (isLoading) {
    return <LoadingSpinner text="Loading courses..." />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-error-600 mb-4">Failed to load courses</p>
        <Button onClick={() => window.location.reload()}>Try Again</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-secondary-900">Course Catalog</h1>
        <p className="mt-2 text-secondary-600">
          Discover amazing courses and start your learning journey
        </p>
      </div>

      {/* Search and Filters */}
      <div className="card p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-secondary-400" />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="lg:w-48">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="input w-full"
            >
              {categories.map(category => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          {/* Level Filter */}
          <div className="lg:w-48">
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="input w-full"
            >
              {levels.map(level => (
                <option key={level.value} value={level.value}>
                  {level.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses?.courses?.length > 0 ? (
          courses.courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))
        ) : (
          <div className="col-span-full text-center py-12">
            <BookOpen className="h-12 w-12 text-secondary-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-secondary-900 mb-2">No courses found</h3>
            <p className="text-secondary-600">
              Try adjusting your search criteria or browse all courses
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {courses?.pagination && courses.pagination.total > courses.pagination.limit && (
        <div className="flex justify-center">
          <div className="flex space-x-2">
            <Button variant="outline" disabled>
              Previous
            </Button>
            <Button variant="outline">1</Button>
            <Button variant="outline">2</Button>
            <Button variant="outline">3</Button>
            <Button variant="outline">
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

const CourseCard = ({ course }) => {
  const [isEnrolling, setIsEnrolling] = useState(false);

  const handleEnroll = async () => {
    try {
      setIsEnrolling(true);
      await api.post(endpoints.courses.enroll(course.id));
      // Show success message and refresh
      window.location.reload();
    } catch (error) {
      console.error('Enrollment error:', error);
    } finally {
      setIsEnrolling(false);
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      programming: 'bg-blue-100 text-blue-800',
      design: 'bg-purple-100 text-purple-800',
      business: 'bg-green-100 text-green-800',
      marketing: 'bg-pink-100 text-pink-800',
      'data-science': 'bg-orange-100 text-orange-800',
      other: 'bg-gray-100 text-gray-800'
    };
    return colors[category] || colors.other;
  };

  const getLevelColor = (level) => {
    const colors = {
      beginner: 'bg-green-100 text-green-800',
      intermediate: 'bg-yellow-100 text-yellow-800',
      advanced: 'bg-red-100 text-red-800'
    };
    return colors[level] || colors.beginner;
  };

  return (
    <div className="card overflow-hidden hover-lift">
      {/* Course Image */}
      <div className="h-48 bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
        <PlayCircle className="h-16 w-16 text-primary-600" />
      </div>

      {/* Course Content */}
      <div className="p-6">
        {/* Category and Level */}
        <div className="flex items-center space-x-2 mb-3">
          <span className={`badge ${getCategoryColor(course.category)}`}>
            {course.category}
          </span>
          <span className={`badge ${getLevelColor(course.level)}`}>
            {course.level}
          </span>
        </div>

        {/* Title and Description */}
        <h3 className="text-lg font-semibold text-secondary-900 mb-2 line-clamp-2">
          {course.title}
        </h3>
        <p className="text-secondary-600 text-sm mb-4 line-clamp-3">
          {course.description}
        </p>

        {/* Instructor */}
        <div className="flex items-center space-x-2 mb-4">
          <div className="h-6 w-6 bg-secondary-200 rounded-full flex items-center justify-center">
            <span className="text-xs font-medium text-secondary-600">
              {course.instructorName?.charAt(0)}
            </span>
          </div>
          <span className="text-sm text-secondary-600">{course.instructorName}</span>
        </div>

        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-secondary-600 mb-4">
          <div className="flex items-center space-x-1">
            <Star className="h-4 w-4 text-yellow-500" />
            <span>{course.averageRating?.toFixed(1) || '0.0'}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Users className="h-4 w-4" />
            <span>{course.enrolledCount}</span>
          </div>
          <div className="flex items-center space-x-1">
            <Clock className="h-4 w-4" />
            <span>{course.duration}h</span>
          </div>
        </div>

        {/* Price and Action */}
        <div className="flex items-center justify-between">
          <div className="text-lg font-bold text-secondary-900">
            {course.price === 0 ? 'Free' : `$${course.price}`}
          </div>
          <Link to={`/student/courses/${course.id}`}>
            <Button size="sm">
              {course.enrolledCount > 0 ? 'Continue' : 'View Details'}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CourseCatalog;
