
import React, { useState } from 'react';
import { QuizQuestion } from '../types';
import LoadingSpinner from './LoadingSpinner';

interface QuizViewProps {
  questions: QuizQuestion[];
  isLoading: boolean;
  onGenerate: () => void;
  hasGenerated: boolean;
}

const QuizView: React.FC<QuizViewProps> = ({ questions, isLoading, onGenerate, hasGenerated }) => {
  const [answers, setAnswers] = useState<{[key: number]: number}>({}); // qIndex -> optionIndex
  const [score, setScore] = useState<number | null>(null);

  const handleAnswer = (qIndex: number, optionIndex: number) => {
    if (score !== null) return; // Prevent changing after finished
    setAnswers(prev => ({...prev, [qIndex]: optionIndex}));
  };

  const calculateScore = () => {
    let s = 0;
    questions.forEach((q, idx) => {
      if (answers[idx] === q.correctAnswer) s++;
    });
    setScore(s);
  };

  const resetQuiz = () => {
      setAnswers({});
      setScore(null);
      onGenerate(); // Generate new questions
  };

  if (!hasGenerated && !isLoading) {
    return (
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 flex flex-col items-center justify-center min-h-[300px]">
         <div className="w-16 h-16 bg-emerald-600/20 rounded-full flex items-center justify-center mb-4 text-emerald-400">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
         </div>
         <h3 className="text-xl font-bold text-white mb-2">Knowledge Check</h3>
         <p className="text-slate-400 mb-6 text-center max-w-sm">Test your understanding of this study guide with a quick, AI-generated quiz.</p>
         <button 
             onClick={onGenerate}
             className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-emerald-900/20 flex items-center gap-2"
         >
             Start Quiz
         </button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-12 flex flex-col items-center justify-center min-h-[300px]">
        <LoadingSpinner />
        <p className="mt-4 text-emerald-300 animate-pulse">Crafting questions...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
       {score !== null && (
         <div className="bg-emerald-900/30 border border-emerald-500/50 rounded-xl p-4 text-center animate-fade-in mb-4">
             <h4 className="text-2xl font-bold text-emerald-400">
                You scored {score} / {questions.length}
             </h4>
             <p className="text-emerald-200 text-sm mt-1">
                 {score === questions.length ? "Perfect! You have mastered this section." : "Good effort. Review the explanations below."}
             </p>
             <button onClick={resetQuiz} className="mt-3 text-sm font-semibold text-emerald-300 hover:text-white underline">
                 Try New Questions
             </button>
         </div>
       )}

       {questions.map((q, idx) => {
         const isAnswered = answers[idx] !== undefined;
         const isCorrect = answers[idx] === q.correctAnswer;
         const showFeedback = score !== null;

         return (
           <div key={idx} className="bg-white/5 backdrop-blur-md border border-white/10 rounded-xl p-6">
             <h5 className="text-lg font-medium text-white mb-4">
                 <span className="text-indigo-400 font-bold mr-2">Q{idx+1}.</span>
                 {q.question}
             </h5>
             
             <div className="space-y-2">
                 {q.options.map((opt, optIdx) => {
                     let btnClass = "bg-slate-800/50 hover:bg-slate-700 text-slate-300 border-slate-700";
                     
                     if (showFeedback) {
                         if (optIdx === q.correctAnswer) btnClass = "bg-emerald-600/20 border-emerald-500 text-emerald-200 font-bold";
                         else if (answers[idx] === optIdx && optIdx !== q.correctAnswer) btnClass = "bg-red-600/20 border-red-500 text-red-200";
                         else btnClass = "opacity-50 border-transparent";
                     } else if (answers[idx] === optIdx) {
                         btnClass = "bg-indigo-600 text-white border-indigo-500";
                     }

                     return (
                        <button
                            key={optIdx}
                            onClick={() => handleAnswer(idx, optIdx)}
                            disabled={score !== null}
                            className={`w-full text-left px-4 py-3 rounded-lg border transition-all duration-200 ${btnClass}`}
                        >
                            {opt}
                        </button>
                     )
                 })}
             </div>

             {showFeedback && (
                 <div className="mt-4 p-3 bg-indigo-900/20 border border-indigo-500/20 rounded-lg text-sm text-indigo-200 animate-fade-in">
                     <span className="font-bold">Explanation:</span> {q.explanation}
                 </div>
             )}
           </div>
         )
       })}

       {score === null && Object.keys(answers).length === questions.length && (
           <div className="flex justify-center mt-6">
               <button 
                onClick={calculateScore}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-900/30 transition-all transform hover:scale-105"
               >
                   Check Answers
               </button>
           </div>
       )}
    </div>
  );
};

export default QuizView;
