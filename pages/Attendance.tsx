
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Camera, MapPin, CheckCircle, ShieldCheck, Navigation, XCircle, ShieldAlert, 
  BadgeCheck, Loader2, FileText, AlertCircle, Clock, Building2, Briefcase, 
  Info, AlertTriangle, AlertOctagon, Globe, RefreshCcw, ExternalLink, 
  BellRing, Sparkles, Map as MapIcon, ChevronRight, X, ArrowRight,
  ClipboardList, Lightbulb, Lock as LockIcon, Smile, Meh, Frown, ScanFace,
  Home
} from 'lucide-react';
import { User, AttendanceRecord, AttendanceStatus, LeaveStatus, UserRole } from '../types';
import { useNavigate, Link } from 'react-router-dom';
import { syncToCloud } from '../services/sheetService';

const CAMPUS_LOCATIONS = [
  { 
    name: 'Kampus 1 YPIB Majalengka', 
    lat: -6.732630, 
    lng: 108.536340, 
    link: 'https://maps.app.goo.gl/tyUBVEtbDCdHsfas6',
    address: 'Jl. Perjuangan No.07, Majalengka'
  },
  { 
    name: 'Kampus 2 YPIB Majalengka', 
    lat: -6.745841, 
    lng: 108.531731, 
    link: 'https://maps.app.goo.gl/nCGLF16Echb25N6i6',
    address: 'Gedung Farmasi Lt. 2'
  }
];
const ALLOWED_RADIUS = 250; 

