
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw5CGKp0oXchuotXq4Gwht8IJRo02WhrrdOhBN2zuWS15Bcc8S5UcFIlLe7Mda5AU2Pw/exec';
const APPSHEET_APP_ID = '00dea1da-791c-4d48-aef4-37125b94f52a';

export type SyncAction = 'ATTENDANCE' | 'USER_REGISTRATION' | 'LEAVE_REQUEST' | 'ANNOUNCEMENT' | 'SEND_NOTIFICATION';

export interface SheetPayload {
  action: SyncAction;
  data: any;
  appId: string;
  timestamp: string;
  device_info: string;
}

/**
 * Menghasilkan Struktur Folder Otomatis untuk Google Drive / AppSheet
 * Format: [Kategori]/[Tahun]/[Bulan]/[Departemen]/[Nama]
 */
export const generateAppSheetFolderPath = (category: string, department: string, userName: string) => {
  const now = new Date();
  const year = now.getFullYear();
  const month = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(now);
  return `${category}/${year}/${month}/${department}/${userName.replace(/\s+/g, '_')}`;
};

/**
 * Menghasilkan Nama File Terstandarisasi
 * Format: Surat_[Status]_[Nama]_[Tanggal].pdf
 */
export const generateAppSheetFileName = (status: string, userName: string) => {
  const now = new Date();
  const dateStr = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(now).replace(/\//g, '-');
  return `Surat_${status.replace(/\s+/g, '_')}_${userName.replace(/\s+/g, '_')}_${dateStr}`;
};

/**
 * Menghasilkan URL publik untuk file/foto yang disimpan di AppSheet
 */
export const getAppSheetFileUrl = (tableName: string, fileName: string) => {
  if (!fileName) return null;
  const baseUrl = "https://www.appsheet.com/template/gettablefileurl";
  const params = new URLSearchParams({
    appName: APPSHEET_APP_ID,
    tableName: tableName,
    fileName: fileName
  });
  return `${baseUrl}?${params.toString()}`;
};

export const syncToCloud = async (action: SyncAction, data: any) => {
  const payload: SheetPayload = {
    action,
    data,
    appId: APPSHEET_APP_ID,
    timestamp: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
    device_info: navigator.userAgent.substring(0, 100),
  };

  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    
    console.log(`[Cloud Sync] Success: ${action} synced via AppSheet ID: ${APPSHEET_APP_ID}`);
    return true;
  } catch (error) {
    console.error(`[Cloud Sync] Failed: ${action}`, error);
    return false;
  }
};
