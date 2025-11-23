import React, { useState, useEffect, useMemo, useRef } from 'react';
import { GroundingChunk, Heading } from '../types';
import SidePanel from './SidePanel';

type TextSize = 'sm' | 'base' | 'lg' | 'xl';

interface StudyResultProps {
  markdown: string;
  sources: GroundingChunk[];
  textSize: TextSize;
}

interface ParsedContent {
  html: string;
  headings: Heading[];
}

const parseMarkdown = (markdown: string): ParsedContent => {
  const processInlineFormatting = (text: string): string => {
    return text
      // Red Letters (Words of Jesus)
      .replace(/\[RED_LETTER\](.*?)\[\/RED_LETTER\]/gs, '<span class="text-rose-300/90 font-medium">$1</span>')
      // Divine Names Highlighting
      .replace(/\b(God|Jesus|Lord|Christ|Spirit|Yahweh|Father)\b/g, '<span class="text-indigo-200 font-semibold">$1</span>')
      // Bold
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-indigo-100 font-bold">$1</strong>')
      // Italic
      .replace(/\*(.*?)\*/g, '<em class="text-slate-300">$1</em>');
  };

  const lines = markdown.split('\n');
  let html = '';
  let inList = false;
  const headings: Heading[] = [];
  let headingIndex = 0;

  const closeList = () => {
    if (inList) {
      html += '</ul>\n';
      inList = false;
    }
  };

  for (const line of lines) {
    if (line.startsWith('### ')) {
      closeList();
      headingIndex++;
      const title = line.substring(4);
      const id = `section-${headingIndex}`;
      headings.push({ id, title });
      html += `<h3 id="${id}" class="text-xl font-bold text-indigo-300 mt-10 mb-4 border-b border-white/10 pb-2">${title}</h3>\n`;
    } else if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
      if (!inList) {
        html += '<ul class="list-disc pl-5 space-y-3 mb-6 text-slate-300">\n';
        inList = true;
      }
      const listItemContent = line.trim().substring(2);
      html += `<li class="pl-2">${processInlineFormatting(listItemContent)}</li>\n`;
    } else if (line.trim() === '') {
      closeList();
    } else {
      closeList();
      const pContent = line.replace(/^(\d+)\s/, '<sup class="text-indigo-400 font-bold mr-1 text-xs">$1</sup> ');
      // Identify blockquotes roughly
      if (line.startsWith('>')) {
          html += `<blockquote class="border-l-4 border-indigo-500/50 pl-4 my-4 italic text-slate-400">${processInlineFormatting(pContent.substring(1))}</blockquote>`;
      } else {
          html += `<p class="mb-6 leading-relaxed opacity-90">${processInlineFormatting(pContent)}</p>\n`;
      }
    }
  }

  closeList();
  return { html, headings };
};

const StudyResult: React.FC<StudyResultProps> = ({ markdown, sources, textSize }) => {
  const { html, headings: parsedHeadings } = useMemo(() => parseMarkdown(markdown), [markdown]);
  const renderedHtml = { __html: html };
  
  const textSizeClass = {
      'sm': 'text-sm',
      'base': 'text-base',
      'lg': 'text-lg',
      'xl': 'text-xl'
  }[textSize];

  const contentRef = useRef<HTMLDivElement>(null);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveHeadingId(entry.target.id);
          }
        });
      },
      { rootMargin: '-20% 0px -80% 0px', threshold: 0 }
    );

    const headings = contentRef.current?.querySelectorAll('h3');
    headings?.forEach((heading) => observer.observe(heading));

    return () => headings?.forEach((heading) => observer.unobserve(heading));
  }, [html]);

  // Extract Map Sources
  const mapSources = sources.filter(s => s.maps?.uri);
  const webSources = sources.filter(s => s.web?.uri);
  
  return (
    <div className="flex flex-col md:flex-row gap-6">
      <aside className="hidden lg:block w-1/4">
         <div className="sticky top-24">
            <SidePanel headings={parsedHeadings} activeId={activeHeadingId} />
         </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
            {/* Top highlight for 3D effect */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
            
            <div 
                ref={contentRef} 
                dangerouslySetInnerHTML={renderedHtml} 
                className={`font-serif text-slate-200 ${textSizeClass} tracking-wide space-y-6`} 
            />
            
            {/* Grounding Section */}
            {(mapSources.length > 0 || webSources.length > 0) && (
                <div className="mt-12 pt-8 border-t border-white/10">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-400 mb-6 flex items-center gap-2">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
                        References & Locations
                    </h4>
                    
                    {mapSources.length > 0 && (
                        <div className="mb-6">
                            <h5 className="text-[10px] text-slate-500 uppercase font-bold mb-3 tracking-wider">Locations</h5>
                            <div className="flex flex-wrap gap-2">
                                {mapSources.map((source, i) => (
                                    <a key={i} href={source.maps?.uri} target="_blank" rel="noopener noreferrer" 
                                    className="flex items-center gap-2 px-3 py-2 bg-emerald-900/20 border border-emerald-500/30 text-emerald-300 text-xs rounded-lg hover:bg-emerald-900/40 transition hover:border-emerald-500/50">
                                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                        {source.maps?.title || 'View Map'}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {webSources.length > 0 && (
                        <div>
                             <h5 className="text-[10px] text-slate-500 uppercase font-bold mb-3 tracking-wider">Sources</h5>
                             <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                                {webSources.map((source, index) => (
                                source.web && source.web.uri && (
                                    <li key={index}>
                                    <a
                                        href={source.web.uri}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-slate-400 hover:text-indigo-400 transition-colors truncate block p-2 rounded hover:bg-white/5 border border-transparent hover:border-white/5"
                                    >
                                        <span className="text-xs opacity-50 block mb-0.5">{new URL(source.web.uri).hostname}</span>
                                        {source.web.title || source.web.uri}
                                    </a>
                                    </li>
                                )
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
      </main>
    </div>
  );
};

export default StudyResult;