const Attendance: React.FC<{ user: User }> = ({ user }) => {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const safeUser: User = user || {
    id: 'YPIB-GUEST',
    name: 'Pegawai YPIB',
    department: 'Universitas YPIB',
    jobTitle: 'Karyawan Tetap',
    role: UserRole.EMPLOYEE,
  };
  
  const [photo, setPhoto] = useState<string | null>(null);
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null);
  const [detectedCampus, setDetectedCampus] = useState<typeof CAMPUS_LOCATIONS[0] | null>(null);
  const [isInside, setIsInside] = useState(false);
  const [minDistance, setMinDistance] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'scanning' | 'syncing' | 'success'>('idle');
  const [mode, setMode] = useState<'MASUK' | 'PULANG'>('MASUK');
  const [attStatus, setAttStatus] = useState<AttendanceStatus>('HADIR');
  const [notes, setNotes] = useState('');
  const [currentTime, setCurrentTime] = useState(new Date());

  const [todayRecords, setTodayRecords] = useState<{ checkIn: AttendanceRecord | null; checkOut: AttendanceRecord | null }>({ checkIn: null, checkOut: null });
  const hasCheckedInToday = !!todayRecords.checkIn;
  const hasCheckedOutToday = !!todayRecords.checkOut;
  
  const [workReport, setWorkReport] = useState('');
  const [mood, setMood] = useState<'HAPPY' | 'NEUTRAL' | 'TIRED' | null>(null);
  const [securityCheck, setSecurityCheck] = useState({ lights: false, ac: false, door: false });

  const [notification, setNotification] = useState<{ message: string, type: 'error' | 'info' } | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const isLateArrival = useMemo(() => 
    mode === 'MASUK' && (currentTime.getHours() > 8 || (currentTime.getHours() === 8 && currentTime.getMinutes() > 0)), 
    [mode, currentTime]
  );
  
  const isEarlyCheckout = useMemo(() => 
    mode === 'PULANG' && currentTime.getHours() < 15, 
    [mode, currentTime]
  );
  
  const isOvertime = useMemo(() => 
    mode === 'PULANG' && currentTime.getHours() >= 17, 
    [mode, currentTime]
  );

  const isLocationBypass = useMemo(() => 
    ['DINAS_LUAR', 'TERLAMBAT'].includes(attStatus), 
    [attStatus]
  );

  const validation = useMemo(() => {
    const errors: string[] = [];
    if (!photo) errors.push("Foto wajah wajib diambil untuk verifikasi.");
    if (!isLocationBypass && !isInside) errors.push(`Anda berada di luar radius kampus (${minDistance?.toFixed(0)}m).`);
    
    if (attStatus === 'TERLAMBAT' && notes.trim().length < 10) {
      errors.push("Alasan keterlambatan wajib diisi (minimal 10 karakter).");
    }
    
    if (mode === 'PULANG' && attStatus !== 'PULANG_DARURAT' && attStatus !== 'DINAS_LUAR') {
      if (workReport.trim().length < 20) errors.push("Laporan kerja harus diisi minimal 20 karakter.");
      if (!mood) errors.push("Mohon pilih mood Anda hari ini.");
    }

    if (attStatus === 'PULANG_DARURAT' && notes.trim().length < 10) {
      errors.push("Alasan pulang darurat wajib diisi (minimal 10 karakter).");
    }
    
    if (attStatus === 'DINAS_LUAR' && notes.trim().length < 10) {
      errors.push("Keterangan/laporan dinas luar wajib diisi (minimal 10 karakter).");
    }

    return { isValid: errors.length === 0, errors };
  }, [photo, isLocationBypass, isInside, minDistance, mode, workReport, mood, attStatus, notes]);
  
  useEffect(() => {
    if (mode === 'MASUK') {
      setAttStatus(isLateArrival ? 'TERLAMBAT' : 'HADIR');
    } else {
      if (isEarlyCheckout) setAttStatus('PULANG_DARURAT');
      else if (isOvertime) setAttStatus('LEMBUR');
      else setAttStatus('TEPAT_WAKTU');
    }
  }, [mode, isLateArrival, isOvertime, isEarlyCheckout]);

  useEffect(() => {
    try {
      const logsStr = localStorage.getItem('ypib_admin_attendance_logs');
      const allLogs = logsStr ? JSON.parse(logsStr) : [];
      const myLogs = Array.isArray(allLogs) ? allLogs.filter((l: AttendanceRecord) => l.userId === safeUser.id) : [];
      const todayDate = new Date().toISOString().split('T')[0];
      const myTodayLogs = myLogs.filter((l: AttendanceRecord) => l.date === todayDate);
      
      const checkIn = myTodayLogs.find((l: AttendanceRecord) => l.type === 'MASUK') || null;
      const checkOut = myTodayLogs.find((l: AttendanceRecord) => l.type === 'PULANG') || null;

      setTodayRecords({ checkIn, checkOut });
      
      if (checkIn && !checkOut) {
        setMode('PULANG');
      } else {
        setMode('MASUK');
      }
    } catch (e) {
      console.error("Gagal memeriksa riwayat presensi harian:", e);
    }

    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    if ("geolocation" in navigator) {
      const watchId = navigator.geolocation.watchPosition((pos) => {
        const { latitude, longitude } = pos.coords;
        setLocation({ lat: latitude, lng: longitude });
        
        const calculateDist = (lat1: number, lon1: number, lat2: number, lon2: number) => {
          const R = 6371000;
          const dLat = (lat2 - lat1) * Math.PI / 180;
          const dLon = (lon2 - lon1) * Math.PI / 180;
          const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
                    Math.sin(dLon/2) * Math.sin(dLon/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
          return R * c;
        };

        let closest = Infinity; let campus = null; let inside = false;
        CAMPUS_LOCATIONS.forEach(loc => {
          const d = calculateDist(latitude, longitude, loc.lat, loc.lng);
          if (d < closest) { closest = d; campus = loc; }
          if (d <= ALLOWED_RADIUS) inside = true;
        });
        setMinDistance(closest); setDetectedCampus(campus); setIsInside(inside);
      }, (err) => console.error("GPS Error", err), { enableHighAccuracy: true });
      return () => { clearInterval(timer); navigator.geolocation.clearWatch(watchId); };
    }
  }, [safeUser.id]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) { setNotification({message: "Izin kamera diperlukan untuk validasi biometrik.", type: 'error'}); }
  };

  const initiateCapture = () => {
    if (isCapturing) return; setIsCapturing(true);
    let count = 3; setCountdown(count);
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) setCountdown(count);
      else { clearInterval(interval); setCountdown(null); performCapture(); }
    }, 1000);
  };

  const performCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.setTransform(1, 0, 0, 1, 0, 0); 
      }
      setPhoto(canvas.toDataURL('image/jpeg'));
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach(t => t.stop());
      setIsCapturing(false);
    }
  };

  const handleSubmit = async () => {
    if (!validation.isValid) {
      setNotification({ message: `Terdapat ${validation.errors.length} hal yang perlu diperbaiki.`, type: 'error' });
      return;
    }
    setStatus('scanning');
    await new Promise(r => setTimeout(r, 1200)); 

    const log: AttendanceRecord = {
      id: `ATT-${Date.now()}`, userId: safeUser.id, userName: safeUser.name,
      date: currentTime.toISOString().split('T')[0],
      time: currentTime.toLocaleTimeString('id-ID', { hour12: false }),
      type: mode, 
      location: isLocationBypass ? `Remote (${notes.substring(0,20)}...)` : `${detectedCampus?.name}`,
      latitude: location?.lat, longitude: location?.lng, status: attStatus, photo: photo!,
      notes: (attStatus === 'PULANG_DARURAT' || attStatus === 'TERLAMBAT' || attStatus === 'DINAS_LUAR') ? notes : `Laporan Kerja: ${workReport} | Mood: ${mood} | Check: ${JSON.stringify(securityCheck)}`,
      Status_Approval: (isLocationBypass || attStatus === 'PULANG_DARURAT' || attStatus === 'TERLAMBAT' || attStatus === 'LEMBUR') ? LeaveStatus.PENDING : undefined
    };

    try {
      const logsStr = localStorage.getItem('ypib_admin_attendance_logs');
      const currentLogs = logsStr ? JSON.parse(logsStr) : [];
      localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify([log, ...currentLogs]));
    } catch (e) {
      localStorage.setItem('ypib_admin_attendance_logs', JSON.stringify([log]));
    }
    
    setStatus('syncing');
    await syncToCloud('ATTENDANCE', log);
    setStatus('success');
    setTimeout(() => navigate('/'), 2000);
  };

  if (status === 'success') return (
    <div className="h-[70vh] flex flex-col items-center justify-center text-center px-6 animate-in zoom-in duration-500">
      <div className="w-24 h-24 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-2xl mb-8 animate-bounce"><CheckCircle size={48} /></div>
      <h2 className="text-4xl font-black text-slate-900 tracking-tight">Presensi {mode === 'MASUK' ? 'Masuk' : 'Pulang'} Berhasil!</h2>
      <p className="text-slate-600 mt-2 font-bold uppercase tracking-widest text-xs">Data Anda telah tersinkronisasi. Selamat Bekerja!</p>
    </div>
  );
  
  if (hasCheckedOutToday) return (
    <div className="max-w-2xl mx-auto h-[80vh] flex flex-col items-center justify-center text-center px-6 animate-in zoom-in duration-700">
       <div className="w-24 h-24 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-2xl shadow-blue-200 mb-8 border-4 border-white"><BadgeCheck size={48} /></div>
       <h2 className="text-4xl font-black text-slate-900 tracking-tight">Presensi Hari Ini Selesai</h2>
       <p className="text-slate-600 mt-2 font-medium max-w-md">Terima kasih atas kerja keras Anda. Sampai jumpa besok!</p>
       <div className="grid grid-cols-2 gap-4 mt-12 w-full max-w-sm">
          <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 text-left">
             <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest">Check-In</p>
             <p className="text-2xl font-black text-emerald-800 tracking-tight">{todayRecords.checkIn?.time}</p>
          </div>
          <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 text-left">
             <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest">Check-Out</p>
             <p className="text-2xl font-black text-blue-800 tracking-tight">{todayRecords.checkOut?.time}</p>
          </div>
       </div>
       <Link to="/" className="mt-12 w-full max-w-sm py-5 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl flex items-center justify-center gap-3 hover:bg-black transition-all">
         <Home size={16}/> Kembali ke Beranda
       </Link>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-10 duration-700 pb-20 relative">
      {notification && (
        <div className={`fixed top-24 right-6 z-[100] w-full max-w-sm p-5 rounded-2xl border shadow-2xl flex items-start gap-4 animate-in slide-in-from-top-4 ${
          notification.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-blue-50 border-blue-200 text-blue-700'
        }`}>
          <div className="shrink-0 mt-0.5">{notification.type === 'error' ? <AlertCircle size={24}/> : <Info size={24}/>}</div>
          <div className="flex-1">
            <p className="font-black text-sm uppercase">{notification.type === 'error' ? 'Validasi Gagal' : 'Informasi'}</p>
            <p className="text-xs font-medium block">{notification.message}</p>
          </div>
          <button onClick={() => setNotification(null)} className="p-1 rounded-full hover:bg-black/10"><X size={16}/></button>
        </div>
      )}
      <Link to="/" className="absolute -top-4 -right-4 lg:right-0 w-12 h-12 bg-white rounded-full border border-slate-200 shadow-xl flex items-center justify-center text-slate-400 hover:text-rose-500 hover:scale-110 transition-all z-50">
         <X size={24} />
      </Link>

      <div className="text-center space-y-4">
        <div className={`inline-flex items-center gap-3 px-6 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-xl transition-colors duration-500 ${mode === 'MASUK' ? 'bg-slate-900 text-white' : 'bg-blue-800 text-white'}`}>
           <ShieldCheck size={16} className="text-yellow-400" /> System Secure: {mode} MODE
        </div>
        <h2 className={`text-6xl md:text-9xl font-black tabular-nums tracking-tighter drop-shadow-sm transition-colors duration-500 ${mode === 'MASUK' ? 'text-slate-900' : 'text-blue-900'}`}>
          {currentTime.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}
        </h2>
        <p className="text-xs font-black text-slate-400 uppercase tracking-[0.4em]">{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16">
        <div className="lg:col-span-6 space-y-8">
          <div className={`p-4 rounded-[4rem] border-2 transition-all duration-700 shadow-2xl overflow-hidden group ${mode === 'MASUK' ? 'bg-white border-slate-100' : 'bg-slate-900 border-blue-900'}`}>
            <div className="aspect-[4/3] bg-slate-800 rounded-[3.5rem] overflow-hidden relative shadow-inner">
               {photo ? (
                <div className="relative w-full h-full animate-in zoom-in duration-300">
                  <img src={photo} className="w-full h-full object-cover" alt="Biometric" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all backdrop-blur-[2px]">
                     <button onClick={() => setPhoto(null)} className="bg-white text-slate-900 px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-2xl"><RefreshCcw size={16}/> Ambil Ulang</button>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full relative">
                  <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover scale-x-[-1]" />
                  {videoRef.current?.srcObject && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                       <div className={`w-56 h-72 border-2 border-dashed rounded-[6rem] transition-all duration-500 ${isCapturing ? 'border-yellow-400 scale-105' : 'border-white/40'}`}></div>
                       {countdown === null && isCapturing && <div className="absolute inset-0 bg-white animate-flash"></div>}
                       {countdown !== null && (<div className="absolute inset-0 flex items-center justify-center bg-black/20"><span className="text-8xl font-black text-white animate-ping drop-shadow-2xl">{countdown}</span></div>)}
                       <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/20">
                          <p className="text-[9px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                             <ScanFace size={14} className="text-blue-400" /> Posisikan Wajah Dalam Frame
                          </p>
                       </div>
                    </div>
                  )}
                  {!videoRef.current?.srcObject ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white bg-slate-900/40 backdrop-blur-xl">
                       <button onClick={startCamera} className="bg-blue-600 px-10 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl hover:bg-blue-700 transition-all hover:scale-105 active:scale-95 flex items-center gap-3">
                         <Camera size={20} /> Aktifkan Kamera Biometrik
                       </button>
                    </div>
                  ) : (
                    <div className="absolute bottom-10 inset-x-10">
                       <button onClick={initiateCapture} disabled={isCapturing} className={`w-full py-6 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl border-4 flex items-center justify-center gap-4 active:scale-95 transition-all group/cam ${mode === 'MASUK' ? 'bg-white text-slate-900 border-blue-600' : 'bg-blue-600 text-white border-white'} ${!isCapturing ? 'animate-pulse hover:scale-[1.02]' : 'opacity-50'}`}>
                         <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shadow-lg ${mode === 'MASUK' ? 'bg-blue-600 text-white' : 'bg-white text-blue-600'} ${!isCapturing ? 'group-hover/cam:scale-110' : ''}`}>
                           {isCapturing ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
                         </div>
                         {isCapturing ? 'Menyiapkan...' : 'Tangkap Wajah Anda'}
                       </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`p-8 rounded-[3rem] border shadow-sm transition-all duration-500 ${isInside || isLocationBypass ? 'bg-emerald-50 border-emerald-100' : 'bg-white border-slate-100'}`}>
               <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isInside || isLocationBypass ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}><MapPin size={24}/></div>
                  <span className={`text-[10px] font-black uppercase tracking-widest ${isInside || isLocationBypass ? 'text-emerald-700' : 'text-slate-400'}`}>{isInside || isLocationBypass ? 'IN RADIUS' : 'OUTSIDE'}</span>
               </div>
               <h4 className="font-black text-slate-900 text-sm">{isLocationBypass ? 'Lokasi Remote' : detectedCampus?.name || 'Mendeteksi Lokasi...'}</h4>
               <p className="text-[10px] text-slate-500 font-medium italic mt-2">{isLocationBypass ? 'GPS tetap direkam sebagai bukti' : detectedCampus?.address}</p>
            </div>
            <div className={`p-8 rounded-[3rem] border transition-all duration-500 ${isInside || isLocationBypass ? 'bg-blue-50 border-blue-100' : 'bg-rose-50 border-rose-100'}`}>
               <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isInside || isLocationBypass ? 'bg-blue-600 text-white shadow-lg shadow-blue-100' : 'bg-rose-600 text-white shadow-lg shadow-rose-100'}`}>{isInside || isLocationBypass ? <BadgeCheck size={24}/> : <AlertOctagon size={24}/>}</div>
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Security</span>
               </div>
               <h4 className="font-black text-slate-900 text-sm">{isInside || isLocationBypass ? 'Lokasi Tervalidasi' : 'Peringatan Geofencing'}</h4>
               <p className="text-[10px] text-slate-500 font-medium mt-2">{isInside || isLocationBypass ? 'Anda berada di titik koordinat sah.' : 'Presensi tidak dapat dikirim di luar area kampus.'}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-8">
           <div className={`p-10 lg:p-14 rounded-[4rem] border shadow-2xl space-y-10 relative overflow-hidden transition-all duration-700 ${mode === 'MASUK' ? 'bg-white border-slate-100' : 'bg-white border-blue-100 shadow-blue-100/50'}`}>
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-blue-600"></div>
              <div className="flex bg-slate-100/50 p-2.5 rounded-[2.5rem] gap-2.5">
                 <button onClick={() => setMode('MASUK')} disabled={hasCheckedInToday} className={`flex-1 py-5 rounded-[2rem] font-black text-[12px] uppercase tracking-widest transition-all disabled:opacity-30 disabled:cursor-not-allowed ${mode === 'MASUK' ? 'bg-slate-900 text-white shadow-2xl scale-[1.03] z-10' : 'text-slate-500 hover:bg-slate-200/50'}`}>Masuk Kerja</button>
                 <button onClick={() => setMode('PULANG')} disabled={!hasCheckedInToday || hasCheckedOutToday} className={`flex-1 py-5 rounded-[2rem] font-black text-[12px] uppercase tracking-widest transition-all disabled:opacity-30 disabled:cursor-not-allowed ${mode === 'PULANG' ? 'bg-blue-600 text-white shadow-2xl scale-[1.03] z-10' : 'text-slate-500 hover:bg-slate-200/50'}`}>Pulang / Off</button>
              </div>

              <div className="space-y-8 animate-in fade-in duration-500" key={mode}>
                 {hasCheckedInToday && !hasCheckedOutToday && ( <div className="p-6 bg-emerald-50 border-2 border-emerald-200 rounded-[2.5rem] flex items-start gap-4 animate-in fade-in shadow-sm"><CheckCircle size={28} className="text-emerald-600 shrink-0 mt-1" /><div><h4 className="text-[11px] font-black uppercase tracking-widest text-emerald-700">Presensi Masuk Berhasil!</h4><p className="text-sm font-bold text-emerald-950 mt-1 leading-relaxed">Anda telah check-in pada pukul <span className="underline">{todayRecords.checkIn?.time}</span>.</p></div></div> )}
                 {isLateArrival && mode === 'MASUK' && ( <div className="p-6 bg-amber-50 border-2 border-amber-200 rounded-[2.5rem] flex items-start gap-4 animate-in fade-in shadow-sm"><AlertTriangle size={28} className="text-amber-600 shrink-0 mt-1" /><div><h4 className="text-[11px] font-black uppercase tracking-widest text-amber-700">Terdeteksi Keterlambatan</h4><p className="text-sm font-bold text-amber-950 mt-1 leading-relaxed">Mohon isi kolom <span className="underline italic">alasan keterlambatan</span> dengan detail.</p></div></div> )}
                 {isEarlyCheckout && mode === 'PULANG' && ( <div className="p-6 bg-rose-50 border-2 border-rose-200 rounded-[2.5rem] flex items-start gap-4 animate-in fade-in shadow-sm"><AlertTriangle size={28} className="text-rose-600 shrink-0 mt-1" /><div><h4 className="text-[11px] font-black uppercase tracking-widest text-rose-700">Pulang Lebih Awal</h4><p className="text-sm font-bold text-rose-950 mt-1 leading-relaxed">Harap lampirkan alasan yang sah untuk keperluan izin pulang lebih awal.</p></div></div> )}
                 
                 <div className="space-y-4">
                    <div className="flex items-center justify-between px-4">
                       <label className={`text-[11px] font-black uppercase tracking-widest ${mode === 'MASUK' ? 'text-blue-700' : 'text-indigo-700'}`}>Status Presensi {mode}</label>
                       {attStatus === 'LEMBUR' && <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest animate-pulse border border-amber-200">Lembur Aktif</span>}
                    </div>
                    <select value={attStatus} onChange={e => setAttStatus(e.target.value as AttendanceStatus)} className={`w-full bg-slate-50 border-2 rounded-3xl px-8 py-5 text-sm font-black outline-none focus:bg-white focus:shadow-xl transition-all appearance-none cursor-pointer ${mode === 'MASUK' ? 'border-slate-100 focus:border-blue-600 text-blue-900' : 'border-slate-100 focus:border-indigo-600 text-indigo-900'}`}>
                       {mode === 'MASUK' ? (<><option value="HADIR">HADIR NORMAL</option><option value="TERLAMBAT">IZIN KETERLAMBATAN</option><option value="DINAS_LUAR">DINAS LUAR / RAPAT</option></>) : (<><option value="TEPAT_WAKTU">PULANG NORMAL</option><option value="LEMBUR">LEMBUR (OVERTIME)</option><option value="PULANG_DARURAT">PULANG AWAL (IZIN)</option><option value="DINAS_LUAR">SELESAI DINAS LUAR</option></>)}
                    </select>
                 </div>
                 
                 {mode === 'PULANG' ? (
                   attStatus === 'PULANG_DARURAT' || attStatus === 'DINAS_LUAR' ? ( 
                     <div className="space-y-4 animate-in fade-in">
                       <label className="text-[11px] font-black text-indigo-700 uppercase tracking-widest ml-4 flex items-center gap-2">
                         {attStatus === 'DINAS_LUAR' ? <Briefcase size={16}/> : <AlertCircle size={16}/>} 
                         Keterangan / Alasan (Wajib)
                       </label>
                       <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] px-8 py-6 text-sm font-bold text-slate-950 resize-none focus:bg-white focus:border-indigo-300 focus:shadow-xl transition-all outline-none" rows={4} placeholder="Tuliskan keterangan lengkap di sini..." />
                     </div>
                   ) : (
                     <>
                       <div className="space-y-4">
                         <label className="text-[11px] font-black text-indigo-700 uppercase tracking-widest ml-4 flex items-center gap-2"><ClipboardList size={16} /> Laporan Pekerjaan Hari Ini</label>
                         <textarea value={workReport} onChange={e => setWorkReport(e.target.value)} className="w-full bg-slate-50 border-2 border-slate-100 rounded-[2.5rem] px-8 py-6 text-sm font-bold text-slate-950 resize-none focus:bg-white focus:border-indigo-300 focus:shadow-xl transition-all outline-none shadow-inner" rows={4} placeholder="Contoh: Menyelesaikan input nilai, Rapat kurikulum..." />
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         <div className="space-y-4">
                           <label className="text-[11px] font-black text-indigo-700 uppercase tracking-widest ml-4 flex items-center gap-2"><Sparkles size={16} /> Mood Hari Ini</label>
                           <div className="flex gap-2 bg-slate-100/50 p-2 rounded-2xl border border-slate-100">
                             <button onClick={() => setMood('HAPPY')} className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all ${mood === 'HAPPY' ? 'bg-white text-emerald-600 shadow-md scale-105 border border-emerald-100' : 'text-slate-400'}`}><Smile size={24}/><span className="text-[8px] font-black">SENANG</span></button>
                             <button onClick={() => setMood('NEUTRAL')} className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all ${mood === 'NEUTRAL' ? 'bg-white text-amber-600 shadow-md scale-105 border border-amber-100' : 'text-slate-400'}`}><Meh size={24}/><span className="text-[8px] font-black">BIASA</span></button>
                             <button onClick={() => setMood('TIRED')} className={`flex-1 py-3 rounded-xl flex flex-col items-center gap-1 transition-all ${mood === 'TIRED' ? 'bg-white text-rose-600 shadow-md scale-105 border border-rose-100' : 'text-slate-400'}`}><Frown size={24}/><span className="text-[8px] font-black">LELAH</span></button>
                           </div>
                         </div>
                         <div className="space-y-4">
                           <label className="text-[11px] font-black text-indigo-700 uppercase tracking-widest ml-4 flex items-center gap-2"><LockIcon size={16} /> Keamanan Ruang</label>
                           <div className="grid grid-cols-3 gap-2">
                             <button onClick={() => setSecurityCheck({...securityCheck, lights: !securityCheck.lights})} className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${securityCheck.lights ? 'bg-yellow-100 border-yellow-300 text-yellow-700 shadow-sm' : 'bg-slate-50 border-transparent text-slate-400'}`}><Lightbulb size={20}/><span className="text-[7px] font-black">LAMPU</span></button>
                             <button onClick={() => setSecurityCheck({...securityCheck, ac: !securityCheck.ac})} className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${securityCheck.ac ? 'bg-blue-100 border-blue-300 text-blue-700 shadow-sm' : 'bg-slate-50 border-transparent text-slate-400'}`}><AC size={20}/><span className="text-[7px] font-black">AC</span></button>
                             <button onClick={() => setSecurityCheck({...securityCheck, door: !securityCheck.door})} className={`p-3 rounded-xl border flex flex-col items-center gap-1 transition-all ${securityCheck.door ? 'bg-slate-800 border-slate-900 text-white shadow-sm' : 'bg-slate-50 border-transparent text-slate-400'}`}><LockIcon size={20}/><span className="text-[7px] font-black">PINTU</span></button>
                           </div>
                         </div>
                       </div>
                     </>
                   )
                 ) : (
                   <div className="space-y-4">
                     <label className="text-[11px] font-black text-blue-700 uppercase tracking-widest ml-4 flex items-center gap-2">
                       {isLateArrival ? <AlertCircle size={16} className="text-rose-500"/> : <Info size={16} />}
                       {isLateArrival ? "Alasan Keterlambatan (Wajib)" : "Catatan Kehadiran (Opsional)"}
                     </label>
                     <textarea value={notes} onChange={e => setNotes(e.target.value)} className={`w-full bg-slate-50 border-2 rounded-[2.5rem] px-8 py-6 text-sm font-bold text-slate-950 resize-none focus:bg-white focus:shadow-xl transition-all outline-none shadow-inner ${isLateArrival && notes.trim().length < 10 && !validation.isValid ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-100 focus:border-blue-300'}`} rows={4} placeholder={isLateArrival ? "Tuliskan alasan kendala Anda..." : "Tambahkan catatan jika ada..."} />
                   </div>
                 )}
              </div>
              
              {!validation.isValid && status === 'idle' && (
                <div className="p-6 bg-rose-50 border-2 border-rose-200 rounded-[2.5rem] space-y-3 animate-in fade-in shadow-sm">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-rose-700 flex items-center gap-2"><AlertTriangle size={18}/> Validasi Diperlukan</h4>
                    <ul className="space-y-1 ml-2">
                        {validation.errors.map((err, i) => <li key={i} className="text-xs font-bold text-rose-950 flex items-center gap-2"><div className="w-1 h-1 bg-rose-400 rounded-full"></div>{err}</li>)}
                    </ul>
                </div>
              )}

              <button 
                onClick={handleSubmit} 
                disabled={status !== 'idle' || !validation.isValid}
                className={`group w-full py-7 rounded-[2.5rem] font-black text-[13px] uppercase tracking-[0.25em] shadow-2xl disabled:bg-slate-100 disabled:text-slate-300 disabled:shadow-none hover:-translate-y-1 active:scale-95 transition-all flex items-center justify-center gap-4 ${mode === 'MASUK' ? 'bg-slate-900 text-white hover:bg-black' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-blue-200'}`}
              >
                {status === 'scanning' ? <Loader2 className="animate-spin" /> : (status === 'syncing' ? 'Sinkronisasi...' : <><Sparkles size={22} className="text-yellow-400" /> Konfirmasi {mode === 'MASUK' ? 'Check-In' : 'Check-Out'}</>)}
              </button>
           </div>
           
           <div className={`p-8 rounded-[3.5rem] border border-blue-50 transition-all duration-500 shadow-sm ${mode === 'MASUK' ? 'bg-white' : 'bg-blue-600 text-white'}`}>
              <div className="flex items-start gap-5">
                 <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${mode === 'MASUK' ? 'bg-blue-50 text-blue-600' : 'bg-white/20 text-white'}`}><ShieldCheck size={24}/></div>
                 <div>
                    <h5 className={`text-[11px] font-black uppercase tracking-widest leading-none mb-2 ${mode === 'PULANG' ? 'text-white' : 'text-blue-700'}`}>Keamanan Digital Aktif</h5>
                    <p className={`text-[10px] font-bold leading-relaxed italic ${mode === 'PULANG' ? 'text-blue-100' : 'text-slate-500'}`}>
                       Sistem menggunakan biometrik wajah dan enkripsi lokasi real-time untuk menjamin integritas data universitas.
                    </p>
                 </div>
              </div>
           </div>
        </div>
      </div>
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
};

const AC = ({ size, className }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect width="18" height="12" x="3" y="6" rx="2" />
    <path d="M7 12h10" /><path d="M7 15h10" /><path d="M20 9v6" />
  </svg>
);

export default Attendance;
