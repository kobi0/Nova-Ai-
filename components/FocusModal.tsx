import React, { useState } from 'react';
import { Task, AmbientSound } from '../types';
import { XIcon, BrainCircuitIcon, CheckListIcon, BellIcon, CloudRainIcon, TreeIcon, CoffeeIcon } from './icons/Icons';

interface FocusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartSession: (config: {
    duration: number;
    linkedTaskIds: number[];
    ambientSound: AmbientSound;
    ambientVolume: number;
  }) => void;
  tasks: Task[];
}

const soundOptions: { id: AmbientSound; name: string; icon: React.FC<{className?: string}> }[] = [
    { id: 'none', name: 'None', icon: BellIcon },
    { id: 'white-noise', name: 'White Noise', icon: BrainCircuitIcon },
    { id: 'rain', name: 'Rain', icon: CloudRainIcon },
    { id: 'forest', name: 'Forest', icon: TreeIcon },
    { id: 'cafe', name: 'Cafe', icon: CoffeeIcon },
];

export const FocusModal: React.FC<FocusModalProps> = ({ isOpen, onClose, onStartSession, tasks }) => {
  const [duration, setDuration] = useState(25);
  const [customDuration, setCustomDuration] = useState('');
  const [linkedTaskIds, setLinkedTaskIds] = useState<number[]>([]);
  const [ambientSound, setAmbientSound] = useState<AmbientSound>('none');
  const [ambientVolume, setAmbientVolume] = useState(0.5);

  if (!isOpen) return null;

  const handleStart = () => {
    const finalDuration = customDuration ? parseInt(customDuration, 10) : duration;
    if (isNaN(finalDuration) || finalDuration <= 0) return;
    onStartSession({
      duration: finalDuration,
      linkedTaskIds,
      ambientSound,
      ambientVolume,
    });
  };
  
  const handleTaskToggle = (taskId: number) => {
    setLinkedTaskIds(prev =>
        prev.includes(taskId)
            ? prev.filter(id => id !== taskId)
            : [...prev, taskId]
    );
  };

  const handleDurationPreset = (preset: number) => {
    setDuration(preset);
    setCustomDuration('');
  }

  const uncompletedTasks = tasks.filter(t => !t.completed);

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in" onClick={onClose}>
        <div className="bg-slate-900 border border-blue-500/20 p-6 rounded-2xl max-w-lg w-full shadow-2xl shadow-blue-500/10 animate-modal-content" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-bold flex items-center"><BrainCircuitIcon className="mr-3" /> Configure Focus Session</h2>
                <button onClick={onClose} className="text-gray-500 hover:text-white"><XIcon /></button>
            </div>

            <div className="space-y-6">
                {/* Timer */}
                <div>
                    <h3 className="font-semibold mb-2">Duration (minutes)</h3>
                    <div className="flex items-center space-x-2">
                        {[25, 50, 90].map(preset => (
                            <button key={preset} onClick={() => handleDurationPreset(preset)} className={`px-4 py-2 rounded-lg ${duration === preset && !customDuration ? 'bg-blue-600 text-white' : 'bg-slate-700 hover:bg-slate-600'}`}>{preset}</button>
                        ))}
                        <input
                            type="number"
                            value={customDuration}
                            onChange={(e) => {
                                setCustomDuration(e.target.value);
                                if(e.target.value) setDuration(0);
                            }}
                            placeholder="Custom"
                            className="w-24 bg-slate-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>

                {/* Linked Tasks */}
                {uncompletedTasks.length > 0 && (
                    <div>
                        <h3 className="font-semibold mb-2 flex items-center"><CheckListIcon className="mr-2 h-5 w-5"/> Link Tasks to Session</h3>
                        <div className="max-h-32 overflow-y-auto space-y-2 p-2 bg-slate-800/50 rounded-lg">
                            {uncompletedTasks.map(task => (
                                <label key={task.id} className="flex items-center space-x-3 p-2 rounded-md hover:bg-slate-700/50 cursor-pointer">
                                    <input type="checkbox" checked={linkedTaskIds.includes(task.id)} onChange={() => handleTaskToggle(task.id)} className="form-checkbox bg-slate-600 border-slate-500 text-blue-500 focus:ring-blue-500 h-5 w-5 rounded" />
                                    <span className="flex-grow">{task.text}</span>
                                    {task.category && (
                                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold border ${
                                            task.category === 'Work' ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' :
                                            task.category === 'Errands' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                                            'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                        }`}>
                                            {task.category}
                                        </span>
                                    )}
                                </label>
                            ))}
                        </div>
                    </div>
                )}
                
                {/* Ambient Sounds */}
                <div>
                    <h3 className="font-semibold mb-2">Ambient Sound</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-3">
                        {soundOptions.map(({ id, name, icon: Icon }) => (
                           <button key={id} onClick={() => setAmbientSound(id)} className={`flex flex-col items-center p-2 rounded-lg text-center ${ambientSound === id ? 'bg-blue-600 text-white' : 'bg-slate-700 hover:bg-slate-600'}`}>
                               <Icon className="h-6 w-6 mb-1"/>
                               <span className="text-xs">{name}</span>
                           </button>
                        ))}
                    </div>
                     {ambientSound !== 'none' && (
                        <div className="flex items-center space-x-3">
                            <span>Volume:</span>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.05"
                                value={ambientVolume}
                                onChange={(e) => setAmbientVolume(parseFloat(e.target.value))}
                                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                    )}
                </div>
            </div>

            <button onClick={handleStart} className="w-full mt-8 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 shadow-lg shadow-green-500/20 transform hover:scale-105">
                Start Focusing
            </button>
        </div>
    </div>
  );
};