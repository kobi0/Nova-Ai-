import React, { useState } from 'react';
import { Widget } from './Widget';
import { ShieldCheckIcon } from './icons/Icons';
import { DataSettings } from '../types';

interface DataPrivacyWidgetProps {
  settings: DataSettings;
  onToggleLocalProcessing: () => void;
}

export const DataPrivacyWidget: React.FC<DataPrivacyWidgetProps> = ({ settings, onToggleLocalProcessing }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <Widget title="Data & Privacy" icon={<ShieldCheckIcon />}>
      <div className="space-y-4">
        <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
          <div>
            <p className="font-semibold text-slate-200">Local Processing Mode</p>
            <p className="text-xs text-slate-400">Your data never leaves your device.</p>
          </div>
          <label htmlFor="local-processing-toggle" className="relative inline-flex items-center cursor-pointer">
            <input 
              type="checkbox" 
              id="local-processing-toggle" 
              className="sr-only peer" 
              checked={settings.isLocalProcessing}
              onChange={onToggleLocalProcessing}
            />
            <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-800 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        <div>
            <button onClick={() => setIsExpanded(!isExpanded)} className="text-sm text-blue-400 hover:underline w-full text-left">
                {isExpanded ? 'Show less' : 'How does Nova use my data?'}
            </button>
            <div 
                className="transition-all duration-300 ease-in-out overflow-hidden"
                style={{ maxHeight: isExpanded ? '500px' : '0px' }}
            >
                <div className="mt-2 text-xs text-slate-400 space-y-2 border-t border-slate-700 pt-2">
                    <p>Nova analyzes your calendar, tasks, and other connected data to find patterns and make helpful suggestions, like reminding you of a busy day ahead or suggesting a focus session.</p>
                    <p>When you sign in, your data is securely stored and synced with your account. For guests, all data remains on your local device.</p>
                    <p className="font-semibold text-slate-300">Enabling "Local Processing Mode" ensures all AI analysis happens on your device, though some cloud-based features may be limited.</p>
                </div>
            </div>
        </div>
      </div>
    </Widget>
  );
};
