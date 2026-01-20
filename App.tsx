
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { 
  History as HistoryIcon, UserCircle, ShieldCheck, 
  MessageSquare, LogOut, FileText, 
  Home, Scan, Calendar
} from 'lucide-react';
import { User, UserRole } from './types';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import HistoryPage from './pages/History';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import AIChat from './pages/AIChat';
import Login from './pages/Login';
import LeaveRequest from './pages/LeaveRequest';
import CalendarPage from './pages/CalendarPage';
import { apiService } from './services/api';

const NavItem = ({ to, icon, label, badge }: any) => {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center justify-between px-6 py-4 rounded-2xl transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-400 hover:bg-slate-50'}`}>
      <div className="flex items-center gap-4">
        {React.cloneElement(icon, { size: 20, className: active ? 'text-white' : 'text-slate-400' })}
        <span className="text-[11px] font-black uppercase tracking-widest">{label}</span>
      </div>
      {badge && <span className="bg-rose-500 text-white text-[9px] font-black px-2 py-1 rounded-lg">{badge}</span>}
    </Link>
  );
};

const MobileNavItem = ({ to, icon, label }: any) => {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`flex flex-col items-center justify-center w-16 py-2 transition-all ${active ? 'text-blue-600' : 'text-slate-400'}`}>
      <div className={`p-1.5 rounded-xl transition-all ${active ? 'bg-blue-50 scale-110 shadow-sm' : ''}`}>{icon}</div>
      <span className="text-[8px] font-black uppercase mt-1 tracking-tighter">{label}</span>
    </Link>
  );
};

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await apiService.getAllData();
      if (res && res.status === "SUCCESS") {
        localStorage.setItem('registered_users', JSON.stringify(res.data.users || []));
        localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify(res.data.attendance || []));
        localStorage.setItem('ypib_all_leave_requests', JSON.stringify(res.data.leaveRequests || []));
        localStorage.setItem('ypib_announcements', JSON.stringify(res.data.announcements || []));
      }
    } catch (e) { console.error("Sync Error", e); }
  }, []);

  useEffect(() => {
    const session = localStorage.getItem('ypib_user_session');
    if (session) {
      try {
        const parsed = JSON.parse(session);
        if (parsed?.id) setCurrentUser(parsed);
      } catch (e) { localStorage.removeItem('ypib_user_session'); }
    }
    setIsInitialized(true);
    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('ypib_user_session', JSON.stringify(user));
    fetchData();
  };

  const handleLogout = () => {
    if (window.confirm("Keluar dari sistem?")) {
      setCurrentUser(null);
      localStorage.removeItem('ypib_user_session');
    }
  };

  if (!isInitialized) return (
    <div className="h-screen flex items-center justify-center bg-slate-50 flex-col gap-6">
        <div className="w-20 h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center shadow-2xl animate-pulse">
            <img src="https://iili.io/f5dXVCF.png" className="w-10 h-10" alt="YPIB" />
        </div>
        <p className="font-black uppercase text-[10px] tracking-[0.3em] text-slate-400">YPIB Core Engine Loading...</p>
    </div>
  );
  
  if (!currentUser) return <Login onLogin={handleLogin} />;

  return (
    <HashRouter>
      <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-slate-50">
        <aside className="hidden lg:flex flex-col w-72 bg-white border-r p-10 shrink-0">
          <div className="flex items-center gap-4 mb-16">
            <div className="p-2.5 bg-blue-600 rounded-2xl shadow-xl shadow-blue-200">
                <img src="https://iili.io/f5dXVCF.png" className="w-8 h-8" alt="Logo" />
            </div>
            <h1 className="text-sm font-black tracking-tight text-slate-800">YPIB CORE</h1>
          </div>
          <nav className="flex-1 space-y-2">
            <NavItem to="/" icon={<Home />} label="Dashboard" />
            <NavItem to="/attendance" icon={<Scan />} label="Presensi" />
            <NavItem to="/leave" icon={<FileText />} label="Izin & Cuti" />
            <NavItem to="/calendar" icon={<Calendar />} label="Kalender" />
            <NavItem to="/history" icon={<HistoryIcon />} label="Riwayat" />
            <NavItem to="/chat" icon={<MessageSquare />} label="Asisten AI" />
            {currentUser.role === UserRole.ADMIN && <NavItem to="/admin" icon={<ShieldCheck />} label="Admin Portal" />}
          </nav>
          <button onClick={handleLogout} className="mt-10 flex items-center gap-4 px-6 py-4 rounded-2xl text-rose-500 font-black text-xs uppercase hover:bg-rose-50 transition-all">
            <LogOut size={18}/> Logout
          </button>
        </aside>

        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-2xl border-t z-[100] px-4 py-2 flex justify-between items-center pb-safe shadow-[0_-10px_20px_rgba(0,0,0,0.05)]">
          <MobileNavItem to="/" icon={<Home size={22}/>} label="Beranda" />
          <MobileNavItem to="/attendance" icon={<Scan size={22}/>} label="Presensi" />
          <MobileNavItem to="/leave" icon={<FileText size={22}/>} label="Izin" />
          <MobileNavItem to="/history" icon={<HistoryIcon size={22}/>} label="Riwayat" />
          <MobileNavItem to="/profile" icon={<UserCircle size={22}/>} label="Profil" />
        </nav>

        <main className="flex-1 flex flex-col overflow-hidden">
          <header className="h-20 lg:h-24 px-8 lg:px-14 flex items-center justify-between bg-white/80 backdrop-blur-md border-b z-50">
             <h2 className="font-black text-[10px] lg:text-xs uppercase tracking-[0.3em] text-blue-600">Universitas YPIB Majalengka</h2>
             <Link to="/profile" className="flex items-center gap-4 group">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] font-black text-slate-900 leading-tight uppercase group-hover:text-blue-600 transition-colors">{currentUser.name}</p>
                  <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{currentUser.department}</p>
                </div>
                <div className="w-12 h-12 rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-slate-100 group-hover:scale-105 transition-all">
                    <img src={currentUser.photo_base64 || `https://picsum.photos/seed/${currentUser.id}/100/100`} className="w-full h-full object-cover" alt="Profile" />
                </div>
             </Link>
          </header>
          
          <div className="flex-1 overflow-y-auto p-6 md:p-12 lg:p-16 pb-32 lg:pb-16 bg-dynamic-mesh no-scrollbar">
            <div className="max-w-7xl mx-auto">
              <Routes>
                <Route path="/" element={<Dashboard user={currentUser} />} />
                <Route path="/attendance" element={<Attendance user={currentUser} />} />
                <Route path="/calendar" element={<CalendarPage user={currentUser} />} />
                <Route path="/leave" element={<LeaveRequest user={currentUser} />} />
                <Route path="/history" element={<HistoryPage user={currentUser} />} />
                <Route path="/chat" element={<AIChat />} />
                <Route path="/profile" element={<Profile user={currentUser} onUpdateUser={u => { setCurrentUser(u); localStorage.setItem('ypib_user_session', JSON.stringify(u)); }} onLogout={handleLogout} />} />
                {currentUser.role === UserRole.ADMIN && <Route path="/admin" element={<AdminPanel onLogout={handleLogout}/>} />}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>
        </main>
      </div>
    </HashRouter>
  );
};

export default App;
