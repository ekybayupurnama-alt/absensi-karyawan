
// src/services/api.ts

const API_URL = "https://script.google.com/macros/s/AKfycby8ajmNP40NzTn7UggshZVZJ-7CPV1oHhL_X7u3Fi28KXrzhw_PslepjBD4CsTpr";

export const apiService = {
  // Fungsi Login
  login: async (email: string, password: string) => {
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ action: "LOGIN", email, password })
      });
      return await response.json();
    } catch (error) {
      console.error("Login Error", error);
      return null;
    }
  },

  // Fungsi Kirim Absen
  recordAttendance: async (attendanceData: any) => {
    // Pastikan data gambar (base64) tidak terlalu panjang, Google Sheets punya limit cell
    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: JSON.stringify({ 
          action: "RECORD_ATTENDANCE", 
          payload: attendanceData 
        })
      });
      return await response.json();
    } catch (error) {
      console.error("Attendance Error", error);
      return null;
    }
  },

  // Ambil Riwayat
  getHistory: async (userId: string) => {
    try {
      const response = await fetch(API_URL, {
        method: "POST", // Apps Script doPost menangani semua request
        body: JSON.stringify({ action: "GET_HISTORY", userId })
      });
      return await response.json();
    } catch (error) {
      return [];
    }
  }
};
