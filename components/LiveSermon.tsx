import React, { useState, useEffect, useRef } from 'react';
import { connectToLiveSermon } from '../services/geminiService';
import { LiveInsight } from '../types';

const LiveSermon: React.FC = () => {
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState<'connected' | 'disconnected' | 'error'>('disconnected');
  const [transcript, setTranscript] = useState<string[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [insights, setInsights] = useState<LiveInsight[]>([]);
  const [notes, setNotes] = useState('');
  const [volume, setVolume] = useState(0);
  
  const disconnectRef = useRef<(() => void) | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load persisted notes
    const savedNotes = localStorage.getItem('sermon_notes_draft');
    if (savedNotes) {
        setNotes(savedNotes);
    }
    
    return () => {
      if (disconnectRef.current) disconnectRef.current();
    };
  }, []);

  // Save notes on change (simple debounce logic could be added here for performance)
  useEffect(() => {
      localStorage.setItem('sermon_notes_draft', notes);
  }, [notes]);

  useEffect(() => {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript, currentTranscript]);

  const toggleListening = async () => {
    if (isListening) {
      if (disconnectRef.current) disconnectRef.current();
      setIsListening(false);
      setStatus('disconnected');
      setVolume(0);
    } else {
      try {
        const connection = await connectToLiveSermon({
          onStatusChange: (s) => setStatus(s),
          onVolume: (v) => setVolume(v),
          onTranscript: (text, isFinal) => {
             if (isFinal) {
                 setTranscript(prev => [...prev, currentTranscript]);
                 setCurrentTranscript('');
             } else {
                 setCurrentTranscript(prev => prev + text);
             }
          },
          onInsight: (insight) => {
            setInsights(prev => [insight, ...prev]);
          }
        });
        disconnectRef.current = connection.disconnect;
        setIsListening(true);
      } catch (e) {
        console.error("Failed to start live session", e);
        setStatus('error');
      }
    }
  };

  const addToNotes = (insight: LiveInsight) => {
      let textToAdd = '';
      if (insight.type === 'list' && Array.isArray(insight.content)) {
          textToAdd = `**${insight.title}**\n${insight.content.map(i => `- ${i}`).join('\n')}`;
      } else if (insight.type === 'definition') {
          textToAdd = `**${insight.title}**: _${insight.content}_`;
      } else {
          textToAdd = `**${insight.title}**\n${insight.content}`;
      }
      
      setNotes(prev => prev + (prev ? '\n\n' : '') + textToAdd);
  };

  const getInsightColor = (type: string) => {
      switch(type) {
          case 'scripture': return 'bg-amber-900/40 text-amber-300 border-amber-700/30';
          case 'list': return 'bg-blue-900/40 text-blue-300 border-blue-700/30';
          case 'definition': return 'bg-purple-900/40 text-purple-300 border-purple-700/30';
          default: return 'bg-emerald-900/40 text-emerald-300 border-emerald-700/30';
      }
  };

  const getInsightIcon = (type: string) => {
      switch(type) {
          case 'scripture': return (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v11.494m-9-5.747h18" /></svg>
          );
          case 'list': return (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
          );
          case 'definition': return (
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          );
          default: return (
             <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
          );
      }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)]">
      
      {/* Left Col: Live Transcript / Visualizer */}
      <div className="lg:col-span-4 flex flex-col bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl h-full">
        <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
            <h3 className="font-bold text-indigo-300 uppercase tracking-wider text-xs flex items-center gap-2">
                {isListening && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"/>}
                Listening Mode
            </h3>
            <button 
                onClick={toggleListening}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${isListening ? 'bg-red-500/20 text-red-300 hover:bg-red-500/30' : 'bg-indigo-600 text-white hover:bg-indigo-500'}`}
            >
                {status === 'error' ? 'Retry' : isListening ? 'Stop Listening' : 'Start Listening'}
            </button>
        </div>
        
        <div className="flex-1 flex flex-col items-center justify-center p-6 relative">
             {!isListening && (
                 <div className="text-center text-slate-500">
                     <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                         <svg className="w-8 h-8 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                     </div>
                     <p className="text-sm">Tap "Start Listening" to activate<br/>AI sermon analysis.</p>
                 </div>
             )}
             
             {isListening && (
                 <div className="flex flex-col items-center gap-8 w-full">
                     {/* Circular Wave Visualizer */}
                     <div className="relative w-48 h-48 flex items-center justify-center">
                         <div className="absolute inset-0 bg-indigo-500/10 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
                         <div className="absolute inset-4 bg-indigo-500/20 rounded-full animate-pulse"></div>
                         {/* Dynamic Circle based on volume */}
                         <div 
                            className="bg-indigo-500 rounded-full transition-all duration-75 shadow-[0_0_40px_rgba(99,102,241,0.5)]"
                            style={{ 
                                width: `${Math.max(60, volume * 300)}px`, 
                                height: `${Math.max(60, volume * 300)}px`
                            }}
                         />
                     </div>
                     <p className="font-mono text-xs text-indigo-300 animate-pulse uppercase tracking-widest">
                         Analyzing Audio Stream...
                     </p>
                 </div>
             )}
        </div>
      </div>

      {/* Middle Col: Smart Notes */}
      <div className="lg:col-span-4 flex flex-col h-full">
         <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-xl flex-1 flex flex-col">
            <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between">
                <h3 className="font-bold text-indigo-300 uppercase tracking-wider text-xs">Smart Notes</h3>
                <span className="text-[10px] text-slate-500 uppercase">Auto-saved</span>
            </div>
            <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Take notes here... Click insights on the right to auto-format them into your notes."
                className="flex-1 w-full bg-transparent p-6 text-slate-200 resize-none outline-none focus:bg-white/5 transition-colors leading-relaxed placeholder:text-slate-600 font-sans"
            />
            <div className="p-2 border-t border-white/10 bg-black/20 text-[10px] text-slate-500 text-center flex justify-between px-4">
                <span>Markdown Supported</span>
                <span>{notes.length} chars</span>
            </div>
         </div>
      </div>

      {/* Right Col: AI Insights Stream */}
      <div className="lg:col-span-4 flex flex-col h-full overflow-hidden">
        <h3 className="font-bold text-indigo-300 uppercase tracking-wider text-xs mb-3 px-1">Detected Insights</h3>
        <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2 pb-10">
            {insights.length === 0 && (
                <div className="text-center text-slate-500 mt-10 p-4 border border-dashed border-slate-700 rounded-xl">
                    <p className="text-sm">Listening for scriptures, lists, and theological terms...</p>
                </div>
            )}
            {insights.map((insight) => (
                <div 
                    key={insight.id} 
                    className={`group border rounded-xl p-4 transition-all cursor-pointer animate-fade-in hover:scale-[1.02] active:scale-95 ${getInsightColor(insight.type)}`}
                    onClick={() => addToNotes(insight)}
                >
                    <div className="flex justify-between items-start mb-2">
                        <span className="text-[10px] font-bold uppercase flex items-center gap-1 opacity-80">
                            {getInsightIcon(insight.type)}
                            {insight.type.replace('_', ' ')}
                        </span>
                        <span className="text-[10px] opacity-60">{insight.timestamp}</span>
                    </div>
                    
                    <h4 className="font-bold text-white text-sm mb-1">{insight.title}</h4>
                    
                    {/* Content Rendering based on type */}
                    <div className="text-xs opacity-90 leading-relaxed">
                        {insight.type === 'list' && Array.isArray(insight.content) ? (
                            <ul className="list-disc pl-4 space-y-1 mt-1">
                                {insight.content.map((item, idx) => (
                                    <li key={idx}>{item}</li>
                                ))}
                            </ul>
                        ) : insight.type === 'definition' ? (
                            <div className="italic bg-black/20 p-2 rounded mt-1">
                                "{insight.content}"
                            </div>
                        ) : (
                            <p>{insight.content}</p>
                        )}
                    </div>

                    <div className="mt-3 text-[10px] uppercase tracking-wider font-bold opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end gap-1">
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
                        Add to notes
                    </div>
                </div>
            ))}
        </div>
      </div>

    </div>
  );
};

export default LiveSermon;