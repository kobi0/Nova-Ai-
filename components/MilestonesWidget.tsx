import React from 'react';
import { Badge } from '../types';
import { Widget } from './Widget';
import { AwardIcon, IconMap } from './icons/Icons';

interface MilestonesWidgetProps {
  badges: Badge[];
}

export const MilestonesWidget: React.FC<MilestonesWidgetProps> = ({ badges }) => {
  return (
    <Widget title="Milestones" icon={<AwardIcon />}>
      <div className="grid grid-cols-2 gap-4">
        {badges.map(badge => {
          const IconComponent = IconMap[badge.icon];
          return (
            <div key={badge.id} 
                 className={`p-3 rounded-lg text-center transition-all duration-300 ${
                   badge.achieved 
                     ? badge.title === 'Founder'
                       ? 'bg-gradient-to-br from-purple-600/30 to-blue-600/20 border border-purple-400 shadow-lg shadow-purple-500/20 animate-pulse'
                       : 'bg-gradient-to-br from-yellow-500/20 to-yellow-600/20 border border-yellow-400 shadow-lg shadow-yellow-500/20' 
                     : 'bg-gray-900/50 opacity-60 shadow-inner border border-gray-700'
                 }`}>
              <div className={`mx-auto w-10 h-10 flex items-center justify-center rounded-full mb-2 ${
                badge.achieved 
                  ? badge.title === 'Founder'
                    ? 'text-purple-300'
                    : 'text-yellow-400' 
                  : 'text-gray-400'
              }`}>
                {IconComponent && <IconComponent className="h-8 w-8" />}
              </div>
              <p className={`font-bold text-sm ${
                badge.achieved
                  ? badge.title === 'Founder'
                    ? 'text-purple-200'
                    : 'text-yellow-300'
                  : 'text-gray-200'
              }`}>{badge.title}</p>
              <p className="text-xs text-gray-400">{badge.description}</p>
            </div>
          )
        })}
      </div>
    </Widget>
  );
};