
import { User, Student, Parent, Notice, Homework } from './types';

export const currentUser: User = {
  id: 'primary-admin-uid',
  name: 'Suhail Admin',
  email: 'darsuhail2055@gmail.com',
  role: 'PRIMARY_ADMIN',
  avatar: 'https://picsum.photos/seed/admin/150/150'
};

export const MOCK_STUDENTS: Student[] = [
  {
    id: 's1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    rollNumber: '101',
    className: 'Grade 5',
    section: 'A',
    grades: [
      { subject: 'Mathematics', grade: 92, comments: 'Excellent performance' },
      { subject: 'Science', grade: 88, comments: 'Shows great curiosity' }
    ]
  },
  {
    id: 's2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    rollNumber: '102',
    className: 'Grade 5',
    section: 'A',
    grades: [
      { subject: 'Mathematics', grade: 75, comments: 'Needs more practice' },
      { subject: 'Science', grade: 82, comments: 'Good improvement' }
    ]
  }
];

export const MOCK_PARENTS: Parent[] = [
  {
    id: 'p1',
    name: 'Robert Johnson',
    email: 'robert@example.com',
    phone: '555-0101',
    studentIds: ['s1']
  }
];

export const MOCK_NOTICES: Notice[] = [
  {
    id: 'n1',
    title: 'Summer Vacation',
    content: 'School will remain closed from June 1st to July 15th for summer break.',
    date: '2024-05-15',
    audience: 'ALL'
  },
  {
    id: 'n2',
    title: 'Parent Teacher Meeting',
    content: 'Meeting scheduled for next Friday to discuss student progress.',
    date: '2024-05-20',
    audience: ['PARENT', 'TEACHER']
  }
];

export const MOCK_HOMEWORK: Homework[] = [
  {
    id: 'h1',
    subject: 'Mathematics',
    description: 'Solve exercises 5.1 to 5.4 from the textbook.',
    dueDate: '2024-05-25',
    className: 'Grade 5'
  }
];
