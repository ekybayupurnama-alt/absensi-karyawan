
import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Sparkles, X, Loader2 } from 'lucide-react';
import { getAIResponse } from '../services/geminiService';
import { Link } from 'react-router-dom';

const AIChat: React.FC = () => {
  const [messages, setMessages] = useState<any[]>([
    { role: 'ai', content: 'Halo! Saya asisten digital Universitas YPIB Majalengka. Ada yang bisa saya bantu terkait kebijakan kampus atau panduan absensi hari ini?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const msg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setIsLoading(true);
    const res = await getAIResponse(msg);
    setMessages(prev => [...prev, { role: 'ai', content: res }]);
    setIsLoading(false);
  };

  return (
    <div className="h-full max-w-4xl mx-auto flex flex-col space-y-6 animate-slide-up pb-20">
      <div className="flex items-center justify-between bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-100"><Bot size={28}/></div>
          <div>
            <h3 className="font-black text-slate-900 tracking-tight">Asisten AI YPIB</h3>
            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Sistem Online • Gemini AI</p>
          </div>
        </div>
        <Link to="/" className="p-3 hover:bg-slate-50 rounded-xl"><X size={20}/></Link>
      </div>
      <div className="flex-1 bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 no-scrollbar">
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${m.role === 'user' ? 'bg-slate-100 text-slate-400' : 'bg-blue-100 text-blue-600'}`}>
                  {m.role === 'user' ? <User size={16}/> : <Bot size={16}/>}
                </div>
                <div className={`p-5 rounded-3xl text-sm leading-relaxed ${m.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none shadow-lg shadow-blue-100' : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'}`}>
                  {m.content}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-4 items-center animate-pulse">
               <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600"><Loader2 className="animate-spin" size={16}/></div>
               <div className="h-10 w-24 bg-slate-100 rounded-full"></div>
            </div>
          )}
        </div>
        <div className="p-6 border-t border-slate-100 bg-slate-50/50">
          <div className="flex gap-3">
            <input 
              type="text" 
              value={input} 
              onChange={e => setInput(e.target.value)} 
              onKeyPress={e => e.key === 'Enter' && handleSend()} 
              placeholder="Tanyakan sesuatu..." 
              className="flex-1 bg-white p-4 border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-blue-50 transition-all shadow-sm" 
            />
            <button onClick={handleSend} disabled={isLoading || !input.trim()} className="p-4 bg-blue-600 text-white rounded-2xl shadow-xl hover:bg-blue-700 disabled:opacity-50 transition-all"><Send size={24}/></button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
