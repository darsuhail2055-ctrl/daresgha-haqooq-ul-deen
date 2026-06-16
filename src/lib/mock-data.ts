
import { Student, User, Notice, Homework, Parent } from './types';

export const currentUser: User = {
  id: 'user-1',
  name: 'Alex Johnson',
  email: 'admin@scholarlite.edu',
  role: 'ADMIN',
};

export const MOCK_PARENTS: Parent[] = [
  {
    id: 'p1',
    name: 'Robert Davis',
    email: 'robert@parent.com',
    phone: '555-0123',
    studentIds: ['s1', 's2']
  }
];

export const MOCK_STUDENTS: Student[] = [
  {
    id: 's1',
    name: 'Emily Davis',
    email: 'emily@student.com',
    rollNumber: '101',
    className: 'Grade 5',
    section: 'A',
    parentId: 'p1',
    grades: [
      { subject: 'Mathematics', grade: 92, comments: 'Excellent problem solving skills.' },
      { subject: 'Science', grade: 88, comments: 'Very active in lab sessions.' },
      { subject: 'History', grade: 95, comments: 'Passionate about global history.' }
    ]
  },
  {
    id: 's2',
    name: 'James Smith',
    email: 'james@student.com',
    rollNumber: '102',
    className: 'Grade 5',
    section: 'A',
    parentId: 'p1',
    grades: [
      { subject: 'Mathematics', grade: 78, comments: 'Needs more practice with algebra.' },
      { subject: 'Science', grade: 85, comments: 'Good understanding of biology.' }
    ]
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
