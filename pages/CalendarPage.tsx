
import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, 
  Info, MapPin, Sparkles, X, BadgeCheck, 
  AlertCircle, Briefcase, FileText, Gift, Clock
} from 'lucide-react';
import { User, LeaveRequestData, LeaveStatus, Holiday } from '../types';
import { Link } from 'react-router-dom';

const YPIB_HOLIDAYS: Holiday[] = [
  { id: '1', date: '2024-12-25', title: 'Hari Raya Natal', type: 'NASIONAL' },
  { id: '2', date: '2025-01-01', title: 'Tahun Baru 2025', type: 'NASIONAL' },
  { id: '3', date: '2025-01-27', title: 'Isra Mi\'raj', type: 'NASIONAL' },
  { id: '4', date: '2025-01-29', title: 'Tahun Baru Imlek', type: 'NASIONAL' },
  { id: '5', date: '2025-03-29', title: 'Hari Raya Nyepi', type: 'NASIONAL' },
  { id: '6', date: '2025-03-31', title: 'Idul Fitri 1446 H', type: 'NASIONAL' },
  { id: '7', date: '2025-04-01', title: 'Cuti Bersama Idul Fitri', type: 'NASIONAL' },
  { id: '8', date: '2025-05-12', title: 'Hari Raya Waisak', type: 'NASIONAL' },
  { id: '9', date: '2025-08-17', title: 'HUT RI ke-80', type: 'NASIONAL' },
  { id: 'h1', date: '2024-12-20', title: 'Dies Natalis YPIB', type: 'AKADEMIK' },
  { id: 'h2', date: '2025-02-15', title: 'Awal Semester Genap', type: 'AKADEMIK' },
  { id: 'h3', date: '2025-07-20', title: 'Wisuda Gelombang I', type: 'AKADEMIK' },
];

