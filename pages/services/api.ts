
// src/services/api.ts
import { LeaveRequestData, User, PerformanceRecord, Announcement } from '../types';

const API_URL = "https://script.google.com/macros/s/AKfycbw5CGKp0oXchuotXq4Gwht8IJRo02WhrrdOhBN2zuWS15Bcc8S5UcFIlLe7Mda5AU2Pw/exec";

// Helper to reduce boilerplate
const postRequest = async (body: any) => {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(body)
    });
    if (!response.ok) {
        console.error("API Response not OK:", response.status, response.statusText);
        const text = await response.text();
        console.error("API Response body:", text);
        return { status: "ERROR", message: "Server returned an error." };
    }
    // Handle cases where response might be empty
    const text = await response.text();
    return text ? JSON.parse(text) : { status: "SUCCESS", data: {} };
  } catch (error) {
    console.error("API Request Error", error);
    return null;
  }
};

export const apiService = {
  login: async (email: string, password: string) => {
    return postRequest({ action: "LOGIN", email, password });
  },

  recordAttendance: async (attendanceData: any) => {
    return postRequest({ action: "RECORD_ATTENDANCE", payload: attendanceData });
  },

  getHistory: async (userId: string) => {
    return postRequest({ action: "GET_HISTORY", userId });
  },
  
  recordLeaveRequest: async (leaveData: LeaveRequestData) => {
    return postRequest({ action: "RECORD_LEAVE", payload: leaveData });
  },
  
  changePassword: async (userId: string, currentPass: string, newPass: string) => {
    return postRequest({ action: "CHANGE_PASSWORD", payload: { userId, currentPass, newPass } });
  },

  // Endpoint baru untuk Admin mengambil semua data
  getAllData: async () => {
    return postRequest({ action: "GET_ALL_DATA" });
  },
  
  // Endpoint baru untuk Admin memvalidasi
  updateRequestStatus: async (id: string, actionType: 'LEAVE' | 'ATTENDANCE', status: 'APPROVED' | 'REJECTED', adminNotes: string) => {
     return postRequest({ 
       action: "UPDATE_STATUS", 
       payload: { id, type: actionType, status, notes: adminNotes } 
     });
  },
  
  // Endpoint baru untuk manajemen user
  manageUser: async (actionType: 'CREATE' | 'UPDATE' | 'DELETE', userData: any) => {
    return postRequest({ action: "MANAGE_USER", payload: { type: actionType, user: userData } });
  },
  
  managePerformanceRecord: async (actionType: 'CREATE', recordData: PerformanceRecord) => {
    return postRequest({ action: "MANAGE_PERFORMANCE_RECORD", payload: { type: actionType, record: recordData } });
  },
  
  manageAnnouncement: async (actionType: 'CREATE' | 'DELETE', annData: Announcement | { id: string }) => {
    return postRequest({ action: "MANAGE_ANNOUNCEMENT", payload: { type: actionType, announcement: annData } });
  }
};
