
export type Role = 'PRIMARY_ADMIN' | 'SUB_ADMIN' | 'TEACHER' | 'STUDENT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  className: string;
  section: string;
  parentId?: string;
  grades?: GradeRecord[];
}

export interface Parent {
  id: string;
  name: string;
  email: string;
  phone?: string;
  studentIds: string[];
}

export interface AttendanceRecord {
  id?: string;
  studentId: string;
  date: string;
  status: 'Present' | 'Absent' | 'Late';
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string;
  audience: Role[] | 'ALL';
}

export interface Homework {
  id: string;
  subject: string;
  description: string;
  dueDate: string;
  className: string;
}

export interface GradeRecord {
  subject: string;
  grade: number;
  comments?: string;
}

export interface LogRecord {
  date: string;
  entryTime?: string;
  exitTime?: string;
}

export interface SupportMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  timestamp: string;
}
