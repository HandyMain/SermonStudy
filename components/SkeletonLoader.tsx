import React from 'react';

const SkeletonLoader: React.FC = () => {
  return (
    <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-12 shadow-2xl space-y-8 animate-pulse">
      {/* Title block */}
      <div className="space-y-4 border-b border-white/5 pb-8">
         <div className="h-8 bg-slate-700/30 rounded-lg w-3/4"></div>
         <div className="h-4 bg-slate-700/20 rounded-lg w-1/2"></div>
      </div>

      {/* Paragraph blocks */}
      <div className="space-y-3">
          <div className="h-4 bg-slate-700/20 rounded w-full"></div>
          <div className="h-4 bg-slate-700/20 rounded w-full"></div>
          <div className="h-4 bg-slate-700/20 rounded w-5/6"></div>
      </div>

      <div className="space-y-3 pt-4">
          <div className="h-4 bg-slate-700/20 rounded w-full"></div>
          <div className="h-4 bg-slate-700/20 rounded w-11/12"></div>
          <div className="h-4 bg-slate-700/20 rounded w-4/5"></div>
      </div>

      {/* List block */}
      <div className="pt-4 space-y-4">
          <div className="h-6 bg-slate-700/30 rounded w-1/4 mb-4"></div>
          <div className="flex gap-3">
             <div className="w-2 h-2 bg-slate-700/50 rounded-full mt-2"></div>
             <div className="h-4 bg-slate-700/20 rounded w-3/4"></div>
          </div>
          <div className="flex gap-3">
             <div className="w-2 h-2 bg-slate-700/50 rounded-full mt-2"></div>
             <div className="h-4 bg-slate-700/20 rounded w-2/3"></div>
          </div>
          <div className="flex gap-3">
             <div className="w-2 h-2 bg-slate-700/50 rounded-full mt-2"></div>
             <div className="h-4 bg-slate-700/20 rounded w-4/5"></div>
          </div>
      </div>
    </div>
  );
};

export default SkeletonLoader;