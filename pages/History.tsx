
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Download, Filter, MapPin, Clock, FileText, Activity, Printer, X, BadgeCheck, 
  ShieldCheck, Calendar as CalendarIcon, RotateCcw, Map as MapIcon, ExternalLink, 
  ImageIcon, MessageSquare, Quote, Navigation, ChevronRight, Info,
  TrendingUp, AlertCircle, CheckCircle2, UserCheck, Loader2
} from 'lucide-react';
import { User, AttendanceRecord, LeaveStatus } from '../types';
import { Link } from 'react-router-dom';
import { apiService } from '../services/api';

interface HistoryProps { user: User; }

const HistoryPage: React.FC<HistoryProps> = ({ user }) => {
  const [allRecords, setAllRecords] = useState<AttendanceRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const today = new Date().toISOString().split('T')[0];
  const firstDayOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);
  const [searchQuery, setSearchQuery] = useState('');

  const loadHistory = async () => {
    if (!user?.id) return;
    setIsLoading(true);
    try {
      // 1. Ambil dari lokal sebagai fallback cepat
      const stored = localStorage.getItem('ypib_admin_attendance_logs');
      const localLogs = stored ? JSON.parse(stored) : [];
      const myLocalLogs = localLogs.filter((log: AttendanceRecord) => log && log.userId === user.id);
      setAllRecords(myLocalLogs);

      // 2. Ambil dari API Server
      const result = await apiService.getHistory(user.id);
      if (result && Array.isArray(result)) {
        setAllRecords(result);
      }
    } catch (e) {
      console.error("Gagal memuat riwayat:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [user?.id]);

  const filteredRecords = useMemo(() => {
    return allRecords.filter(rec => {
      const recDate = rec.date;
      const start = startDate || '0000-00-00';
      const end = endDate || '9999-12-31';
      const matchDate = recDate >= start && recDate <= end;
      
      const query = searchQuery.toLowerCase().trim();
      const matchSearch = !query || 
        rec.location.toLowerCase().includes(query) || 
        (rec.notes && rec.notes.toLowerCase().includes(query)) ||
        rec.status.toLowerCase().includes(query);
        
      return matchDate && matchSearch;
    }).sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
  }, [allRecords, startDate, endDate, searchQuery]);

  const stats = useMemo(() => {
    const total = filteredRecords.length;
    const onTime = filteredRecords.filter(r => ['HADIR', 'TEPAT_WAKTU'].includes(r.status)).length;
    const late = filteredRecords.filter(r => r.status === 'TERLAMBAT').length;
    const duty = filteredRecords.filter(r => r.status === 'DINAS_LUAR').length;
    return { total, onTime, late, duty };
  }, [filteredRecords]);

  const resetFilter = () => {
    setStartDate(firstDayOfMonth);
    setEndDate(today);
    setSearchQuery('');
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-24 relative print:space-y-0">
      {/* PROFESSIONAL PRINT HEADER */}
      <div className="hidden print:block mb-12">
        <div className="flex items-center gap-10 border-b-[4px] border-slate-900 pb-8">
          <img src="https://iili.io/f5dXVCF.png" alt="Logo YPIB" className="w-24 h-24 object-contain" />
          <div className="flex-1 text-center pr-24">
            <h1 className="text-lg font-black text-slate-900 uppercase leading-tight">Yayasan Pendidikan Imam Bonjol<br/>Universitas YPIB Majalengka</h1>
            <h2 className="text-3xl font-black text-blue-700 uppercase mt-1">Fakultas Farmasi</h2>
          </div>
        </div>
        <div className="text-center mt-10">
           <h3 className="text-2xl font-black uppercase underline decoration-[3px] underline-offset-8">Laporan Rekapitulasi Kehadiran Pegawai</h3>
           <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500 mt-2">Periode: {startDate} - {endDate}</p>
        </div>
      </div>

      <Link to="/" className="absolute -top-4 -right-4 lg:right-0 w-14 h-14 bg-white rounded-2xl border border-slate-200 shadow-2xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all z-50 print:hidden">
         <X size={28} />
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden px-4 md:px-0">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">Log Aktivitas Kehadiran</h2>
          <p className="text-sm text-slate-500 font-bold uppercase tracking-widest mt-1">Sinkronisasi Server Aktif</p>
        </div>
        <div className="flex gap-3">
           <button onClick={loadHistory} className="p-4 bg-blue-50 text-blue-600 rounded-2xl hover:bg-blue-600 hover:text-white transition-all"><RotateCcw size={20} className={isLoading ? 'animate-spin' : ''}/></button>
           <button onClick={() => window.print()} className="flex items-center gap-2 px-8 py-5 bg-slate-900 rounded-2xl text-[11px] font-black uppercase tracking-widest text-white shadow-xl hover:bg-black transition-all">
             <Printer size={18} /> Cetak
           </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 print:hidden">
         <StatBox label="Total Log" value={stats.total} icon={<Activity size={20}/>} color="blue" />
         <StatBox label="Tepat Waktu" value={stats.onTime} icon={<CheckCircle2 size={20}/>} color="emerald" />
         <StatBox label="Terlambat" value={stats.late} icon={<Clock size={20}/>} color="rose" />
         <StatBox label="Dinas Luar" value={stats.duty} icon={<MapIcon size={20}/>} color="amber" />
      </div>

      <div className="bg-white p-8 lg:p-12 rounded-[3.5rem] border border-slate-200 shadow-xl flex flex-col gap-10 print:hidden relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-end relative z-10">
          <div className="space-y-3"><label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-4 flex items-center gap-2"><CalendarIcon size={14} className="text-blue-600"/> Mulai</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4.5 text-sm font-black text-slate-800 outline-none transition-all shadow-inner" /></div>
          <div className="space-y-3"><label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-4 flex items-center gap-2"><CalendarIcon size={14} className="text-blue-600"/> Sampai</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4.5 text-sm font-black text-slate-800 outline-none transition-all shadow-inner" /></div>
          <div className="space-y-3"><label className="text-[11px] font-black text-slate-400 uppercase tracking-widest ml-4 flex items-center gap-2"><Search size={14} className="text-blue-600"/> Cari</label><div className="relative"><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Lokasi, catatan..." className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl pl-14 pr-6 py-4.5 text-sm font-black text-slate-800 outline-none shadow-inner" /><Search size={20} className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" /></div></div>
        </div>
      </div>

      <div className="space-y-6 print:block">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-slate-400 uppercase font-black text-[10px] tracking-widest"><Loader2 size={48} className="animate-spin text-blue-600" /> Sinkronisasi Server...</div>
        ) : filteredRecords.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredRecords.map((row, i) => (
               <RecordCard key={row.id} record={row} onClick={() => setSelectedRecord(row)} index={i} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[3rem] py-32 border border-dashed border-slate-200 flex flex-col items-center justify-center text-center gap-6 opacity-40"><Activity size={64} className="text-slate-300 animate-pulse" /><h4 className="text-xl font-black text-slate-400">Log Tidak Ditemukan</h4></div>
        )}
      </div>

      {selectedRecord && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 lg:p-10 bg-slate-950/90 backdrop-blur-2xl print:hidden animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-5xl h-full max-h-[95vh] rounded-[4rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 relative">
              <div className="p-8 lg:px-12 border-b border-slate-100 flex justify-between items-center bg-slate-50/80 backdrop-blur-md sticky top-0 z-20">
                 <div className="flex items-center gap-4"><div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center"><FileText size={24}/></div><div><h3 className="text-sm font-black text-slate-900 uppercase">Detail Dokumen Presensi</h3><p className="text-[9px] font-bold text-slate-400 uppercase">ID: {selectedRecord.id}</p></div></div>
                 <button onClick={() => setSelectedRecord(null)} className="p-4 bg-white border border-slate-200 text-slate-400 rounded-2xl hover:bg-rose-50 hover:text-rose-500 transition-all shadow-sm"><X size={24}/></button>
              </div>
              <div className="flex-1 overflow-y-auto p-8 lg:p-16 space-y-12">
                 <div className="flex items-center gap-8 border-b-[4px] border-slate-900 pb-10"><img src="https://iili.io/f5dXVCF.png" alt="Logo YPIB" className="w-24 h-24 object-contain" /><div className="flex-1 text-center pr-24"><h1 className="text-xl font-black text-slate-900 uppercase">Universitas YPIB Majalengka</h1><h2 className="text-4xl font-black text-blue-700 uppercase">Fakultas Farmasi</h2></div></div>
                 <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                    <div className="lg:col-span-7 space-y-10"><div className="space-y-4"><p className="text-slate-400 font-black uppercase text-[10px]">Nama: {selectedRecord.userName}</p><p className="text-slate-400 font-black uppercase text-[10px]">Waktu: {selectedRecord.date} {selectedRecord.time} WIB</p><p className="text-slate-400 font-black uppercase text-[10px]">Status: {selectedRecord.status}</p></div>{selectedRecord.notes && <div className="p-8 bg-slate-50 rounded-[2rem] border border-slate-100 italic">"{selectedRecord.notes}"</div>}</div>
                    <div className="lg:col-span-5 space-y-10"><div className="w-full aspect-square rounded-[3.5rem] overflow-hidden border-[10px] border-slate-50 shadow-xl bg-slate-100">{selectedRecord.photo && <img src={selectedRecord.photo} className="w-full h-full object-cover" />}</div></div>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const StatBox = ({ label, value, icon, color }: any) => {
  const colorMap: any = { blue: 'bg-blue-50 text-blue-600 border-blue-100', emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100', rose: 'bg-rose-50 text-rose-600 border-rose-100', amber: 'bg-amber-50 text-amber-600 border-amber-100' };
  return (<div className={`p-6 lg:p-8 rounded-[2.5rem] border-2 shadow-lg transition-all hover:-translate-y-1 ${colorMap[color] || 'bg-white'}`}><div className="flex justify-between items-start mb-8"><div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">{icon}</div><p className="text-3xl lg:text-4xl font-black tabular-nums tracking-tighter leading-none">{value}</p></div><p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70">{label}</p></div>);
};

const RecordCard = ({ record, onClick, index }: any) => {
  const isMasuk = record.type === 'MASUK';
  const statusColor = ['HADIR', 'TEPAT_WAKTU'].includes(record.status) ? 'emerald' : record.status === 'TERLAMBAT' ? 'rose' : 'blue';
  return (<div onClick={onClick} className="bg-white rounded-[3rem] border border-slate-100 shadow-sm p-8 hover:shadow-2xl hover:border-blue-100 hover:-translate-y-1 transition-all cursor-pointer group animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: `${index * 50}ms` }}><div className="flex items-start justify-between mb-8"><div className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border ${isMasuk ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>{record.type}</div><p className="text-[10px] font-black text-slate-400 uppercase">{record.time} WIB</p></div><div className="flex items-center gap-5 mb-8"><div className="w-16 h-16 rounded-[1.8rem] bg-slate-50 border border-slate-100 shadow-inner flex items-center justify-center shrink-0 overflow-hidden">{record.photo ? <img src={record.photo} className="w-full h-full object-cover" /> : <ImageIcon size={20} className="text-slate-300" />}</div><div className="min-w-0"><h4 className="text-sm font-black text-slate-900 tracking-tight truncate leading-none mb-1.5">{record.date}</h4><div className="flex items-center gap-1.5"><MapPin size={10} className="text-blue-500" /><p className="text-[10px] font-bold text-slate-400 truncate uppercase tracking-tighter">{record.location}</p></div></div></div><div className="flex flex-col gap-3"><div className={`flex items-center justify-between p-4 rounded-2xl border-2 ${statusColor === 'emerald' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : statusColor === 'rose' ? 'bg-rose-50 border-rose-100 text-rose-700' : 'bg-blue-50 border-blue-100 text-blue-700'}`}><div className="flex items-center gap-3"><div className={`w-2 h-2 rounded-full ${statusColor === 'emerald' ? 'bg-emerald-500' : statusColor === 'rose' ? 'bg-rose-500' : 'bg-blue-500'}`}></div><span className="text-[10px] font-black uppercase tracking-widest">{record.status}</span></div><ChevronRight size={14} className="opacity-40" /></div></div></div>);
};

export default HistoryPage;
