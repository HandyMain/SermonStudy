
import React from 'react';
import { TranslationItem } from '../types';
import LoadingSpinner from './LoadingSpinner';

interface TranslationViewProps {
  translations: TranslationItem[];
  isLoading: boolean;
  onGenerate: () => void;
  hasGenerated: boolean;
}

const TranslationView: React.FC<TranslationViewProps> = ({ translations, isLoading, onGenerate, hasGenerated }) => {
  if (!hasGenerated && !isLoading) {
    return (
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 flex flex-col items-center justify-center min-h-[300px]">
         <div className="w-16 h-16 bg-indigo-600/20 rounded-full flex items-center justify-center mb-4 text-indigo-400">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" /></svg>
         </div>
         <h3 className="text-xl font-bold text-white mb-2">Translation Matrix</h3>
         <p className="text-slate-400 mb-6 text-center max-w-sm">Compare this scripture across major translations and examine the original Greek/Hebrew nuances.</p>
         <button 
             onClick={onGenerate}
             className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-900/20 flex items-center gap-2"
         >
             Generate Comparison
         </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-12 flex flex-col items-center justify-center min-h-[300px]">
        <LoadingSpinner />
        <p className="mt-4 text-indigo-300 animate-pulse">Analyzing ancient manuscripts...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4">
        {translations.map((item, idx) => (
          <div key={idx} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-6 hover:bg-white/10 transition-colors">
            <div className="flex items-center justify-between mb-3">
              <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                item.version.includes("Original") ? 'bg-amber-900/50 text-amber-300 border border-amber-500/30' : 'bg-indigo-900/50 text-indigo-300 border border-indigo-500/30'
              }`}>
                {item.version}
              </span>
            </div>
            <p className="text-lg text-slate-200 font-serif leading-relaxed mb-4">
              {item.text}
            </p>
            <div className="bg-black/20 rounded-lg p-3 text-sm text-slate-400 italic border-l-2 border-slate-600">
               <span className="font-semibold text-slate-300 not-italic mr-1">Nuance:</span>
               {item.nuance}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TranslationView;
