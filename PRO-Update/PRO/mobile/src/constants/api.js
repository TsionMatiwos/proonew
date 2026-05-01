export const API_BASE_URL = 'http://localhost:5000/api';

export const getAPIBaseURL = () => API_BASE_URL;

export const API_ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',

  // Student
  STUDENT_DASHBOARD: '/student/dashboard',
  STUDENT_MEAL_STATUS: '/student/meal-status',
  STUDENT_HISTORY: '/student/history',
  STUDENT_MENU: '/student/menu',
  STUDENT_NOTIFICATIONS: '/student/notifications',
  STUDENT_FACE_REGISTER: '/student/face-register',
};
