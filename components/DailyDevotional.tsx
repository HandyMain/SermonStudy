import React from 'react';

interface DailyDevotionalProps {
    onStudy: (ref: string) => void;
}

const DailyDevotional: React.FC<DailyDevotionalProps> = ({ onStudy }) => {
  // In a real app, this would come from an API or an array based on date.
  const verse = { 
      ref: "Lamentations 3:22-23", 
      text: "The steadfast love of the Lord never ceases; his mercies never come to an end; they are new every morning; great is your faithfulness." 
  };

  return (
    <div className="w-full max-w-3xl mx-auto mt-8 mb-12 animate-fade-in px-4">
       <div 
          onClick={() => onStudy(verse.ref)}
          className="relative group cursor-pointer"
       >
          {/* Glowing backdrop */}
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-600 rounded-2xl blur opacity-30 group-hover:opacity-60 transition duration-1000"></div>
          
          <div className="relative bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-12 text-center overflow-hidden shadow-2xl">
            {/* Decorative quote marks */}
            <div className="absolute top-4 left-6 text-6xl text-white/5 font-serif">“</div>
            <div className="absolute bottom-4 right-6 text-6xl text-white/5 font-serif">”</div>

            <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-[0.3em] mb-6">Verse of the Day</h3>
            
            <p className="font-serif text-2xl md:text-3xl text-slate-100 italic leading-relaxed mb-8 relative z-10">
              {verse.text}
            </p>
            
            <div className="inline-flex items-center justify-center gap-3">
                <div className="h-px w-8 bg-indigo-500/50"></div>
                <p className="font-bold text-slate-300 tracking-wide">{verse.ref}</p>
                <div className="h-px w-8 bg-indigo-500/50"></div>
            </div>

            <div className="mt-8 opacity-0 group-hover:opacity-100 transition-all transform translate-y-4 group-hover:translate-y-0 duration-500">
                <span className="text-xs font-bold text-white bg-indigo-600/20 border border-indigo-500/50 px-6 py-2 rounded-full hover:bg-indigo-600 hover:border-indigo-500 transition-colors">
                    Analyze This Verse
                </span>
            </div>
          </div>
       </div>
    </div>
  );
};

export default DailyDevotional;