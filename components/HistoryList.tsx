import React from 'react';
import { HistoryItem } from '../types';

interface HistoryListProps {
  items: HistoryItem[];
  onHistoryClick: (item: HistoryItem) => void;
}

const HistoryList: React.FC<HistoryListProps> = ({ items, onHistoryClick }) => {
  return (
    <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-6">
      <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider mb-4">Recent Studies</h3>
      <div className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <button
            key={`${item.value}-${index}`}
            onClick={() => onHistoryClick(item)}
            className="group flex items-center gap-2 text-sm px-4 py-2 bg-slate-800/50 text-slate-300 border border-slate-700/50 rounded-full hover:bg-indigo-600 hover:text-white hover:border-indigo-500 transition-all duration-200"
          >
            {item.type === 'lookup' ? (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v11.494m-9-5.747h18" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 opacity-70 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            )}
            <span className="truncate max-w-[200px]">{item.value}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default HistoryList;