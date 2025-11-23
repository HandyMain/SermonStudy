
import React, { useState, useMemo, useEffect } from 'react';
import { bookChapters } from './constants';
import { generateStudyGuide, searchTopic, generateAudioSummary, generateVisualMeditation, playAudio, createChatSession, generateTranslations, generateQuiz } from './services/geminiService';
import { GroundingChunk, HistoryItem, TranslationItem, QuizQuestion } from './types';
import StudyResult from './components/StudyResult';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorMessage from './components/ErrorMessage';
import HistoryList from './components/HistoryList';
import ChatInterface from './components/ChatInterface';
import BibleNavigator from './components/BibleNavigator';
import LiveSermon from './components/LiveSermon';
import TranslationView from './components/TranslationView';
import QuizView from './components/QuizView';
import { Chat } from '@google/genai';

type TextSize = 'sm' | 'base' | 'lg' | 'xl';
const MAX_HISTORY = 10;

const App: React.FC = () => {
  // --- State ---
  const [selectedBook, setSelectedBook] = useState<string>('');
  const [selectedChapter, setSelectedChapter] = useState<string>('');
  const [selectedVerse, setSelectedVerse] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'lookup' | 'search' | 'live'>('lookup');
  
  // Results State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [studyResult, setStudyResult] = useState<string | null>(null);
  const [sources, setSources] = useState<GroundingChunk[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [currentContext, setCurrentContext] = useState<string>(''); // For chat context
  const [chatSession, setChatSession] = useState<Chat | null>(null);

  // New Features State
  const [activeFeature, setActiveFeature] = useState<'read' | 'chat' | 'visual' | 'compare' | 'quiz'>('read');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [textSize, setTextSize] = useState<TextSize>('base');
  
  // Comparison & Quiz State
  const [translations, setTranslations] = useState<TranslationItem[]>([]);
  const [isTranslationLoading, setIsTranslationLoading] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [isQuizLoading, setIsQuizLoading] = useState(false);

  // --- Effects ---
  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem('bibleStudyHistory');
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (e) {
      console.error("Failed to load history", e);
    }
  }, []);

  const addToHistory = (newItem: HistoryItem) => {
    const updatedHistory = [newItem, ...history.filter(item => item.value !== newItem.value)].slice(0, MAX_HISTORY);
    setHistory(updatedHistory);
    localStorage.setItem('bibleStudyHistory', JSON.stringify(updatedHistory));
  };

  // --- Handlers ---
  const clearResults = () => {
    setStudyResult(null);
    setSources([]);
    setError(null);
    setGeneratedImage(null);
    setChatSession(null);
    setTranslations([]);
    setQuizQuestions([]);
    setActiveFeature('read');
  };

  const handleStudy = async (book?: string, chapter?: string, verse?: string) => {
    const b = book || selectedBook;
    const c = chapter || selectedChapter;
    // verse can be empty string for whole chapter
    const v = verse !== undefined ? verse : selectedVerse;
    
    if (!b || !c) return;

    let ref = `${b} ${c}`;
    if (v) {
        ref += `:${v}`;
    }

    executeStudy(ref, () => generateStudyGuide(ref), 'lookup');
  };

  const handleSearch = async (query?: string) => {
    const q = query || searchQuery;
    if (!q.trim()) return;
    executeStudy(q, () => searchTopic(q), 'search');
  };

  const executeStudy = async (value: string, apiCall: () => Promise<any>, type: 'lookup' | 'search') => {
    setIsLoading(true);
    clearResults();
    try {
      const response = await apiCall();
      setStudyResult(response.text);
      setSources(response.candidates?.[0]?.groundingMetadata?.groundingChunks || []);
      addToHistory({ type, value });
      setCurrentContext(value);
      setChatSession(createChatSession()); // Initialize chat with new context
    } catch (err) {
      setError('Failed to generate study content. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateAudio = async () => {
    if (!studyResult) return;
    setIsAudioLoading(true);
    try {
        // Strip markdown roughly for TTS to avoid reading symbols
        const cleanText = studyResult.replace(/[#*`]/g, '').substring(0, 1000); 
        const audioBase64 = await generateAudioSummary(cleanText);
        if (audioBase64) {
             const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
             await playAudio(audioBase64, audioContext);
        }
    } catch (e) {
        console.error(e);
        setError("Failed to generate audio summary.");
    } finally {
        setIsAudioLoading(false);
    }
  };

  const handleGenerateImage = async () => {
      if (!currentContext) return;
      setIsImageLoading(true);
      setActiveFeature('visual');
      try {
          const base64 = await generateVisualMeditation(currentContext);
          setGeneratedImage(base64);
      } catch (e) {
          setError("Failed to generate image.");
      } finally {
          setIsImageLoading(false);
      }
  };

  const handleGenerateTranslations = async () => {
    if (!currentContext) return;
    setIsTranslationLoading(true);
    try {
      const result = await generateTranslations(currentContext);
      setTranslations(result);
    } catch (e) {
      setError("Failed to compare translations.");
    } finally {
      setIsTranslationLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (!studyResult) return;
    setIsQuizLoading(true);
    try {
      const result = await generateQuiz(studyResult);
      setQuizQuestions(result);
    } catch (e) {
      setError("Failed to generate quiz.");
    } finally {
      setIsQuizLoading(false);
    }
  };

  const handleHistoryClick = (item: HistoryItem) => {
      if (item.type === 'lookup') {
          // Parse "Book Chapter:Verse" or "Book Chapter"
          const lastSpaceIndex = item.value.lastIndexOf(' ');
          const bookPart = item.value.substring(0, lastSpaceIndex);
          const refPart = item.value.substring(lastSpaceIndex + 1);
          
          const [chapter, verse] = refPart.split(':');
          
          setSelectedBook(bookPart);
          setSelectedChapter(chapter);
          setSelectedVerse(verse || '');
          setActiveTab('lookup');
          handleStudy(bookPart, chapter, verse || '');
      } else {
          setSearchQuery(item.value);
          setActiveTab('search');
          handleSearch(item.value);
      }
  };

  // --- Render ---
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-black text-slate-200 font-sans pb-20">
      
      {/* Header */}
      <header className="bg-slate-950/50 backdrop-blur-md border-b border-white/5 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-serif font-bold">G</div>
                  <h1 className="text-xl font-bold tracking-tight text-white"><span className="text-indigo-400">Gemini</span> Bible Study</h1>
              </div>
              {studyResult && activeTab !== 'live' && (
                 <div className="hidden sm:flex items-center gap-2 bg-white/5 rounded-full p-1">
                    <button onClick={() => setTextSize('sm')} className={`w-8 h-8 rounded-full text-xs flex items-center justify-center ${textSize === 'sm' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>A</button>
                    <button onClick={() => setTextSize('base')} className={`w-8 h-8 rounded-full text-sm flex items-center justify-center ${textSize === 'base' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>A</button>
                    <button onClick={() => setTextSize('lg')} className={`w-8 h-8 rounded-full text-base flex items-center justify-center ${textSize === 'lg' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}>A</button>
                 </div>
              )}
          </div>
      </header>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
          
          {/* Main Navigation Tabs */}
          <div className="flex justify-center mb-8">
              <div className="bg-white/5 backdrop-blur-lg p-1 rounded-2xl flex gap-1 border border-white/10 shadow-xl">
                  {['lookup', 'search', 'live'].map((tab) => (
                      <button
                          key={tab}
                          onClick={() => setActiveTab(tab as any)}
                          className={`px-6 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 ${
                              activeTab === tab 
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' 
                              : 'text-slate-400 hover:text-white hover:bg-white/5'
                          }`}
                      >
                          {tab === 'lookup' ? 'Scripture Study' : tab === 'search' ? 'Topic Search' : 'Live Sermon'}
                      </button>
                  ))}
              </div>
          </div>

          {activeTab === 'live' ? (
              <LiveSermon />
          ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left Column: Controls */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl shadow-xl p-6 relative z-20">
                        {activeTab === 'lookup' ? (
                            <div className="space-y-6">
                                <BibleNavigator 
                                    selectedBook={selectedBook}
                                    selectedChapter={selectedChapter}
                                    selectedVerse={selectedVerse}
                                    onBookChange={(b) => { setSelectedBook(b); setSelectedChapter(''); setSelectedVerse(''); }}
                                    onChapterChange={(c) => { setSelectedChapter(c); setSelectedVerse(''); }}
                                    onVerseChange={(v) => { setSelectedVerse(v); }}
                                    disabled={isLoading}
                                />
                                
                                <button onClick={() => handleStudy()} disabled={!selectedBook || !selectedChapter || isLoading} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-900/20 flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
                                    {isLoading ? <LoadingSpinner /> : 'Reveal Insight'}
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs font-semibold text-indigo-200 uppercase tracking-wider mb-2">Topic</label>
                                    <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} placeholder="e.g. Grace, Peter's Denial" className="w-full px-4 py-3 bg-slate-800/50 border border-slate-700 rounded-lg text-white focus:ring-2 focus:ring-indigo-500 outline-none backdrop-blur-sm" />
                                </div>
                                <button onClick={() => handleSearch()} disabled={!searchQuery.trim() || isLoading} className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-900/20 flex justify-center items-center gap-2 disabled:opacity-50">
                                    {isLoading ? <LoadingSpinner /> : 'Deep Search'}
                                </button>
                            </div>
                        )}
                    </div>

                    {history.length > 0 && <HistoryList items={history} onHistoryClick={handleHistoryClick} />}
                </div>

                {/* Right Column: Content */}
                <div className="lg:col-span-8">
                    {error && <ErrorMessage message={error} />}
                    
                    {isLoading && (
                        <div className="flex flex-col items-center justify-center py-20 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl">
                             <LoadingSpinner />
                             <p className="mt-4 text-indigo-200 font-medium animate-pulse">Consulting the archives...</p>
                        </div>
                    )}

                    {!isLoading && studyResult && (
                        <div className="animate-fade-in">
                            {/* Feature Navigation */}
                            <div className="flex flex-wrap gap-2 mb-6 border-b border-white/10 pb-4">
                                {[
                                    { id: 'read', label: 'Study Guide', icon: 'M12 6.253v11.494m-9-5.747h18' },
                                    { id: 'chat', label: 'Socratic Chat', icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z' },
                                    { id: 'visual', label: 'Visual Meditation', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
                                    { id: 'compare', label: 'Translations', icon: 'M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129' },
                                    { id: 'quiz', label: 'Quiz', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' }
                                ].map(f => (
                                    <button
                                        key={f.id}
                                        onClick={() => setActiveFeature(f.id as any)}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                                            activeFeature === f.id
                                            ? 'bg-indigo-600 text-white shadow-lg'
                                            : 'text-slate-400 hover:bg-white/5 hover:text-white'
                                        }`}
                                    >
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={f.icon} />
                                        </svg>
                                        {f.label}
                                    </button>
                                ))}
                            </div>

                            {/* Feature Views */}
                            {activeFeature === 'read' && (
                                <>
                                    <div className="flex gap-4 mb-6">
                                        <button onClick={handleGenerateAudio} disabled={isAudioLoading} className="flex items-center gap-2 px-4 py-2 bg-indigo-900/50 hover:bg-indigo-900/70 border border-indigo-500/30 rounded-lg text-indigo-300 text-sm font-semibold transition-all">
                                            {isAudioLoading ? <LoadingSpinner /> : (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg>
                                                    Listen to Summary
                                                </>
                                            )}
                                        </button>
                                        <button onClick={handleGenerateImage} disabled={isImageLoading} className="flex items-center gap-2 px-4 py-2 bg-purple-900/50 hover:bg-purple-900/70 border border-purple-500/30 rounded-lg text-purple-300 text-sm font-semibold transition-all">
                                            {isImageLoading ? <LoadingSpinner /> : (
                                                <>
                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                                    Generate Visual
                                                </>
                                            )}
                                        </button>
                                    </div>
                                    <StudyResult markdown={studyResult} sources={sources} textSize={textSize} />
                                </>
                            )}

                            {activeFeature === 'chat' && (
                                <ChatInterface chatSession={chatSession} initialContext={currentContext} />
                            )}

                            {activeFeature === 'visual' && (
                                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[400px]">
                                    {generatedImage ? (
                                        <div className="relative group">
                                            <img src={generatedImage} alt="Visual Meditation" className="rounded-xl shadow-2xl max-w-full max-h-[600px] border border-white/10" />
                                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-xl">
                                                <a href={generatedImage} download="visual-meditation.png" className="bg-white text-black px-4 py-2 rounded-full font-bold">Download</a>
                                            </div>
                                        </div>
                                    ) : isImageLoading ? (
                                        <div className="text-center">
                                            <LoadingSpinner />
                                            <p className="mt-4 text-purple-300 animate-pulse">Painting divine inspiration...</p>
                                        </div>
                                    ) : (
                                        <div className="text-center">
                                            <button onClick={handleGenerateImage} className="bg-purple-600 hover:bg-purple-500 text-white px-8 py-4 rounded-xl font-bold shadow-lg shadow-purple-900/30 transition-transform hover:scale-105">
                                                Generate Visual Meditation
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeFeature === 'compare' && (
                                <TranslationView 
                                    translations={translations}
                                    isLoading={isTranslationLoading}
                                    onGenerate={handleGenerateTranslations}
                                    hasGenerated={translations.length > 0}
                                />
                            )}

                            {activeFeature === 'quiz' && (
                                <QuizView
                                    questions={quizQuestions}
                                    isLoading={isQuizLoading}
                                    onGenerate={handleGenerateQuiz}
                                    hasGenerated={quizQuestions.length > 0}
                                />
                            )}
                        </div>
                    )}

                    {!isLoading && !studyResult && !error && (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 py-20 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl border-dashed">
                            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
                                <svg className="w-10 h-10 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v11.494m-9-5.747h18" />
                                </svg>
                            </div>
                            <h3 className="text-xl font-bold text-slate-300 mb-2">Begin Your Study</h3>
                            <p className="max-w-md text-center">Select a book, chapter, and verse from the left, or enter a topic to discover deep biblical insights.</p>
                        </div>
                    )}
                </div>
              </div>
          )}
      </div>
    </div>
  );
};

export default App;
