
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Printer, X, BadgeCheck, RotateCcw, Map as MapIcon, 
  ImageIcon, ChevronRight, Activity, Clock, Loader2
} from 'lucide-react';
import { User, AttendanceRecord } from '../types';
import { apiService } from '../services/api';
import { Link } from 'react-router-dom';

const StatBox = ({ label, value, icon, color }: any) => {
  const colorMap: any = { 
    blue: 'bg-blue-50 text-blue-600 border-blue-100', 
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100', 
    rose: 'bg-rose-50 text-rose-600 border-rose-100', 
    amber: 'bg-amber-50 text-amber-600 border-amber-100' 
  };
  return (
    <div className={`p-6 rounded-[2rem] border-2 shadow-sm transition-all hover:-translate-y-1 ${colorMap[color] || 'bg-white'}`}>
      <div className="flex justify-between items-start mb-6">
        <div className="p-2 bg-white rounded-xl shadow-sm">{icon}</div>
        <p className="text-2xl font-black tabular-nums">{value}</p>
      </div>
      <p className="text-[9px] font-black uppercase tracking-widest opacity-60">{label}</p>
    </div>
  );
};

const HistoryPage: React.FC<{ user: User }> = ({ user }) => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    const res = await apiService.getHistory(user.id);
    if (res && Array.isArray(res)) setRecords(res);
    else {
      const stored = localStorage.getItem('ypib_admin_attendance_logs');
      if (stored) setRecords(JSON.parse(stored).filter((r: any) => r.userId === user.id));
    }
    setIsLoading(false);
  };

  useEffect(() => { loadData(); }, [user.id]);

  const stats = useMemo(() => {
    const total = records.length;
    const onTime = records.filter(r => r.status === 'HADIR').length;
    return { total, onTime };
  }, [records]);

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-slide-up pb-20">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-black text-slate-900 tracking-tighter">Riwayat Aktivitas</h2>
        <div className="flex gap-2">
          <button onClick={loadData} className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50"><RotateCcw size={20} className={isLoading ? 'animate-spin' : ''}/></button>
          <button onClick={() => window.print()} className="px-6 py-3 bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2"><Printer size={18}/> Cetak</button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatBox label="Total Log" value={stats.total} icon={<Activity size={20}/>} color="blue" />
        <StatBox label="Tepat Waktu" value={stats.onTime} icon={<BadgeCheck size={20}/>} color="emerald" />
      </div>
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-slate-400 font-black text-[10px] uppercase tracking-widest"><Loader2 className="animate-spin" /> Sinkronisasi...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {records.map(r => (
              <div key={r.id} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:bg-white hover:shadow-xl transition-all cursor-pointer group">
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-lg text-[8px] font-black uppercase ${r.type === 'MASUK' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>{r.type}</span>
                  <span className="text-[10px] font-black text-slate-400 tabular-nums">{r.time}</span>
                </div>
                <h4 className="font-black text-slate-900 text-sm mb-1">{r.date}</h4>
                <p className="text-[10px] font-bold text-slate-400 uppercase truncate mb-4">{r.location}</p>
                <div className={`flex items-center justify-between p-3 rounded-xl border ${r.status === 'HADIR' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-rose-50 border-rose-100 text-rose-700'}`}>
                  <span className="text-[9px] font-black uppercase tracking-widest">{r.status}</span>
                  <ChevronRight size={14}/>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
export default HistoryPage;
