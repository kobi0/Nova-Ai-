import React from 'react';
import { Suggestion } from '../types';
import { Widget } from './Widget';
import { LightbulbIcon, IconMap } from './icons/Icons';

interface SuggestionsWidgetProps {
  suggestions: Suggestion[];
  onSuggestionHover: (suggestion: Suggestion | null) => void;
  className?: string;
}

export const SuggestionsWidget: React.FC<SuggestionsWidgetProps> = ({ suggestions, onSuggestionHover, className }) => {
  if (suggestions.length === 0) {
    return null;
  }

  return (
    <Widget title="Nova's Suggestions" icon={<LightbulbIcon />} className={className}>
      <div className="space-y-3">
        {suggestions.map(suggestion => {
          const IconComponent = IconMap[suggestion.icon];
          return (
            <div 
              key={suggestion.id} 
              className="group flex items-start space-x-3 p-3 bg-gradient-to-br from-gray-700/40 to-gray-800/50 rounded-lg border border-white/10 shadow-md hover:shadow-lg hover:shadow-blue-500/10 hover:-translate-y-px transition-all duration-200 cursor-pointer"
              onMouseEnter={() => onSuggestionHover(suggestion)}
              onMouseLeave={() => onSuggestionHover(null)}
            >
              <div className="mt-1 flex-shrink-0 text-yellow-400 transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(250,204,21,0.7)] group-hover:scale-110">
                {IconComponent && <IconComponent className="h-5 w-5" />}
              </div>
              <div className="flex-grow">
                <p className="text-gray-300">{suggestion.text}</p>
              </div>
            </div>
          )
        })}
      </div>
    </Widget>
  );
};