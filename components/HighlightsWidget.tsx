import React from 'react';
import { Highlight } from '../types';
import { Widget } from './Widget';
import { TrendingUpIcon } from './icons/Icons';

interface HighlightsWidgetProps {
  highlights: Highlight[];
  className?: string;
}

export const HighlightsWidget: React.FC<HighlightsWidgetProps> = ({ highlights = [], className }) => {
  const safeHighlights = Array.isArray(highlights) ? highlights : [];
  
  return (
    <Widget title="Community Wins" icon={<TrendingUpIcon />} className={className}>
      <div className="space-y-4">
        {safeHighlights.length > 0 ? (
          safeHighlights.map(highlight => (
            <div key={highlight.id} className="flex items-start space-x-3">
              <img src={highlight.avatar} alt={highlight.userName} className="w-10 h-10 rounded-full border-2 border-gray-600"/>
              <div>
                <div className="flex items-baseline space-x-2">
                  <p className="font-bold text-blue-400">{highlight.userName}</p>
                  <p className="text-xs text-gray-500">{highlight.timestamp}</p>
                </div>
                <p className="text-gray-300">{highlight.text}</p>
              </div>
            </div>
          ))
        ) : (
          <p className="text-center text-slate-500 py-4 text-sm italic">No recent wins. Be the first to share!</p>
        )}
      </div>
    </Widget>
  );
};