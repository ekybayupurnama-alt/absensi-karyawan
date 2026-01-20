
import { GoogleGenAI } from "@google/genai";

export const getAIResponse = async (prompt: string) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: "Anda adalah asisten cerdas untuk SDM Universitas YPIB Majalengka. Tugas Anda adalah membantu karyawan dengan informasi kebijakan kampus, panduan absensi, dan bantuan pengajuan cuti. Berikan jawaban yang sopan, profesional, dan ringkas dalam Bahasa Indonesia. Jika ditanya tentang lokasi, Kampus YPIB berada di Majalengka.",
        temperature: 0.7,
      },
    });

    // FIX: response.text is a property, not a method. Access it directly.
    return response.text || "Maaf, asisten AI sedang dalam pemeliharaan. Silakan coba beberapa saat lagi.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Terjadi gangguan koneksi dengan asisten AI. Mohon hubungi admin IT YPIB.";
  }
};
