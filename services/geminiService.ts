
import { GoogleGenAI } from "@google/genai";

export const getAIResponse = async (prompt: string) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        systemInstruction: "Anda adalah asisten cerdas SDM Universitas YPIB Majalengka. Bantu karyawan dengan informasi kebijakan kampus, panduan absensi, dan bantuan pengajuan cuti secara profesional dan ringkas. Berikan jawaban dalam Bahasa Indonesia yang sopan.",
      },
    });
    // Menggunakan properti .text (bukan fungsi .text())
    return response.text || "Maaf, asisten sedang sibuk. Silakan coba lagi nanti.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Terjadi gangguan koneksi dengan asisten AI. Mohon hubungi admin IT YPIB.";
  }
};
