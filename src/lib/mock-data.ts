import { Student, User, Notice, Homework } from './types';

export const currentUser: User = {
  id: 'user-1',
  name: 'Alex Johnson',
  email: 'admin@scholarlite.edu',
  role: 'ADMIN',
};

export const MOCK_STUDENTS: Student[] = [
  {
    id: 's1',
    name: 'Emily Davis',
    email: 'emily@student.com',
    role: 'STUDENT',
    rollNumber: '101',
    className: 'Grade 5',
    section: 'A',
    parentId: 'p1',
    attendance: [
      { date: '2023-10-01', status: 'Present' },
      { date: '2023-10-02', status: 'Present' },
      { date: '2023-10-03', status: 'Absent' },
      { date: '2023-10-04', status: 'Late' },
    ],
    grades: [
      { subject: 'Mathematics', grade: 92, comments: 'Excellent problem solving skills.' },
      { subject: 'Science', grade: 88, comments: 'Great grasp of concepts.' },
    ],
    entryExitLogs: [
      { date: '2023-10-01', entryTime: '08:00 AM', exitTime: '03:00 PM' },
      { date: '2023-10-02', entryTime: '07:55 AM', exitTime: '03:05 PM' },
    ],
  },
  {
    id: 's2',
    name: 'James Smith',
    email: 'james@student.com',
    role: 'STUDENT',
    rollNumber: '102',
    className: 'Grade 5',
    section: 'A',
    parentId: 'p1',
    attendance: [
      { date: '2023-10-01', status: 'Present' },
      { date: '2023-10-02', status: 'Present' },
    ],
    grades: [
      { subject: 'Mathematics', grade: 75, comments: 'Needs more practice in algebra.' },
    ],
    entryExitLogs: [
      { date: '2023-10-01', entryTime: '08:15 AM', exitTime: '03:10 PM' },
    ],
  }
];

export const MOCK_NOTICES: Notice[] = [
  {
    id: 'n1',
    title: 'School Picnic',
    content: 'Annual school picnic will be held on Oct 20th. Please bring your permissions slips.',
    date: '2023-10-10',
    audience: 'ALL',
  },
  {
    id: 'n2',
    title: 'Parent Teacher Meeting',
    content: 'PTM scheduled for Grade 5 on Saturday morning.',
    date: '2023-10-12',
    audience: ['PARENT', 'TEACHER'],
  }
];

export const MOCK_HOMEWORK: Homework[] = [
  {
    id: 'h1',
    subject: 'Math',
    description: 'Solve exercises 5.1 to 5.4 from the textbook.',
    dueDate: '2023-10-15',
    className: 'Grade 5',
  },
  {
    id: 'h2',
    subject: 'Science',
    description: 'Draw a diagram of the human digestive system.',
    dueDate: '2023-10-16',
    className: 'Grade 5',
  }
];