
export type Role = 'PRIMARY_ADMIN' | 'SUB_ADMIN' | 'TEACHER' | 'PARENT' | 'STUDENT';

export type UserStatus = 'Active' | 'Inactive';

export type Gender = 'Male' | 'Female' | null;

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  status?: UserStatus;
  avatar?: string;
  phone?: string;
  address?: string; // For Parents
  subject?: string; // For Teachers
  qualification?: string; // For Teachers
  className?: string; // For Students
  rollNumber?: string; // For Students
  studentIds?: string[]; // For Parents
  gender?: Gender;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  admissionNumber?: string;
  className: string;
  section: string;
  parentId?: string;
  grades?: GradeRecord[];
  avatar?: string;
  gender: Gender;
}

export interface Parent {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  studentIds: string[];
  avatar?: string;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  targetId: string;
  targetEmail: string;
  action: string;
  timestamp: string;
}

export interface AttendanceRecord {
  id?: string;
  studentId: string;
  date: string;
  time: string;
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
