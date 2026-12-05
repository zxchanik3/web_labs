export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5174';

export const endpoints = {
  courses: '/t5_courses',
  categories: '/t5_categories',
  instructors: '/t5_instructors',
  reviews: '/t5_reviews',
  enrollments: '/t5_enrollments'
};