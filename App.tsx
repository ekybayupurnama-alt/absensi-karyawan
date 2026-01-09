
import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { 
  History, UserCircle, ShieldCheck, 
  MessageSquare, LogOut, BellRing, FileText, 
  Home, Scan, LayoutDashboard, Settings,
  Calendar, Award, AlertCircle
} from 'lucide-react';
import { User, UserRole, LeaveStatus } from './types';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import HistoryPage from './pages/History';
import Profile from './pages/Profile';
import AdminPanel from './pages/AdminPanel';
import AIChat from './pages/AIChat';
import Login from './pages/Login';
import LeaveRequest from './pages/LeaveRequest';
import CalendarPage from './pages/CalendarPage';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const initApp = () => {
      const session = localStorage.getItem('ypib_user_session');
      if (session) {
        try {
          const parsed = JSON.parse(session);
          if (parsed?.id) setCurrentUser(parsed);
        } catch (e) { 
          console.error("Sesi pengguna rusak, logout otomatis:", e);
          localStorage.removeItem('ypib_user_session');
        }
      }
      setIsInitialized(true);
    };
    initApp();
  }, []);

  // Update pending counts for badges
  useEffect(() => {
    const checkPending = () => {
      if (currentUser?.role === UserRole.ADMIN) {
        try {
          const attLogs = JSON.parse(localStorage.getItem('ypib_admin_attendance_logs') || '[]');
          const leaveReqs = JSON.parse(localStorage.getItem('ypib_all_leave_requests') || '[]');
          const total = attLogs.filter((l: any) => l.Status_Approval === 'PENDING').length + 
                        leaveReqs.filter((r: any) => r.status === 'PENDING').length;
          setPendingCount(total);
        } catch (e) {
          console.error("Gagal memuat data pending:", e);
          setPendingCount(0);
        }
      }
    };
    checkPending();
    const interval = setInterval(checkPending, 5000);
    return () => clearInterval(interval);
  }, [currentUser]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('ypib_user_session', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ypib_user_session');
  };

  const handleUpdateUser = (updatedUser: User) => {
    // Update active session
    setCurrentUser(updatedUser);
    localStorage.setItem('ypib_user_session', JSON.stringify(updatedUser));
    
    // CRITICAL FIX: Update the master user list for data persistence across logins
    try {
      const usersStr = localStorage.getItem('registered_users');
      const users = usersStr ? JSON.parse(usersStr) : [];
      const updatedUsers = users.map((u: any) => {
        if (u.data && u.data.id === updatedUser.id) {
          return { ...u, data: updatedUser };
        }
        return u;
      });
      localStorage.setItem('registered_users', JSON.stringify(updatedUsers));
    } catch(e) {
      console.error("Gagal memperbarui daftar pengguna utama:", e);
    }
  };

  if (!isInitialized) return (
    <div className="h-screen flex flex-col items-center justify-center bg-white">
      <div className="w-16 h-16 border-4 border-blue-600 border-t-yellow-400 rounded-full animate-spin"></div>
    </div>
  );

  if (!currentUser) return <Login onLogin={handleLogin} />;

  return (
    <HashRouter>
      <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-[#f8fafc]">
        
        {/* DESKTOP SIDEBAR */}
        <aside className="hidden lg:flex flex-col w-72 bg-white border-r border-slate-100 p-8 print:hidden">
          <div className="flex items-center gap-4 mb-12">
            <div className="p-2.5 bg-blue-600 rounded-2xl shadow-lg shadow-blue-200">
              <img src="https://iili.io/f5dXVCF.png" className="w-8 h-8" alt="YPIB" />
            </div>
            <h1 className="text-base font-black text-slate-900 leading-tight">
              ABSENSI KARYAWAN<br/>
              <span className="text-blue-600 italic text-xs">FAKULTAS FARMASI</span>
            </h1>
          </div>

          <nav className="flex-1 space-y-2">
            <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-4 mb-4">Navigasi Utama</p>
            <DesktopNavItem to="/" icon={<Home size={20}/>} label="Beranda" />
            <DesktopNavItem to="/attendance" icon={<Scan size={20}/>} label="Presensi" />
            <DesktopNavItem to="/calendar" icon={<Calendar size={20}/>} label="Kalender" />
            <DesktopNavItem to="/leave" icon={<FileText size={20}/>} label="Izin & Cuti" />
            <DesktopNavItem to="/history" icon={<History size={20}/>} label="Riwayat" />
            <DesktopNavItem to="/chat" icon={<MessageSquare size={20}/>} label="AI Support" />
            <DesktopNavItem to="/profile" icon={<UserCircle size={20}/>} label="Profil Saya" />
            
            {currentUser.role === UserRole.ADMIN && (
              <div className="pt-8 mt-8 border-t border-slate-50">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest ml-4 mb-4">Administrator</p>
                <DesktopNavItem to="/admin" icon={<ShieldCheck size={20}/>} label="Admin Panel" badge={pendingCount > 0 ? pendingCount : undefined} />
              </div>
            )}
          </nav>

          <button onClick={handleLogout} className="mt-auto flex items-center gap-4 px-6 py-4 rounded-2xl text-rose-500 font-bold text-sm hover:bg-rose-50 transition-all">
            <LogOut size={20} /> Logout
          </button>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 flex flex-col overflow-hidden relative">
          <header className="h-20 lg:h-24 px-6 lg:px-12 flex items-center justify-between bg-white/70 backdrop-blur-2xl border-b border-slate-100 z-[60] sticky top-0 print:hidden">
            <div className="flex items-center gap-3">
              <div className="lg:hidden p-2 bg-blue-600 rounded-xl shadow-lg shadow-blue-200 shrink-0">
                 <img src="https://iili.io/f5dXVCF.png" className="w-6 h-6" alt="Y" />
              </div>
              <div className="flex flex-col">
                <h2 className="font-black text-slate-900 tracking-tight text-[10px] lg:text-sm uppercase leading-tight">
                  ABSENSI KARYAWAN<br/>
                  <span className="text-slate-500 text-[8px] lg:text-[10px]">FAKULTAS FARMASI</span><br/>
                  <span className="text-blue-600">UNIVERSITAS YPIB MAJALENGKA</span>
                </h2>
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest mt-1 hidden md:block">User: {currentUser.name} ({currentUser.id})</span>
              </div>
            </div>
            <div className="flex items-center gap-2 lg:gap-5">
              <button className={`relative p-2.5 text-slate-500 hover:text-blue-600 transition-colors bg-slate-50 rounded-xl lg:bg-transparent ${pendingCount > 0 ? 'text-amber-600' : ''}`}>
                <BellRing size={18} className={pendingCount > 0 ? 'animate-pulse' : ''} />
                {pendingCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white animate-ping"></span>}
                {pendingCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>}
              </button>
              <Link to="/profile" className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl border-2 border-white shadow-md overflow-hidden bg-slate-200">
                <img src={currentUser.photo_base64 || `https://picsum.photos/seed/${currentUser.id}/100/100`} className="w-full h-full object-cover" alt="User" />
              </Link>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-12 pb-32 lg:pb-12 bg-dynamic-mesh bg-fixed overflow-x-hidden print:bg-white print:p-0">
            <div className="max-w-7xl mx-auto">
              <Routes>
                <Route path="/" element={<Dashboard user={currentUser} />} />
                <Route path="/attendance" element={<Attendance user={currentUser} />} />
                <Route path="/calendar" element={<CalendarPage user={currentUser} />} />
                <Route path="/leave" element={<LeaveRequest user={currentUser} />} />
                <Route path="/history" element={<HistoryPage user={currentUser} />} />
                <Route path="/chat" element={<AIChat />} />
                <Route path="/profile" element={<Profile user={currentUser} onUpdateUser={handleUpdateUser} />} />
                {currentUser.role === UserRole.ADMIN && <Route path="/admin" element={<AdminPanel />} />}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </div>

          {/* ENHANCED SMART DOCK (MOBILE) */}
          <nav className="lg:hidden fixed bottom-4 inset-x-4 h-20 bg-white/95 backdrop-blur-3xl border border-white/40 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.15)] flex items-center justify-around px-4 z-[70] transition-all duration-500 print:hidden">
            <MobileNavItem to="/" icon={<Home size={22}/>} label="Home" />
            <MobileNavItem to="/calendar" icon={<Calendar size={22}/>} label="Cal" />
            
            <div className="relative -mt-12">
               <div className="absolute inset-0 bg-blue-400/30 rounded-full blur-xl scale-125 animate-pulse"></div>
               <Link to="/attendance" className="relative w-16 h-16 bg-gradient-to-br from-blue-600 to-blue-800 rounded-full flex items-center justify-center text-white shadow-[0_10px_30px_rgba(37,99,235,0.4)] border-[5px] border-white active:scale-90 transition-all">
                  <Scan size={24} />
               </Link>
            </div>

            <MobileNavItem to="/chat" icon={<MessageSquare size={22}/>} label="AI" />
            {currentUser.role === UserRole.ADMIN ? (
              <MobileNavItem to="/admin" icon={<ShieldCheck size={22} className={pendingCount > 0 ? 'animate-pulse text-amber-600' : ''}/>} label="HRD" badge={pendingCount > 0 ? pendingCount : undefined} />
            ) : (
              <MobileNavItem to="/profile" icon={<UserCircle size={22}/>} label="Me" />
            )}
          </nav>
        </main>
      </div>
    </HashRouter>
  );
};

const DesktopNavItem = ({ to, icon, label, badge }: any) => {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`flex items-center justify-between px-6 py-4 rounded-2xl transition-all duration-300 ${active ? 'bg-blue-600 text-white shadow-xl shadow-blue-100 translate-x-1' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-900'}`}>
      <div className="flex items-center gap-4">
        {icon}
        <span className="text-sm font-bold">{label}</span>
      </div>
      {badge && <span className="bg-rose-500 text-white text-[9px] font-black px-2 py-1 rounded-lg animate-pulse">{badge}</span>}
    </Link>
  );
};

const MobileNavItem = ({ to, icon, label, badge }: any) => {
  const location = useLocation();
  const active = location.pathname === to;
  return (
    <Link to={to} className={`relative flex flex-col items-center gap-1.5 transition-all duration-500 ${active ? 'text-blue-600 scale-110' : 'text-slate-400'}`}>
      <div className={`p-2 rounded-xl transition-all duration-500 ${active ? 'bg-blue-50/50 shadow-inner' : ''}`}>
        {icon}
      </div>
      <span className={`text-[8px] font-black uppercase tracking-widest transition-all ${active ? 'opacity-100' : 'opacity-40'}`}>{label}</span>
      {badge && <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[8px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-white shadow-sm animate-bounce">{badge}</span>}
      {active && <div className="absolute -bottom-1 w-1 h-1 bg-blue-600 rounded-full"></div>}
    </Link>
  );
};

export default App;