const CalendarPage: React.FC<{ user: User }> = ({ user }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(new Date().toISOString().split('T')[0]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestData[]>([]);
  
  // Tooltip state
  const [hoveredEvents, setHoveredEvents] = useState<any[] | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{x: number, y: number} | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('ypib_all_leave_requests');
    if (stored) {
      setLeaveRequests(JSON.parse(stored).filter((r: LeaveRequestData) => r.userId === user.id));
    }
  }, [user.id]);

  const monthData = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const days = [];
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      days.push({ day: prevMonthDays - i, currentMonth: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({ day: i, currentMonth: true });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ day: i, currentMonth: false });
    }
    return days;
  }, [currentDate]);

  const getEventsForDate = (day: number, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return [];
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    const events: any[] = [];
    const holiday = YPIB_HOLIDAYS.find(h => h.date === dateStr);
    if (holiday) events.push({ ...holiday, category: 'holiday' });
    
    const leaves = leaveRequests.filter(r => {
      const start = new Date(r.startDate);
      const end = new Date(r.endDate);
      const current = new Date(dateStr);
      return current >= start && current <= end;
    });
    leaves.forEach(l => events.push({ ...l, category: 'leave' }));
    
    return events;
  };

  const selectedEvents = useMemo(() => {
    if (!selectedDate) return [];
    const [y, m, d] = selectedDate.split('-').map(Number);
    return getEventsForDate(d, true);
  }, [selectedDate, leaveRequests]);

  const changeMonth = (offset: number) => {
    const next = new Date(currentDate.getFullYear(), currentDate.getMonth() + offset, 1);
    setCurrentDate(next);
  };

  const handleMouseEnter = (e: React.MouseEvent, events: any[]) => {
    if (events.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredEvents(events);
    setTooltipPos({ x: rect.left + rect.width / 2, y: rect.top });
  };

  const handleMouseLeave = () => {
    setHoveredEvents(null);
    setTooltipPos(null);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-700 relative pb-20">
      <Link to="/" className="absolute -top-4 -right-4 lg:right-0 w-12 h-12 bg-white rounded-full border border-slate-200 shadow-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-all z-50">
         <X size={24} />
      </Link>

      {/* Tooltip implementation */}
      {hoveredEvents && tooltipPos && (
        <div 
          className="fixed z-[300] -translate-x-1/2 -translate-y-full pointer-events-none animate-in fade-in zoom-in-95 duration-200"
          style={{ left: tooltipPos.x, top: tooltipPos.y - 12 }}
        >
          <div className="bg-slate-900/95 backdrop-blur-xl text-white p-5 rounded-[1.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] border border-white/10 min-w-[200px] max-w-[280px]">
             <div className="space-y-4">
                {hoveredEvents.map((ev, i) => (
                  <div key={i} className={`pb-3 ${i < hoveredEvents.length - 1 ? 'border-b border-white/10' : ''}`}>
                    <div className="flex items-center gap-2 mb-1.5">
                       <div className={`w-1.5 h-1.5 rounded-full ${ev.category === 'holiday' ? 'bg-rose-500' : 'bg-blue-400'}`}></div>
                       <span className="text-[8px] font-black uppercase tracking-widest opacity-60">
                          {ev.category === 'holiday' ? (ev.type === 'NASIONAL' ? 'Libur Nasional' : 'Akademik') : 'Cuti Pegawai'}
                       </span>
                    </div>
                    <h6 className="text-[11px] font-bold leading-tight">{ev.title || ev.type}</h6>
                    {ev.startDate && (
                      <p className="text-[8px] font-black opacity-40 uppercase tracking-widest mt-1">
                        {ev.startDate} s.d {ev.endDate}
                      </p>
                    )}
                  </div>
                ))}
             </div>
          </div>
          <div className="w-3 h-3 bg-slate-900 rotate-45 mx-auto -mt-1.5 border-r border-b border-white/10"></div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 px-4">
        <div>
           <div className="flex items-center gap-3 text-blue-600 font-black text-[10px] uppercase tracking-widest mb-2">
              <Sparkles size={16} /> <span>Smart Calendar</span>
           </div>
           <h2 className="text-3xl font-black text-slate-900 tracking-tight">Agenda Universitas</h2>
           <p className="text-xs text-slate-500 font-medium italic mt-1">Hari libur & jadwal cuti terintegrasi</p>
        </div>
        
        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl shadow-sm border border-slate-100">
          <button onClick={() => changeMonth(-1)} className="p-2.5 hover:bg-slate-50 rounded-xl transition-all"><ChevronLeft size={20}/></button>
          <div className="px-4 text-sm font-black text-slate-800 min-w-32 text-center uppercase tracking-widest">
            {currentDate.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
          </div>
          <button onClick={() => changeMonth(1)} className="p-2.5 hover:bg-slate-50 rounded-xl transition-all"><ChevronRight size={20}/></button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 bg-white p-6 md:p-10 rounded-[3rem] border border-slate-200 shadow-xl overflow-hidden">
           <div className="grid grid-cols-7 gap-1 md:gap-4 mb-6">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(d => (
                <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase tracking-widest py-2">{d}</div>
              ))}
           </div>
           
           <div className="grid grid-cols-7 gap-1 md:gap-4">
              {monthData.map((d, i) => {
                const events = getEventsForDate(d.day, d.currentMonth);
                const isSelected = selectedDate === `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}` && d.currentMonth;
                const isToday = new Date().toDateString() === new Date(currentDate.getFullYear(), currentDate.getMonth(), d.day).toDateString() && d.currentMonth;

                return (
                  <button 
                    key={i} 
                    onClick={() => d.currentMonth && setSelectedDate(`${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`)}
                    onMouseEnter={(e) => d.currentMonth && handleMouseEnter(e, events)}
                    onMouseLeave={handleMouseLeave}
                    className={`aspect-square relative flex flex-col items-center justify-center rounded-2xl md:rounded-3xl transition-all group ${
                      !d.currentMonth ? 'opacity-10 cursor-default' : 'hover:scale-105 active:scale-95'
                    } ${isSelected ? 'bg-slate-900 text-white shadow-2xl z-10' : 'bg-slate-50 text-slate-600 hover:bg-white hover:shadow-lg'}`}
                  >
                    <span className={`text-sm font-black tabular-nums ${isToday && !isSelected ? 'text-blue-600 underline decoration-2 underline-offset-4' : ''}`}>{d.day}</span>
                    <div className="flex gap-1 mt-1.5 absolute bottom-3">
                       {events.map((e, idx) => (
                         <div key={idx} className={`w-1.5 h-1.5 rounded-full ${
                           e.category === 'holiday' ? 'bg-rose-500' : 
                           e.status === LeaveStatus.APPROVED ? 'bg-blue-400' : 'bg-amber-400'
                         }`}></div>
                       ))}
                    </div>
                  </button>
                );
              })}
           </div>

           <div className="mt-10 pt-10 border-t border-slate-100 flex flex-wrap gap-6">
              <LegendItem color="bg-rose-500" label="Hari Libur" />
              <LegendItem color="bg-blue-400" label="Cuti Disetujui" />
              <LegendItem color="bg-amber-400" label="Cuti Pending" />
           </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
           <div className="bg-white p-8 rounded-[3rem] border border-slate-200 shadow-sm min-h-64 flex flex-col">
              <h3 className="font-black text-slate-900 text-[10px] uppercase tracking-[0.3em] mb-8 flex items-center gap-3">
                <Info size={16} className="text-blue-600" /> Detail Tanggal
              </h3>
              
              <div className="flex-1 space-y-4">
                 {selectedDate ? (
                   <>
                     <div className="mb-8">
                        <p className="text-2xl font-black text-slate-900 leading-tight">
                           {new Date(selectedDate).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })}
                        </p>
                     </div>

                     {selectedEvents.length > 0 ? selectedEvents.map((ev, i) => (
                        <div key={i} className={`p-6 rounded-[2rem] border transition-all ${
                          ev.category === 'holiday' ? 'bg-rose-50 border-rose-100' : 'bg-blue-50 border-blue-100'
                        }`}>
                           <div className="flex items-center gap-3 mb-2">
                              {ev.category === 'holiday' ? <Gift className="text-rose-500" size={18} /> : <Briefcase className="text-blue-600" size={18} />}
                              <span className={`text-[9px] font-black uppercase tracking-widest ${ev.category === 'holiday' ? 'text-rose-600' : 'text-blue-600'}`}>
                                 {ev.type === 'NASIONAL' ? 'Libur Nasional' : ev.type === 'AKADEMIK' ? 'Kalender Akademik' : 'Cuti Pegawai'}
                              </span>
                           </div>
                           <h5 className="font-black text-slate-900 text-sm">{ev.title || ev.type}</h5>
                           {ev.reason && <p className="text-[11px] text-slate-500 mt-2 font-medium italic">"{ev.reason}"</p>}
                        </div>
                     )) : (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-10">
                           <CalendarIcon size={48} className="mb-4" />
                           <p className="text-xs font-black uppercase tracking-widest">Tidak ada agenda</p>
                        </div>
                     )}
                   </>
                 ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-30">
                       <p className="text-xs font-black uppercase tracking-widest">Pilih tanggal di kalender</p>
                    </div>
                 )}
              </div>
              
              {selectedEvents.length === 0 && selectedDate && (
                <Link to="/attendance" className="mt-8 bg-slate-900 text-white w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 hover:bg-black transition-all">
                   <Clock size={16} className="text-yellow-400" /> Presensi Hari Ini
                </Link>
              )}
           </div>

           <div className="bg-blue-600 p-8 rounded-[3rem] text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 rotate-12 group-hover:rotate-45 transition-transform duration-1000">
                 <BadgeCheck size={120} />
              </div>
              <h4 className="font-black text-[11px] uppercase tracking-[0.2em] mb-4 opacity-70">Tips Akademik</h4>
              <p className="text-xs font-bold leading-relaxed relative z-10">
                Gunakan kalender ini untuk merencanakan cuti jauh hari sebelum masa UTS/UAS agar koordinasi unit kerja tetap optimal.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
};

const LegendItem = ({ color, label }: any) => (
  <div className="flex items-center gap-2.5">
    <div className={`w-3 h-3 rounded-full ${color} shadow-sm`}></div>
    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</span>
  </div>
);

export default CalendarPage;
