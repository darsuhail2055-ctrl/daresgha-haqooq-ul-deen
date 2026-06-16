export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

export interface Student extends User {
  role: 'STUDENT';
  rollNumber: string;
  className: string;
  section: string;
  parentId: string;
  attendance: AttendanceRecord[];
  grades: GradeRecord[];
  entryExitLogs: LogRecord[];
}

export interface AttendanceRecord {
  date: string;
  status: 'Present' | 'Absent' | 'Late';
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