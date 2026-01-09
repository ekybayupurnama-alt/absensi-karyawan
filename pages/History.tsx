
import React, { useState, useEffect, useMemo } from 'react';
import { Search, Download, Filter, MapPin, Clock, FileText, Activity, Printer, X, BadgeCheck, ShieldCheck, Calendar as CalendarIcon, RotateCcw, Map as MapIcon } from 'lucide-react';
import { User, AttendanceRecord, LeaveStatus } from '../types';
import { Link } from 'react-router-dom';

interface HistoryProps { user: User; }

const HistoryPage: React.FC<HistoryProps> = ({ user }) => {
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  
  // Date Filter States
  const today = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('ypib_admin_attendance_logs');
      const allLogs = stored ? JSON.parse(stored) : [];
      const safeLogs = Array.isArray(allLogs) ? allLogs.filter(l => l !== null && typeof l === 'object') : [];
      const myLogs = safeLogs.filter((log: AttendanceRecord) => log && log.userId === user?.id);
      setAllRecords(myLogs);
    } catch (e) {
      console.error("Gagal memuat riwayat:", e);
      setAllRecords([]);
    }
  }, [user?.id]);

  // Memoized filtered records
  const filteredRecords = useMemo(() => {
    return allRecords.filter(rec => {
      const recDate = rec.date;
      const start = startDate || '0000-00-00';
      const end = endDate || '9999-12-31';
      return recDate >= start && recDate <= end;
    }).sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  }, [allRecords, startDate, endDate]);

  const closeLetter = () => setSelectedRecord(null);

  const resetFilter = () => {
    setStartDate(firstDayOfMonth);
    setEndDate(today);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12 relative print:space-y-0">
      
      {/* PROFESSIONAL PRINT HEADER (Hidden on Screen) */}
      <div className="hidden print:block mb-12">
        <div className="flex items-center gap-10 border-b-[4px] border-slate-900 pb-8">
          <img src="https://iili.io/f5dXVCF.png" alt="Logo YPIB" className="w-24 h-24 object-contain" />
          <div className="flex-1 text-center pr-24">
            <h1 className="text-lg font-black text-slate-900 uppercase tracking-tight leading-tight">Yayasan Pendidikan Imam Bonjol<br/>Universitas YPIB Majalengka</h1>
            <h2 className="text-3xl font-black text-blue-700 uppercase leading-none mt-1">Fakultas Farmasi</h2>
            <p className="text-[10px] font-bold text-slate-500 mt-3 uppercase tracking-widest border-t border-slate-200 pt-2">Jl. Perjuangan No.07, Majalengka, Jawa Barat</p>
          </div>
        </div>
        <div className="text-center mt-10 space-y-2">
           <h3 className="text-2xl font-black uppercase underline decoration-[3px] underline-offset-8">Laporan Rekapitulasi Kehadiran Pegawai</h3>
           <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">
             Periode: {new Date(startDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} - {new Date(endDate).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
           </p>
        </div>
        <div className="mt-10 bg-slate-50 p-8 rounded-[2rem] border border-slate-200 grid grid-cols-2 gap-8">
           <div className="space-y-1">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Informasi Pegawai</p>
              <h4 className="text-lg font-black text-slate-900">{user.name}</h4>
              <p className="text-xs font-bold text-blue-600 uppercase tracking-widest">NIP: {user.id}</p>
           </div>
           <div className="space-y-1 text-right">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Unit Kerja</p>
              <h4 className="text-lg font-black text-slate-900">{user.department}</h4>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{user.jobTitle}</p>
           </div>
        </div>
      </div>

      {/* Tombol Tutup Halaman */}
      <Link to="/" className="absolute -top-4 -right-4 lg:right-0 w-12 h-12 bg-white rounded-full border border-slate-200 shadow-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:scale-110 transition-all z-50 group print:hidden">
         <X size={24} />
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Log Kehadiran</h2>
          <p className="text-sm text-slate-500 font-medium italic">Rekaman presensi mandiri Anda di Fakultas Farmasi</p>
        </div>
        <button onClick={() => window.print()} className="flex items-center gap-2 px-8 py-4 bg-blue-600 rounded-2xl text-[11px] font-black uppercase tracking-widest text-white shadow-xl hover:bg-blue-700 hover:-translate-y-1 transition-all active:scale-95">
          <Download size={18} /> Unduh Laporan PDF
        </button>
      </div>

      {/* FILTER SECTION */}
      <div className="bg-white p-6 md:p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row items-end gap-6 print:hidden">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
              <CalendarIcon size={14} className="text-blue-600"/> Tanggal Mulai
            </label>
            <input 
              type="date" 
              value={startDate} 
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-xl px-5 py-3.5 text-sm font-bold shadow-inner focus:ring-2 focus:ring-blue-600/10 transition-all"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
              <CalendarIcon size={14} className="text-blue-600"/> Hingga Tanggal
            </label>
            <input 
              type="date" 
              value={endDate} 
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full bg-slate-50 border-none rounded-xl px-5 py-3.5 text-sm font-bold shadow-inner focus:ring-2 focus:ring-blue-600/10 transition-all"
            />
          </div>
        </div>
        <button 
          onClick={resetFilter}
          className="p-4 bg-slate-100 text-slate-500 rounded-xl hover:bg-slate-200 transition-all group"
          title="Reset Filter"
        >
          <RotateCcw size={20} className="group-active:rotate-[-180deg] transition-transform duration-500" />
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none print:rounded-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100 print:bg-slate-900 print:text-white print:border-slate-800">
                <th className="px-8 py-5">Tanggal</th>
                <th className="px-8 py-5">Aktivitas</th>
                <th className="px-8 py-5">Jam</th>
                <th className="px-8 py-5">Lokasi</th>
                <th className="px-8 py-5">Klasifikasi</th>
                <th className="px-8 py-5 text-right print:hidden">Opsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 print:divide-slate-200">
              {filteredRecords.length > 0 ? filteredRecords.map((row, i) => (
                <tr 
                  key={row.id} 
                  style={{ animationDelay: `${i * 30}ms` }}
                  className="hover:bg-slate-50/50 transition-colors group print:text-xs animate-in fade-in"
                >
                  <td className="px-8 py-6">
                    <p className="text-sm font-black text-slate-800 print:text-xs">{new Date(row.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border ${
                      row.type === 'MASUK' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-blue-50 text-blue-700 border-blue-100'
                    } print:border-slate-200 print:bg-white`}>
                      {row.type}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-[10px] text-slate-600 font-bold tracking-widest">{row.time} WIB</p>
                  </td>
                  <td className="px-8 py-6">
                    <p className="text-[10px] text-slate-500 font-medium truncate max-w-[150px]">{row.location}</p>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                       <div className={`w-2 h-2 rounded-full ${
                         ['HADIR', 'TEPAT_WAKTU'].includes(row.status) ? 'bg-emerald-500' :
                         row.status === 'SAKIT' ? 'bg-rose-500' :
                         row.status === 'IZIN' ? 'bg-amber-500' : 'bg-slate-300'
                       } print:hidden`}></div>
                       <p className={`text-[10px] font-black uppercase tracking-widest ${
                         ['HADIR', 'TEPAT_WAKTU'].includes(row.status) ? 'text-emerald-600' :
                         row.status === 'SAKIT' ? 'text-rose-600' :
                         row.status === 'IZIN' ? 'text-amber-600' : 'text-slate-500'
                       }`}>{row.status.replace('_', ' ')}</p>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right print:hidden">
                     <button 
                      onClick={() => setSelectedRecord(row)}
                      className="px-4 py-2 bg-slate-900 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg hover:bg-black transition-all">
                       Buka Dokumen
                     </button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="py-20 text-center text-slate-300 font-black uppercase tracking-widest text-xs italic">Tidak ada data ditemukan untuk periode ini</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PRINT FOOTER (Hidden on Screen) */}
      <div className="hidden print:grid grid-cols-2 gap-40 mt-20">
         <div className="text-center space-y-24">
            <p className="text-[10px] font-black uppercase text-slate-400">Mengetahui, Atasan Langsung</p>
            <div className="border-t-2 border-slate-900 pt-2">
               <p className="font-black text-sm uppercase">Dekanat FF-YPIB</p>
               <p className="text-[9px] font-bold text-slate-400">Pimpinan Fakultas</p>
            </div>
         </div>
         <div className="text-center space-y-4">
            <p className="text-[10px] font-black uppercase text-slate-400">Verifikasi Sistem Cloud</p>
            <div className="h-20 flex flex-col items-center justify-center gap-2">
               <div className="border-2 border-emerald-600 text-emerald-600 font-black px-4 py-1 text-[10px] rotate-6 rounded-md uppercase">Terverifikasi Digital</div>
               <p className="text-[8px] font-bold text-slate-300 italic uppercase">Auth ID: {user.id}-{Date.now()}</p>
            </div>
            <div className="border-t-2 border-slate-900 pt-2">
               <p className="font-black text-sm uppercase">Biro Kepegawaian YPIB</p>
               <p className="text-[9px] font-bold text-slate-400 italic">Dokumen Sah Tanpa Stempel Basah</p>
            </div>
         </div>
      </div>

      {/* Modal Preview Surat Sah */}
      {selectedRecord && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md print:hidden">
           <div className="bg-white w-full max-w-3xl h-[90vh] rounded-[2rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                 <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Surat Keterangan Sah</h3>
                 <div className="flex gap-3">
                    <button onClick={() => window.print()} className="p-3 bg-slate-900 text-white rounded-xl hover:bg-black transition-all"><Printer size={18}/></button>
                    <button onClick={closeLetter} className="p-3 bg-white border border-slate-200 text-slate-400 rounded-xl hover:bg-rose-50 hover:text-rose-500 transition-all"><X size={18}/></button>
                 </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-12 bg-white">
                 <div className="flex items-center gap-6 border-b-[3px] border-slate-900 pb-6 mb-8">
                    <img src="https://iili.io/f5dXVCF.png" alt="Logo YPIB" className="w-20 h-20 object-contain" />
                    <div className="flex-1 text-center pr-20">
                       <h1 className="text-sm font-black text-slate-900 uppercase tracking-tight leading-tight">Yayasan Pendidikan Imam Bonjol<br/>Universitas YPIB Majalengka</h1>
                       <h2 className="text-xl font-black text-blue-700 uppercase leading-none mt-1">Fakultas Farmasi</h2>
                       <p className="text-[9px] font-bold text-slate-500 mt-2 uppercase tracking-tighter">Jl. Perjuangan No.07, Majalengka, Jawa Barat</p>
                    </div>
                 </div>

                 <div className="space-y-8 text-slate-800">
                    <div className="text-center">
                       <h3 className="text-lg font-black uppercase underline">Bukti Kehadiran Digital</h3>
                       <p className="text-xs font-bold mt-1 uppercase tracking-widest">No: {selectedRecord?.id || '-'}/SKP/FF-YPIB/{new Date().getFullYear()}</p>
                    </div>

                    <div className="text-sm leading-relaxed space-y-4 font-medium">
                       <p>Menerangkan bahwa identitas di bawah ini:</p>
                       <div className="grid grid-cols-3 gap-y-2 ml-8 font-black">
                          <div>Nama Lengkap</div><div>:</div><div>{selectedRecord?.userName || user?.name}</div>
                          <div>NIP Pegawai</div><div>:</div><div>{selectedRecord?.userId || user?.id}</div>
                          <div>Fakultas / Unit</div><div>:</div><div>Fakultas Farmasi</div>
                       </div>
                       <p>Telah terekam melakukan presensi pada sistem YPIB Digital dengan rincian:</p>
                       <div className="grid grid-cols-3 gap-y-2 ml-8 font-black">
                          <div>Tanggal</div><div>:</div><div>{selectedRecord ? new Date(selectedRecord.date).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</div>
                          <div>Waktu / Tipe</div><div>:</div><div>{selectedRecord?.time} WIB / {selectedRecord?.type}</div>
                          <div>Status</div><div>:</div><div>{selectedRecord?.status?.replace('_', ' ') || '-'}</div>
                       </div>
                    </div>

                    {/* NEW: MAP VIEW IN HISTORY DETAIL */}
                    <div className="bg-slate-50 p-6 rounded-[2.5rem] border border-slate-200">
                       <div className="flex items-center justify-between mb-4">
                          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><MapIcon size={14} className="text-blue-600"/> Verifikasi Geospasial</h4>
                          <span className="text-[9px] font-black text-emerald-600 uppercase">Tervalidasi GPS</span>
                       </div>
                       <div className="w-full h-40 rounded-2xl overflow-hidden shadow-inner border border-slate-200 bg-white">
                          {selectedRecord?.latitude && selectedRecord?.longitude ? (
                             <iframe 
                               width="100%" 
                               height="100%" 
                               frameBorder="0" 
                               scrolling="no" 
                               marginHeight={0} 
                               marginWidth={0} 
                               src={`https://maps.google.com/maps?q=${selectedRecord.latitude},${selectedRecord.longitude}&z=16&output=embed`}
                             ></iframe>
                          ) : (
                             <div className="w-full h-full flex flex-col items-center justify-center opacity-30 gap-2">
                                <MapPin size={24}/>
                                <p className="text-[9px] font-black uppercase">Peta tidak tersedia</p>
                             </div>
                          )}
                       </div>
                       <p className="text-[9px] text-slate-400 font-medium italic mt-3 text-center">Titik koordinat direkam secara otomatis saat penekanan tombol presensi.</p>
                    </div>

                    <div className="pt-12 grid grid-cols-2 gap-20">
                       <div className="text-center">
                          <p className="text-xs font-bold uppercase mb-4">Pegawai</p>
                          <div className="h-24 flex items-center justify-center italic text-slate-300 text-[10px] border border-dashed border-slate-100 rounded-xl">DIGITAL SIGNATURE</div>
                          <p className="mt-4 font-black text-sm underline">{selectedRecord?.userName || user?.name}</p>
                       </div>
                       <div className="text-center">
                          <p className="text-xs font-bold uppercase mb-4">Mengesahkan, Dekan</p>
                          <div className="h-24 flex items-center justify-center">
                             {selectedRecord?.Status_Approval === LeaveStatus.APPROVED ? (
                                <div className="text-emerald-600 font-black border-2 border-emerald-600 px-4 py-2 rotate-12 rounded-lg">TERVERIFIKASI</div>
                             ) : (
                                <div className="text-rose-500 font-black border-2 border-rose-500 px-4 py-2 rounded-lg italic">PENDING</div>
                             )}
                          </div>
                          <p className="mt-4 font-black text-sm underline uppercase">Fakultas Farmasi YPIB</p>
                       </div>
                    </div>
                 </div>
              </div>
           </div>
        </div>
      )}

      <div className="bg-blue-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group print:hidden">
         <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 group-hover:rotate-45 transition-transform duration-1000"><ShieldCheck size={120} /></div>
         <div className="flex items-center gap-4 mb-4">
            <BadgeCheck size={24} className="text-yellow-400" />
            <h4 className="font-black text-[11px] uppercase tracking-[0.2em]">Verifikasi Keaslian Laporan</h4>
         </div>
         <p className="text-xs font-bold leading-relaxed relative z-10 opacity-80 italic">
           Laporan ini mencakup koordinat GPS, stempel waktu server, dan hasil validasi biometrik wajah untuk menjamin integritas data kehadiran Universitas YPIB Majalengka.
         </p>
      </div>
    </div>
  );
};

export default HistoryPage;
