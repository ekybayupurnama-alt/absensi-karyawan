
import { LeaveRequestData, User, PerformanceRecord, Announcement } from '../types';

const API_URL = "https://script.google.com/macros/s/AKfycbw5CGKp0oXchuotXq4Gwht8IJRo02WhrrdOhBN2zuWS15Bcc8S5UcFIlLe7Mda5AU2Pw/exec";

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
        throw new Error(`HTTP Error: ${response.status}`);
    }

    const text = await response.text();
    if (!text) return { status: "SUCCESS", data: {} };
    
    try {
      return JSON.parse(text);
    } catch (e) {
      console.error("Malformed JSON:", text);
      return { status: "ERROR", message: "Respons server tidak valid." };
    }
  } catch (error: any) {
    console.error("API Connection Error:", error.message);
    return { 
      status: "ERROR", 
      message: "Gagal terhubung ke server YPIB Cloud."
    };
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
  getAllData: async () => {
    return postRequest({ action: "GET_ALL_DATA" });
  },
  updateRequestStatus: async (id: string, actionType: 'LEAVE' | 'ATTENDANCE', status: string, adminNotes: string) => {
     return postRequest({ 
       action: "UPDATE_STATUS", 
       payload: { id, type: actionType, status, notes: adminNotes } 
     });
  },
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
