
import React, { useState } from 'react';
import { ChevronDownIcon, MessageNotificationIcon } from './icons/Icons';

interface CategoryWidgetProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  totalUpdateCount?: number;
  onExpand?: () => void;
}

export const CategoryWidget: React.FC<CategoryWidgetProps> = ({ title, icon, children, totalUpdateCount = 0, onExpand }) => {
  const [isExpanded, setIsExpanded] = useState(false); // Default to collapsed
  const contentId = `category-content-${title.replace(/\s+/g, '-')}`;

  const handleToggle = () => {
    const expanding = !isExpanded;
    setIsExpanded(expanding);
    if (expanding && onExpand) {
      onExpand();
    }
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/80 rounded-2xl shadow-lg flex flex-col">
      <button
        onClick={handleToggle}
        className="flex items-center justify-between w-full text-left p-4"
        aria-expanded={isExpanded}
        aria-controls={contentId}
      >
        <div className="flex items-center space-x-3">
          <div className="text-blue-400">{icon}</div>
          <h3 className={`text-xl font-bold text-slate-100 transition-all duration-300 ${isExpanded ? 'animate-title-glow' : ''}`}>{title}</h3>
          {totalUpdateCount > 0 && !isExpanded && (
             <div className="relative ml-2 animate-pop-in">
                <MessageNotificationIcon className="h-6 w-6" count={totalUpdateCount} />
            </div>
          )}
        </div>
        <ChevronDownIcon className={`h-6 w-6 text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
      </button>

      <div
        id={contentId}
        className="transition-all duration-500 ease-in-out overflow-hidden"
        style={{ maxHeight: isExpanded ? '5000px' : '0px' }}
      >
        <div className="p-4 pt-0 space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
};