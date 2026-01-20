
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Activity, BadgeCheck, Megaphone, Clock, MapPin, Users, RefreshCw,
  CheckCircle, Calendar, Zap, TrendingUp, Sparkles, ChevronRight,
  ArrowUpRight, AlertCircle, Info
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer 
} from 'recharts';
import { User, Announcement, AttendanceRecord, UserRole } from '../types';
import { Link } from 'react-router-dom';

const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
  <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
    <div className="flex justify-between items-start mb-6">
      <div className={`p-4 rounded-2xl ${color} text-white shadow-lg`}>
        <Icon size={24} />
      </div>
      {trend && (
        <div className="flex items-center gap-1 text-emerald-500 font-black text-[10px] uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full">
          <ArrowUpRight size={12} /> {trend}
        </div>
      )}
    </div>
    <h3 className="text-3xl font-black text-slate-900 tracking-tighter mb-1">{value}</h3>
    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{title}</p>
  </div>
);

const Dashboard: React.FC<{ user: User }> = ({ user }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [lastPresence, setLastPresence] = useState<AttendanceRecord | null>(null);
  const [teamStatus, setTeamStatus] = useState<any[]>([]);
  const [attendanceTrend, setAttendanceTrend] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(() => {
    setIsLoading(true);
    try {
      const logs = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
      const users = JSON.parse(localStorage.getItem('registered_users') || '[]');
      const anns = JSON.parse(localStorage.getItem('ypib_announcements') || '[]');
      
      const today = new Date().toISOString().split('T')[0];
      const myLogs = logs.filter((l: any) => l.userId === user.id);
      
      setLastPresence(myLogs.sort((a:any, b:any) => b.id.localeCompare(a.id))[0] || null);
      setAnnouncements(anns);
      
      // Generate Trend (Last 7 days)
      const trend = Array.from({length: 7}, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        const dateStr = d.toISOString().split('T')[0];
        const dayLogs = logs.filter((l: any) => l.date === dateStr && l.type === 'MASUK');
        return {
          name: d.toLocaleDateString('id-ID', { weekday: 'short' }),
          hadir: dayLogs.length
        };
      });
      setAttendanceTrend(trend);

      // Team status summary
      const statuses = users.map((u: any) => {
        const todayLog = logs.find((l: any) => l.userId === u.data?.id && l.date === today && l.type === 'MASUK');
        return {
          name: u.data?.name || 'Karyawan',
          status: todayLog ? todayLog.status : 'Belum Hadir',
          time: todayLog ? todayLog.time : '-'
        };
      });
      setTeamStatus(statuses.slice(0, 5));

    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  }, [user.id]);

  useEffect(() => { loadData(); }, [loadData]);

  return (
    <div className="space-y-10 animate-slide-up pb-20">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Welcome Card */}
        <div className="flex-1 bg-white p-10 lg:p-14 rounded-[3.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-10 opacity-5 text-blue-600 scale-150"><Sparkles size={200}/></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 text-blue-600 font-black text-[10px] uppercase tracking-widest mb-6">
              <BadgeCheck size={18}/> <span>Verified Identity • v2.6.0</span>
            </div>
            <h1 className="text-5xl lg:text-6xl font-black text-slate-900 tracking-tighter leading-tight mb-8">
              Selamat Datang,<br/><span className="text-blue-600">{user.name.split(' ')[0]}!</span>
            </h1>
            <div className="flex flex-wrap gap-4">
              <Link to="/attendance" className="bg-slate-900 text-white px-8 py-4.5 rounded-2xl font-black text-[11px] uppercase tracking-widest hover:bg-black transition-all shadow-xl shadow-slate-200">Presensi Sekarang</Link>
              <Link to="/leave" className="bg-white text-slate-700 px-8 py-4.5 rounded-2xl font-black text-[11px] uppercase tracking-widest border border-slate-200 hover:bg-slate-50 transition-all">Ajukan Cuti</Link>
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className="w-full lg:w-96 bg-blue-600 p-10 rounded-[3.5rem] text-white shadow-2xl relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -top-10 -right-10 opacity-10 rotate-12 scale-150"><Clock size={180}/></div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60 mb-8">Sesi Terakhir</p>
            {lastPresence ? (
              <div className="space-y-4">
                <p className="text-5xl font-black tracking-tighter">{lastPresence.time}</p>
                <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest bg-white/10 p-3 rounded-xl border border-white/10">
                  <MapPin size={14} className="text-yellow-400"/> {lastPresence.location}
                </div>
              </div>
            ) : (
              <p className="text-sm font-bold opacity-40">Belum ada aktivitas hari ini.</p>
            )}
          </div>
          <Link to="/history" className="mt-10 flex items-center justify-between text-[10px] font-black uppercase tracking-widest bg-white text-blue-600 px-6 py-4 rounded-2xl hover:scale-105 transition-all">
            Lihat Riwayat <ChevronRight size={16}/>
          </Link>
        </div>
      </div>

      {/* Grid Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Kehadiran" value="98%" icon={TrendingUp} color="bg-blue-600" trend="+2.4%" />
        <StatCard title="Total Izin" value="2 Hari" icon={Calendar} color="bg-indigo-600" />
        <StatCard title="Skor Kinerja" value="A+" icon={Zap} color="bg-emerald-600" />
        <StatCard title="Status Akun" value="Aktif" icon={BadgeCheck} color="bg-slate-900" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Trend Graph */}
        <div className="lg:col-span-8 bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
          <h4 className="font-black text-slate-900 text-[11px] uppercase tracking-[0.3em] mb-10 flex items-center gap-3">
            <Activity size={20} className="text-blue-600" /> Grafik Kehadiran Mingguan
          </h4>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={attendanceTrend}>
                <defs>
                  <linearGradient id="colorHadir" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1e40af" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#1e40af" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.1} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#94a3b8'}} />
                <RechartsTooltip contentStyle={{borderRadius: '20px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)'}} />
                <Area type="monotone" dataKey="hadir" stroke="#1e40af" strokeWidth={4} fillOpacity={1} fill="url(#colorHadir)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Info Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm">
            <h4 className="font-black text-slate-900 text-[11px] uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
              <Megaphone size={20} className="text-blue-600" /> Warta Kampus
            </h4>
            <div className="space-y-6">
              {announcements.length > 0 ? announcements.slice(0,3).map(ann => (
                <div key={ann.id} className="pb-6 border-b border-slate-50 last:border-0">
                  <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{ann.category}</span>
                  <h5 className="font-bold text-sm text-slate-800 mt-1 line-clamp-1">{ann.title}</h5>
                  <p className="text-[11px] text-slate-400 mt-1">{ann.date}</p>
                </div>
              )) : (
                <div className="py-10 text-center opacity-30 italic text-[10px] uppercase font-black tracking-widest">Tidak ada berita.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
