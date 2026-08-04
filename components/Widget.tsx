
import React, { useState } from 'react';
import { ChevronDownIcon, MessageNotificationIcon } from './icons/Icons';

interface WidgetProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  collapsible?: boolean;
  updateCount?: number;
  onExpand?: () => void;
  headerAction?: React.ReactNode;
}

export const Widget: React.FC<WidgetProps> = ({ title, icon, children, className = '', collapsible = true, updateCount = 0, onExpand, headerAction }) => {
  const [isExpanded, setIsExpanded] = useState(!collapsible); // Default to expanded if not collapsible
  const contentId = `widget-content-${title.replace(/\s+/g, '-')}`;

  const handleToggle = () => {
    if (!collapsible) return;
    const expanding = !isExpanded;
    setIsExpanded(expanding);
    if (expanding && onExpand) {
      onExpand();
    }
  };
  
  const HeaderComponent = collapsible ? 'button' : 'div';
  const isGlowing = isExpanded && collapsible; // Only glow if it's a collapsible widget that is open

  return (
    <div className={`bg-slate-800/50 backdrop-blur-sm border border-slate-700/80 rounded-2xl shadow-lg flex flex-col ${className}`}>
      <div className="flex items-center justify-between w-full p-4">
        <HeaderComponent
          onClick={handleToggle}
          className="flex items-center space-x-3 text-left flex-grow"
          aria-expanded={isExpanded}
          aria-controls={contentId}
        >
          <div className="text-blue-400">{icon}</div>
          <h3 className={`text-xl font-bold text-slate-100 transition-all duration-300 ${isGlowing ? 'animate-title-glow' : ''}`}>{title}</h3>
          {updateCount > 0 && !isExpanded && collapsible && (
             <div className="relative ml-2 animate-pop-in">
                <MessageNotificationIcon className="h-6 w-6" count={updateCount} />
            </div>
          )}
        </HeaderComponent>
        
        <div className="flex items-center space-x-2">
          {headerAction && <div className="mr-2">{headerAction}</div>}
          {collapsible && (
            <button onClick={handleToggle} className="p-1">
              <ChevronDownIcon className={`h-6 w-6 text-slate-400 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>

      <div
        id={contentId}
        className="transition-all duration-500 ease-in-out overflow-hidden"
        style={{ maxHeight: isExpanded ? '3000px' : '0px' }}
      >
        <div className="px-4 pb-4 flex-grow">
          {children}
        </div>
      </div>
    </div>
  );
};