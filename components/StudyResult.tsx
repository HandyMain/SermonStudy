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
      .replace(/\[RED_LETTER\](.*?)\[\/RED_LETTER\]/gs, '<span class="text-rose-400 font-medium">$1</span>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-indigo-200">$1</strong>');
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
      html += `<h3 id="${id}" class="text-xl font-bold text-indigo-300 mt-8 mb-4 border-b border-white/10 pb-2">${title}</h3>\n`;
    } else if (line.trim().startsWith('* ') || line.trim().startsWith('- ')) {
      if (!inList) {
        html += '<ul class="list-disc pl-5 space-y-2 mb-4 text-slate-300">\n';
        inList = true;
      }
      const listItemContent = line.trim().substring(2);
      html += `<li>${processInlineFormatting(listItemContent)}</li>\n`;
    } else if (line.trim() === '') {
      closeList();
    } else {
      closeList();
      const pContent = line.replace(/^(\d+)\s/, '<sup class="text-indigo-400 font-bold mr-1">$1</sup> ');
      html += `<p class="mb-4 leading-relaxed">${processInlineFormatting(pContent)}</p>\n`;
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
         <div className="sticky top-8">
            <SidePanel headings={parsedHeadings} activeId={activeHeadingId} />
         </div>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-6 sm:p-10 shadow-2xl">
            <div 
                ref={contentRef} 
                dangerouslySetInnerHTML={renderedHtml} 
                className={`font-serif text-slate-200 ${textSizeClass}`} 
            />
            
            {/* Grounding Section */}
            {(mapSources.length > 0 || webSources.length > 0) && (
                <div className="mt-10 pt-6 border-t border-white/10">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-indigo-400 mb-4">
                        References & Locations
                    </h4>
                    
                    {mapSources.length > 0 && (
                        <div className="mb-4">
                            <h5 className="text-xs text-slate-400 mb-2">Locations (Google Maps)</h5>
                            <div className="flex flex-wrap gap-2">
                                {mapSources.map((source, i) => (
                                    <a key={i} href={source.maps?.uri} target="_blank" rel="noopener noreferrer" 
                                    className="flex items-center gap-2 px-3 py-1.5 bg-emerald-900/30 border border-emerald-500/30 text-emerald-300 text-xs rounded hover:bg-emerald-900/50 transition">
                                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                        {source.maps?.title || 'View Map'}
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {webSources.length > 0 && (
                        <div>
                             <h5 className="text-xs text-slate-400 mb-2">Web Sources</h5>
                             <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                                {webSources.map((source, index) => (
                                source.web && source.web.uri && (
                                    <li key={index}>
                                    <a
                                        href={source.web.uri}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-indigo-400 hover:text-indigo-300 hover:underline truncate block"
                                    >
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