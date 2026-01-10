
export enum UserRole {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE'
}

export enum LeaveStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED'
}

export enum PerformanceRecordType {
  APRESIASI = 'APRESIASI',
  TEGURAN = 'TEGURAN',
}

export interface PerformanceRecord {
  id: string;
  userId: string;
  userName: string;
  type: PerformanceRecordType;
  category: string;
  reason: string;
  date: string;
  issuedBy: string;
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  department: string;
  jobTitle: string;
  deviceId?: string;
  email?: string;
  phone?: string;
  passwordLastChanged?: string; // Audit trail for password changes
  photo_base64?: string; // Custom profile photo data
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'PENTING' | 'AKADEMIK' | 'INFORMASI';
  date: string;
  author: string;
}

export interface Holiday {
  id: string;
  date: string; // Format: YYYY-MM-DD
  title: string;
  type: 'NASIONAL' | 'AKADEMIK';
}

export interface LeaveRequestData {
  id: string;
  userId: string;
  userName:string;
  type: string;
  subType?: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  submittedAt: string;
  attachmentName?: string;
  attachmentData?: string; // Base64
  TTD_Karyawan?: string;
  TTD_Atasan?: string;
  Waktu_Approval?: string;
  keterangan_admin?: string; // Alasan penolakan atau catatan
}

export type AttendanceStatus = 
  | 'HADIR' 
  | 'TERLAMBAT' 
  | 'SAKIT' 
  | 'IZIN' 
  | 'CUTI' 
  | 'DINAS_LUAR'
  | 'TEPAT_WAKTU'
  | 'LEMBUR'
  | 'DINAS_MALAM'
  | 'PULANG_DARURAT';

export interface AttendanceRecord {
  id: string;
  userId: string;
  userName: string;
  date: string;
  time: string;
  type: 'MASUK' | 'PULANG';
  location: string;
  latitude?: number;
  longitude?: number;
  status: AttendanceStatus;
  photo?: string;
  notes?: string;
  // New Bureaucracy Columns
  Status_Approval?: LeaveStatus;
  TTD_Atasan?: string;
  Waktu_Approval?: string;
  keterangan_admin?: string; // Alasan penolakan atau catatan
}

export interface AuditLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  details: string;
  timestamp: string;
  module: string;
}
