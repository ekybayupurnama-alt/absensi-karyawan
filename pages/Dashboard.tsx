
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Activity, BadgeCheck, Megaphone, Award, Percent,
  ArrowUpRight, Sparkles, Clock, MapPin, LayoutGrid, Target,
  FileText, MessageSquare, HeartPulse, Users, RefreshCw,
  CheckCircle, XCircle, Calendar, UserCheck, AlertCircle, CircleDashed,
  Zap, Filter, ChevronDown, TrendingUp, SortAsc, SortDesc
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Legend 
} from 'recharts';
import { User, Announcement, AttendanceRecord, LeaveRequestData, LeaveStatus, UserRole } from '../types';
import { Link } from 'react-router-dom';

interface DashboardProps { user: User; }

type SortCriteria = 'name' | 'checkIn' | 'checkOut' | 'status';
type SortOrder = 'asc' | 'desc';

const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [lastPresence, setLastPresence] = useState<AttendanceRecord | null>(null);
  const [stats, setStats] = useState({ present: 0, score: 98 });
  const [teamStatus, setTeamStatus] = useState<any[]>([]);
  const [attendanceTrend, setAttendanceTrend] = useState<any[]>([]);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);
  const [sortBy, setSortBy] = useState<SortCriteria>('status');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [isSortOpen, setIsSortOpen] = useState(false);
  
  const safeUser: User = user || { id: 'YPIB-GUEST', name: 'Pegawai YPIB', department: 'Universitas YPIB', jobTitle: 'Karyawan', role: UserRole.EMPLOYEE };

  const loadAllData = useCallback(() => {
    setIsLoadingStatus(true);
    try {
      const getSafeArray = (key: string): any[] => {
        const d = localStorage.getItem(key);
        if (!d) return [];
        try {
          const parsed = JSON.parse(d);
          return Array.isArray(parsed) ? parsed : [];
        } catch { return []; }
      };

      const usersRaw = getSafeArray('registered_users');
      const allLogs = getSafeArray('ypib_admin_attendance_logs');
      const allAnns = getSafeArray('ypib_announcements');
      
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      // Personal Stats
      const myLogs = allLogs.filter((l: AttendanceRecord) => l.userId === safeUser.id);
      if (myLogs.length > 0) {
        const sorted = [...myLogs].sort((a,b) => b.id.localeCompare(a.id));
        setLastPresence(sorted[0]);
        setStats(prev => ({ ...prev, present: new Set(myLogs.map((l: any) => l.date)).size }));
      }
      
      setAnnouncements(allAnns);

      // Team Status Today
      const statusList = usersRaw.map((u: any) => {
        if (!u.data) return null;
        const todayLogs = allLogs.filter((log: AttendanceRecord) => log.userId === u.data.id && log.date === todayStr);
        const todayMasuk = todayLogs.find(l => l.type === 'MASUK');
        const todayPulang = todayLogs.find(l => l.type === 'PULANG');
        
        return { 
          ...u.data, 
          attendanceStatus: todayMasuk ? todayMasuk.status : 'Belum Hadir', 
          checkInTime: todayMasuk ? todayMasuk.time : null,
          checkOutTime: todayPulang ? todayPulang.time : null
        };
      }).filter(Boolean);

      setTeamStatus(statusList);

      // Calculate 7-Day Trend
      const trendData = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dStr = d.toISOString().split('T')[0];
        const dayLabel = d.toLocaleDateString('id-ID', { weekday: 'short' });
        
        const dayLogs = allLogs.filter((l: AttendanceRecord) => l.date === dStr && l.type === 'MASUK');
        const total = dayLogs.length;
        const onTime = dayLogs.filter(l => l.status === 'HADIR' || l.status === 'TEPAT_WAKTU').length;
        const late = dayLogs.filter(l => l.status === 'TERLAMBAT').length;
        
        trendData.push({
          name: dayLabel,
          hadir: total > 0 ? Math.round((onTime / total) * 100) : 0,
          telat: total > 0 ? Math.round((late / total) * 100) : 0,
        });
      }
      setAttendanceTrend(trendData);

    } catch (e) {
      console.error("Dashboard Sync Error", e);
    } finally {
      setIsLoadingStatus(false);
    }
  }, [safeUser.id]);

  useEffect(() => {
    loadAllData();
    const interval = setInterval(loadAllData, 15000);
    return () => clearInterval(interval);
  }, [loadAllData]);

  const statusPriority: Record<string, number> = {
    'TEPAT_WAKTU': 1,
    'HADIR': 1,
    'TERLAMBAT': 2,
    'DINAS_LUAR': 3,
    'IZIN': 4,
    'SAKIT': 4,
    'CUTI': 4,
    'Belum Hadir': 5
  };

  const sortedTeam = useMemo(() => {
    return [...teamStatus].sort((a, b) => {
      let result = 0;
      switch (sortBy) {
        case 'checkIn':
          if (!a.checkInTime && !b.checkInTime) result = 0;
          else if (!a.checkInTime) result = 1;
          else if (!b.checkInTime) result = -1;
          else result = a.checkInTime.localeCompare(b.checkInTime);
          break;
        case 'checkOut':
          if (!a.checkOutTime && !b.checkOutTime) result = 0;
          else if (!a.checkOutTime) result = 1;
          else if (!b.checkOutTime) result = -1;
          else result = a.checkOutTime.localeCompare(b.checkOutTime);
          break;
        case 'status':
          const prioA = statusPriority[a.attendanceStatus] || 9;
          const prioB = statusPriority[b.attendanceStatus] || 9;
          result = prioA - prioB;
          if (result === 0) result = a.name.localeCompare(b.name);
          break;
        case 'name':
        default:
          result = a.name.localeCompare(b.name);
          break;
      }
      return sortOrder === 'asc' ? result : -result;
    });
  }, [teamStatus, sortBy, sortOrder]);

  const presentCount = useMemo(() => teamStatus.filter(member => ['HADIR', 'TEPAT_WAKTU', 'TERLAMBAT'].includes(member.attendanceStatus)).length, [teamStatus]);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'HADIR':
      case 'TEPAT_WAKTU':
        return { bg: 'bg-emerald-50 border-emerald-100', text: 'text-emerald-700', icon: <CheckCircle size={14} />, indicator: 'bg-emerald-500' };
      case 'TERLAMBAT':
        return { bg: 'bg-rose-50 border-rose-100', text: 'text-rose-700', icon: <Clock size={14} />, indicator: 'bg-rose-500' };
      case 'SAKIT':
      case 'IZIN':
      case 'CUTI':
        return { bg: 'bg-amber-50 border-amber-100', text: 'text-amber-700', icon: <Calendar size={14} />, indicator: 'bg-amber-500' };
      case 'Belum Hadir':
      default:
        return { bg: 'bg-slate-50 border-slate-100', text: 'text-slate-400', icon: <CircleDashed size={14} />, indicator: 'bg-slate-300' };
    }
  };

  const sortOptions: { id: SortCriteria; label: string }[] = [
    { id: 'status', label: 'Prioritas Status' },
    { id: 'checkIn', label: 'Jam Masuk' },
    { id: 'checkOut', label: 'Jam Pulang' },
    { id: 'name', label: 'Nama Pegawai' },
  ];

  const toggleSortOrder = () => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc');

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex justify-end lg:hidden mb-4">
        <Link to="/attendance" className="bg-blue-600 text-white px-6 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-xl shadow-blue-200 active:scale-95 transition-all">
          <Zap size={18} className="fill-yellow-400 text-yellow-400" /> Presensi Cepat
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white/70 backdrop-blur-xl p-10 lg:p-14 rounded-[3.5rem] shadow-sm relative overflow-hidden group border border-white/50">
          <div className="relative z-10">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div className="flex items-center gap-2 text-blue-600 font-black text-[10px] uppercase tracking-widest"><Sparkles size={16} /> <span>YPIB Smart Presence v2.5</span></div>
              <Link to="/attendance" className="hidden lg:flex bg-blue-600 text-white px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest items-center gap-2 shadow-lg shadow-blue-100 hover:-translate-y-1 transition-all active:scale-95">
                <Zap size={16} className="fill-yellow-400 text-yellow-400" /> Presensi Cepat
              </Link>
            </div>
            <h1 className="text-4xl lg:text-6xl font-black text-slate-900 tracking-tighter leading-tight">Halo, <br/><span className="text-blue-600">{safeUser.name.split(' ')[0]}!</span></h1>
            <p className="text-slate-600 mt-6 max-w-md font-bold text-sm leading-relaxed">Kelola kehadiran dan administrasi perizinan Anda secara digital melalui satu portal terpadu Fakultas Farmasi.</p>
            <div className="flex flex-wrap gap-4 mt-10">
              <Link to="/attendance" className="bg-slate-900 text-white px-8 py-5 rounded-3xl font-black text-[11px] uppercase tracking-widest hover:bg-black transition-all flex items-center gap-3 shadow-2xl shadow-slate-200"><Clock size={18} className="text-yellow-400" /> Dashboard Presensi</Link>
              <Link to="/leave" className="bg-white text-slate-700 px-8 py-5 rounded-3xl font-black text-[11px] uppercase tracking-widest border border-slate-200 hover:bg-slate-50 transition-all flex items-center gap-3">Ajukan Izin/Cuti</Link>
            </div>
          </div>
        </div>

        <div className="bg-blue-600 p-10 rounded-[3rem] shadow-xl text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 scale-150"><Activity size={100}/></div>
          <div className="relative z-10">
            <h4 className="font-black text-[10px] uppercase tracking-widest opacity-60 mb-8">Riwayat Terakhir</h4>
            {lastPresence ? (
              <div className="space-y-6">
                <p className="text-5xl font-black tracking-tighter">{lastPresence.time} <span className="text-lg opacity-40">WIB</span></p>
                <div className="flex items-center gap-3 bg-white/10 p-5 rounded-2xl border border-white/10 text-[10px] font-black uppercase tracking-widest backdrop-blur-sm">
                  <MapPin size={16} className="text-yellow-400" /> <span className="truncate">{lastPresence.location}</span>
                </div>
              </div>
            ) : (<div className="py-10 text-center opacity-40 italic text-xs font-black uppercase tracking-widest">Belum ada aktivitas</div>)}
          </div>
        </div>
      </div>

      <div className="bg-white p-8 lg:p-14 rounded-[3.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
         <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-10 gap-4">
            <h4 className="font-black text-slate-900 text-xs uppercase tracking-[0.3em] flex items-center gap-4"><Users size={20} className="text-blue-600" /> Kehadiran Tim Fakultas</h4>
            <div className="flex items-center gap-2">
              <div className="relative">
                <button onClick={() => setIsSortOpen(!isSortOpen)} className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-all active:scale-95">
                  <Filter size={14} />
                  <span>{sortOptions.find(o => o.id === sortBy)?.label}</span>
                  <ChevronDown size={14} className={`transition-transform duration-300 ${isSortOpen ? 'rotate-180' : ''}`} />
                </button>
                {isSortOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsSortOpen(false)}></div>
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-slate-100 p-2 z-50 animate-in fade-in zoom-in-95 duration-200">
                       {sortOptions.map(opt => (
                         <button key={opt.id} onClick={() => { setSortBy(opt.id); setIsSortOpen(false); }} className={`w-full text-left px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors ${sortBy === opt.id ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>
                           {opt.label}
                         </button>
                       ))}
                    </div>
                  </>
                )}
              </div>
              <button 
                onClick={toggleSortOrder} 
                className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all active:scale-90"
                title={sortOrder === 'asc' ? 'Urutkan Terkecil' : 'Urutkan Terbesar'}
              >
                {sortOrder === 'asc' ? <SortAsc size={18} /> : <SortDesc size={18} />}
              </button>
              <button onClick={loadAllData} disabled={isLoadingStatus} className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition-all active:scale-90" title="Refresh Data">
                <RefreshCw size={18} className={isLoadingStatus ? 'animate-spin' : ''}/>
              </button>
            </div>
         </div>

         {/* WEEKLY TREND CHART SECTION */}
         <div className="mb-12">
            <div className="flex items-center gap-3 mb-6 px-2">
               <TrendingUp size={18} className="text-emerald-500" />
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Tren Kehadiran Mingguan (%)</span>
            </div>
            <div className="h-64 w-full bg-slate-50/50 rounded-[2.5rem] p-6 border border-slate-100">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={attendanceTrend}>
                    <defs>
                      <linearGradient id="colorHadir" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorTelat" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 800}}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 800}}
                      unit="%"
                    />
                    <RechartsTooltip 
                      contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.05)', fontSize: '10px', fontWeight: 'bold'}}
                      itemStyle={{fontSize: '10px', fontWeight: 'bold'}}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="hadir" 
                      name="Tepat Waktu"
                      stroke="#10b981" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorHadir)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="telat" 
                      name="Terlambat"
                      stroke="#f43f5e" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorTelat)" 
                    />
                  </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>
         
         <div className="mb-6 flex items-center justify-between px-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{presentCount} Dari {teamStatus.length} Pegawai Tiba</span>
            <div className="flex gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
               <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div>
               <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-h-[500px] overflow-y-auto no-scrollbar pr-2 pb-6">
           {sortedTeam.map((member) => {
             const config = getStatusConfig(member.attendanceStatus);
             return (
               <div key={member.id} className="group flex flex-col p-6 rounded-[2.5rem] bg-slate-50/50 border border-transparent hover:border-blue-100 hover:bg-white hover:shadow-[0_20px_40px_rgba(0,0,0,0.05)] transition-all relative animate-in fade-in slide-in-from-bottom-2">
                 <div className="flex items-center gap-4">
                   <div className="relative">
                     <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center font-black text-blue-600 border-2 border-white shadow-sm overflow-hidden">
                       {member.photo_base64 ? <img src={member.photo_base64} className="w-full h-full object-cover" alt={member.name} /> : member.name[0]}
                     </div>
                     <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm ${config.indicator}`}></div>
                   </div>
                   <div className="flex-1 min-w-0">
                     <p className="font-black text-sm text-slate-900 truncate tracking-tight">{member.name}</p>
                     <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{member.department}</p>
                   </div>
                 </div>
                 <div className="mt-6 flex flex-col gap-2">
                   <div className={`flex items-center justify-between px-4 py-3 rounded-2xl border ${config.bg} ${config.text}`}>
                     <div className="flex items-center gap-2">
                       {config.icon}
                       <span className="text-[9px] font-black uppercase tracking-widest">{member.attendanceStatus}</span>
                     </div>
                     {member.checkInTime && <span className="text-[9px] font-black opacity-60">{member.checkInTime}</span>}
                   </div>
                   {member.checkOutTime && (
                     <div className="flex items-center justify-between px-4 py-2 rounded-2xl bg-blue-50/50 border border-blue-100 text-blue-600">
                       <div className="flex items-center gap-2">
                         <UserCheck size={12} />
                         <span className="text-[8px] font-black uppercase tracking-widest">PULANG</span>
                       </div>
                       <span className="text-[9px] font-black opacity-60">{member.checkOutTime}</span>
                     </div>
                   )}
                 </div>
               </div>
             );
           })}
         </div>
      </div>
      
      <div className="bg-white p-10 lg:p-14 rounded-[3.5rem] border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-10">
          <h4 className="font-black text-slate-900 text-xs uppercase tracking-[0.3em] flex items-center gap-4">
            <Megaphone size={20} className="text-blue-600" /> Warta Universitas Terkini
          </h4>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {announcements.length > 0 ? (
            announcements.slice(0, 4).map(ann => (
              <div key={ann.id} className="p-8 rounded-[2.5rem] border border-slate-100 bg-slate-50/50 hover:bg-white transition-all shadow-sm group">
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-4 py-1 rounded-xl text-[9px] font-black uppercase tracking-widest ${
                    ann.category === 'PENTING' ? 'bg-rose-100 text-rose-600' :
                    ann.category === 'AKADEMIK' ? 'bg-blue-100 text-blue-600' :
                    'bg-slate-200 text-slate-600'
                  }`}>{ann.category}</span>
                  <span className="text-[9px] font-bold text-slate-400">{ann.date}</span>
                </div>
                <h5 className="font-black text-slate-800 text-base mb-2 group-hover:text-blue-600 transition-colors">{ann.title}</h5>
                <p className="text-xs text-slate-500 font-medium leading-relaxed line-clamp-2">{ann.content}</p>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-20 opacity-30 italic font-black uppercase tracking-widest">Belum ada warta terbaru</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
