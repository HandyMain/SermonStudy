import React from 'react';
import { Heading } from '../types';

interface SidePanelProps {
  headings: Heading[];
  activeId: string | null;
}

const SidePanel: React.FC<SidePanelProps> = ({ headings, activeId }) => {
  return (
    <div className="bg-white/5 backdrop-blur-lg border border-white/10 rounded-2xl p-6">
      <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-4">
        Chapter Navigation
      </h4>
      <nav>
        <ul className="space-y-1">
          {headings.map((heading) => {
            const isActive = heading.id === activeId;
            return (
              <li key={heading.id}>
                <a
                  href={`#${heading.id}`}
                  className={`block text-sm py-2 px-3 rounded-lg transition-all duration-200
                    ${isActive
                      ? 'bg-indigo-600/30 text-white font-medium border-l-2 border-indigo-400'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                >
                  {heading.title}
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
};

export default SidePanel;