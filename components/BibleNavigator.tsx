import React, { useState, useEffect, useRef } from 'react';
import { bookChapters } from '../constants';

interface BibleNavigatorProps {
  selectedBook: string;
  selectedChapter: string;
  selectedVerse: string;
  onBookChange: (book: string) => void;
  onChapterChange: (chapter: string) => void;
  onVerseChange: (verse: string) => void;
  disabled?: boolean;
}

type SelectionMode = 'single' | 'range';

const BibleNavigator: React.FC<BibleNavigatorProps> = ({
  selectedBook,
  selectedChapter,
  selectedVerse,
  onBookChange,
  onChapterChange,
  onVerseChange,
  disabled
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<'book' | 'chapter' | 'verse'>('book');
  const [mode, setMode] = useState<SelectionMode>('single');
  const [activeTestament, setActiveTestament] = useState<'OT' | 'NT'>('OT');
  
  // Internal range state
  const [rangeStart, setRangeStart] = useState<number | null>(null);
  
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Split Books Logic
  const allBooks = Object.keys(bookChapters);
  const matthewIndex = allBooks.indexOf("Matthew");
  const otBooks = allBooks.slice(0, matthewIndex);
  const ntBooks = allBooks.slice(matthewIndex);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  // Reset mode when view changes
  useEffect(() => {
      setMode('single');
      setRangeStart(null);
  }, [view, isOpen]);

  // Sync tab with selected book
  useEffect(() => {
      if (isOpen && view === 'book' && selectedBook) {
          if (ntBooks.includes(selectedBook)) {
              setActiveTestament('NT');
          } else {
              setActiveTestament('OT');
          }
      }
  }, [selectedBook, isOpen, view]);

  const toggleOpen = () => {
    if (disabled) return;
    if (!isOpen) {
      if (!selectedBook) setView('book');
      else if (!selectedChapter) setView('chapter');
      else setView('verse');
    }
    setIsOpen(!isOpen);
  };

  const handleBookSelect = (book: string) => {
    onBookChange(book);
    setView('chapter');
  };

  const handleItemClick = (value: number, type: 'chapter' | 'verse') => {
      if (mode === 'single') {
          if (type === 'chapter') {
              onChapterChange(value.toString());
              setView('verse');
          } else {
              onVerseChange(value.toString());
              setIsOpen(false);
          }
      } else {
          // Range Mode
          if (rangeStart === null) {
              setRangeStart(value);
          } else {
              const start = Math.min(rangeStart, value);
              const end = Math.max(rangeStart, value);
              const rangeString = `${start}-${end}`;
              
              if (type === 'chapter') {
                  onChapterChange(rangeString);
                  onVerseChange(''); 
                  setIsOpen(false);
              } else {
                  onVerseChange(rangeString);
                  setIsOpen(false);
              }
              setRangeStart(null);
          }
      }
  };

  const handleWholeChapter = () => {
      onVerseChange('');
      setIsOpen(false);
  };

  const isRangeSelected = (value: number, currentSelected: string) => {
      if (!currentSelected.includes('-')) return false;
      const [start, end] = currentSelected.split('-').map(Number);
      return value >= start && value <= end;
  };
  
  const isPartiallySelected = (value: number) => {
      return mode === 'range' && rangeStart === value;
  }

  const isChapterRange = selectedChapter.includes('-');
  
  const getChapterCount = () => selectedBook ? bookChapters[selectedBook] : 0;
  const chapters = Array.from({ length: getChapterCount() }, (_, i) => i + 1);
  const verses = Array.from({ length: 60 }, (_, i) => i + 1);

  const getLabel = () => {
      if (!selectedBook) return "Select Scripture";
      let label = `${selectedBook} ${selectedChapter}`;
      if (selectedVerse) label += `:${selectedVerse}`;
      return label;
  }

  const currentBooks = activeTestament === 'OT' ? otBooks : ntBooks;

  return (
    <div className="relative z-50" ref={wrapperRef}>
       <label className="block text-xs font-semibold text-indigo-200 uppercase tracking-wider mb-2">
         Scripture Reference
       </label>
       <button 
         onClick={toggleOpen}
         disabled={disabled}
         className="w-full bg-slate-800/50 border border-slate-700 hover:bg-slate-800 hover:border-indigo-500/50 transition-all rounded-xl p-4 text-left flex items-center justify-between group outline-none focus:ring-2 focus:ring-indigo-500/50 min-h-[56px]"
       >
          <span className={`text-lg font-medium truncate ${selectedBook ? 'text-white' : 'text-slate-400'}`}>
            {getLabel()}
          </span>
          <svg className={`w-5 h-5 text-slate-500 transition-transform duration-300 group-hover:text-indigo-400 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
       </button>

       {isOpen && (
         <div className="absolute top-full mt-2 w-full bg-slate-900/95 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl z-[100] overflow-hidden flex flex-col max-h-[60vh] h-[450px] animate-fade-in ring-1 ring-black/50">
            
            {/* Navigation Header */}
            <div className="flex items-center gap-2 p-3 bg-white/5 border-b border-white/5 text-sm sticky top-0 z-10 backdrop-blur-md">
                <button 
                    onClick={() => setView('book')}
                    className={`px-3 py-1 rounded-full transition-all duration-200 ${view === 'book' ? 'bg-indigo-600 text-white shadow-lg' : 'hover:bg-white/5 text-slate-400'}`}
                >
                    Book
                </button>
                <span className="text-slate-600">/</span>
                <button 
                    onClick={() => selectedBook && setView('chapter')}
                    disabled={!selectedBook}
                    className={`px-3 py-1 rounded-full transition-all duration-200 ${view === 'chapter' ? 'bg-indigo-600 text-white shadow-lg' : 'hover:bg-white/5 text-slate-400 disabled:opacity-30'}`}
                >
                    Chapter
                </button>
                <span className="text-slate-600">/</span>
                <button 
                    onClick={() => selectedChapter && !isChapterRange && setView('verse')}
                    disabled={!selectedChapter || isChapterRange}
                    className={`px-3 py-1 rounded-full transition-all duration-200 ${view === 'verse' ? 'bg-indigo-600 text-white shadow-lg' : 'hover:bg-white/5 text-slate-400 disabled:opacity-30'}`}
                >
                    Verse
                </button>
            </div>
            
            {/* Secondary Toolbar */}
            {view === 'book' && (
                <div className="grid grid-cols-2 p-2 gap-2 bg-black/20 border-b border-white/5">
                    <button
                        onClick={() => setActiveTestament('OT')}
                        className={`py-2 px-4 rounded-lg text-sm font-bold transition-all ${activeTestament === 'OT' ? 'bg-indigo-900/50 text-indigo-200 border border-indigo-500/30' : 'text-slate-400 hover:bg-white/5'}`}
                    >
                        Old Testament
                    </button>
                    <button
                        onClick={() => setActiveTestament('NT')}
                        className={`py-2 px-4 rounded-lg text-sm font-bold transition-all ${activeTestament === 'NT' ? 'bg-indigo-900/50 text-indigo-200 border border-indigo-500/30' : 'text-slate-400 hover:bg-white/5'}`}
                    >
                        New Testament
                    </button>
                </div>
            )}

            {view !== 'book' && (
                <div className="flex items-center justify-between px-4 py-2 bg-black/20 border-b border-white/5">
                    <div className="flex items-center bg-slate-800 rounded-lg p-0.5">
                        <button 
                            onClick={() => setMode('single')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${mode === 'single' ? 'bg-indigo-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                        >
                            Single
                        </button>
                        <button 
                            onClick={() => setMode('range')}
                            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${mode === 'range' ? 'bg-indigo-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                        >
                            Range
                        </button>
                    </div>
                    
                    {view === 'verse' && (
                        <button 
                            onClick={handleWholeChapter}
                            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-lg transition-colors"
                        >
                            Whole Chapter
                        </button>
                    )}

                    {mode === 'range' && (
                        <span className="text-xs text-indigo-300 italic">
                            {rangeStart ? `Select End ${view}` : `Select Start ${view}`}
                        </span>
                    )}
                </div>
            )}

            {/* Selection Grid */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                {view === 'book' && (
                    <div className="grid grid-cols-2 gap-2 animate-fade-in">
                        {currentBooks.map(b => (
                            <button 
                                key={b} 
                                onClick={() => handleBookSelect(b)}
                                className={`text-left px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 border border-transparent min-h-[44px] ${selectedBook === b ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' : 'text-slate-300 bg-white/5 hover:bg-white/10 hover:border-white/10'}`}
                            >
                                {b}
                            </button>
                        ))}
                    </div>
                )}

                {view === 'chapter' && (
                    <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                         {chapters.map(c => {
                             const isSelected = selectedChapter === c.toString();
                             const inRange = isRangeSelected(c, selectedChapter);
                             const isRangeStart = isPartiallySelected(c);

                             return (
                                <button 
                                    key={c} 
                                    onClick={() => handleItemClick(c, 'chapter')}
                                    className={`h-12 w-full flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 
                                        ${isSelected || isRangeStart ? 'bg-indigo-600 text-white shadow-lg' : 
                                          inRange ? 'bg-indigo-600/50 text-white border border-indigo-500/50' :
                                          'text-slate-300 bg-white/5 hover:bg-white/10'}
                                    `}
                                >
                                    {c}
                                </button>
                            )
                         })}
                    </div>
                )}

                {view === 'verse' && (
                    <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                         {verses.map(v => {
                             const isSelected = selectedVerse === v.toString();
                             const inRange = isRangeSelected(v, selectedVerse);
                             const isRangeStart = isPartiallySelected(v);
                             
                             return (
                                <button 
                                    key={v} 
                                    onClick={() => handleItemClick(v, 'verse')}
                                    className={`h-12 w-full flex items-center justify-center rounded-lg text-sm font-medium transition-all duration-200 
                                        ${isSelected || isRangeStart ? 'bg-indigo-600 text-white shadow-lg' : 
                                          inRange ? 'bg-indigo-600/50 text-white border border-indigo-500/50' :
                                          'text-slate-300 bg-white/5 hover:bg-white/10'}
                                    `}
                                >
                                    {v}
                                </button>
                            )
                         })}
                    </div>
                )}
            </div>
         </div>
       )}
    </div>
  );
}

export default BibleNavigator;