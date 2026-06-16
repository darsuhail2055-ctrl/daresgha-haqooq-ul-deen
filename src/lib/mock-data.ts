
/**
 * Mock data has been removed to enforce strictly persistent database usage.
 * Use Firestore for all data operations.
 */
import { User } from './types';

// Kept only for basic fallback if needed by legacy types, but not used in UI
export const currentUser: User = {
  id: 'user-id',
  name: 'ScholarLite Admin',
  email: 'admin@scholarlite.edu',
  role: 'ADMIN',
};

export const MOCK_PARENTS = [];
export const MOCK_STUDENTS = [];
export const MOCK_NOTICES = [];
export const MOCK_HOMEWORK = [];
