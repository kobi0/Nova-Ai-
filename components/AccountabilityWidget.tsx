import React, { useState, useMemo } from 'react';
import { CircleMember, Challenge, Task } from '../types';
import { Widget } from './Widget';
import { UsersIcon, TrophyIcon, PlusIcon, ClockRewindIcon } from './icons/Icons';

interface AccountabilityWidgetProps {
  members: CircleMember[];
  challenges: Challenge[];
  tasks: Task[];
  healthData: { steps: number };
  onAddChallenge: (challenge: Omit<Challenge, 'id'>) => void;
  userName: string;
  userTimeSaved: number;
}

const ChallengeModal: React.FC<{ isOpen: boolean, onClose: () => void, onAddChallenge: (challenge: Omit<Challenge, 'id'>) => void }> = ({ isOpen, onClose, onAddChallenge }) => {
    const [title, setTitle] = useState('');
    const [metric, setMetric] = useState<'tasks' | 'steps'>('tasks');
    const [goal, setGoal] = useState('');

    const handleAdd = () => {
        if (title && goal) {
            onAddChallenge({ title, metric, goal: parseInt(goal, 10) });
            onClose();
            setTitle('');
            setMetric('tasks');
            setGoal('');
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-gray-800 border border-gray-700 p-6 rounded-2xl max-w-sm w-full shadow-lg" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-bold mb-4">Create New Challenge</h3>
                <div className="space-y-4">
                    <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Challenge Title (e.g., Weekly Task Grind)" className="w-full bg-gray-700 rounded p-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <select value={metric} onChange={e => setMetric(e.target.value as any)} className="w-full bg-gray-700 rounded p-2 focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <option value="tasks">Tasks Completed</option>
                        <option value="steps">Total Steps</option>
                    </select>
                    <input type="number" value={goal} onChange={e => setGoal(e.target.value)} placeholder="Goal (e.g., 15)" className="w-full bg-gray-700 rounded p-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                    <button onClick={onClose} className="bg-gray-600 hover:bg-gray-500 px-4 py-2 rounded-lg">Cancel</button>
                    <button onClick={handleAdd} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg">Create</button>
                </div>
            </div>
        </div>
    );
}

export const AccountabilityWidget: React.FC<AccountabilityWidgetProps> = ({ members = [], challenges = [], tasks = [], healthData, onAddChallenge, userName, userTimeSaved }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'challenges' | 'leaderboard'>('challenges');
  
  const safeChallenges = Array.isArray(challenges) ? challenges : [];
  const safeTasks = Array.isArray(tasks) ? tasks : [];
  const safeMembers = Array.isArray(members) ? members : [];
  
  const activeChallenge = safeChallenges.length > 0 ? safeChallenges[safeChallenges.length - 1] : null;

  const challengeProgress = useMemo(() => {
    if (!activeChallenge) return { current: 0, percentage: 0 };
    
    let current = 0;
    if (activeChallenge.metric === 'tasks') {
        current = safeTasks.filter(t => t && t.completed).length; 
    } else {
        current = healthData?.steps || 0; 
    }
    const percentage = activeChallenge.goal > 0 ? Math.min((current / activeChallenge.goal) * 100, 100) : 0;
    return { current, percentage };
  }, [activeChallenge, safeTasks, healthData]);

  const timeSavedLeaderboard = useMemo(() => {
    const userInList = safeMembers.some(m => m && m.name === userName);
    const fullList = userInList ? [...safeMembers] : [...safeMembers, { id: 999999, name: userName || 'You', avatar: 'https://picsum.photos/seed/user/40', progress: 0, timeSaved: userTimeSaved || 0 }];
    
    return fullList
        .filter(m => m !== undefined)
        .sort((a, b) => (b.timeSaved || 0) - (a.timeSaved || 0));
  }, [safeMembers, userName, userTimeSaved]);


  return (
    <Widget title="Accountability & Leaderboard" icon={<UsersIcon />}>
      <ChallengeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAddChallenge={onAddChallenge} />
      
      <div className="mb-4 border-b border-slate-700 flex">
        <button onClick={() => setActiveTab('challenges')} className={`py-2 px-4 text-sm font-semibold transition-colors ${activeTab === 'challenges' ? 'text-white border-b-2 border-blue-500' : 'text-slate-400 hover:text-white'}`}>Challenges</button>
        <button onClick={() => setActiveTab('leaderboard')} className={`py-2 px-4 text-sm font-semibold transition-colors ${activeTab === 'leaderboard' ? 'text-white border-b-2 border-blue-500' : 'text-slate-400 hover:text-white'}`}>Time Saved</button>
      </div>

      {activeTab === 'challenges' && (
        <div className="space-y-4">
            {activeChallenge ? (
                <div className="p-4 bg-slate-700/50 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-bold text-blue-300">{activeChallenge.title}</h4>
                        <button onClick={() => setIsModalOpen(true)} className="text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded-md hover:bg-blue-500/40">New Challenge</button>
                    </div>
                    <p className="text-sm text-slate-400">Goal: {challengeProgress.current.toLocaleString()} / {activeChallenge.goal.toLocaleString()} {activeChallenge.metric}</p>
                    <div className="w-full bg-slate-800 rounded-full h-2.5 mt-2">
                        <div className="bg-gradient-to-r from-blue-400 to-purple-500 h-2.5 rounded-full" style={{ width: `${challengeProgress.percentage}%` }}></div>
                    </div>
                </div>
            ) : (
                 <div className="text-center p-4 bg-slate-900/50 rounded-lg border border-slate-700 border-dashed">
                    <p className="text-sm text-slate-400 mb-4">
                        Stay motivated with your circle. Create weekly challenges and track progress.
                    </p>
                    <button onClick={() => setIsModalOpen(true)} className="w-full flex items-center justify-center space-x-2 bg-blue-600/50 hover:bg-blue-600/80 text-white font-bold py-2 px-4 rounded-lg transition-colors">
                        <PlusIcon className="h-5 w-5" />
                        <span>Create First Challenge</span>
                    </button>
                </div>
            )}
        </div>
      )}

      {activeTab === 'leaderboard' && (
         <div className="space-y-2">
             {timeSavedLeaderboard.map((member, index) => (
              <div key={member.id} className={`flex items-center p-2 rounded-md ${member.name === userName ? 'bg-blue-500/10' : ''}`}>
                <span className="font-bold text-sm w-6 text-slate-400">{index + 1}.</span>
                <img src={member.avatar} alt={member.name} className="w-8 h-8 rounded-full mr-3"/>
                <p className="font-medium text-slate-200 flex-grow">{member.name}</p>
                {index === 0 && <TrophyIcon className="h-5 w-5 text-yellow-400 mr-2" />}
                <div className="flex items-center">
                    <ClockRewindIcon className="h-4 w-4 mr-1 text-blue-400"/>
                    <p className="text-sm font-bold text-blue-300">{(member.timeSaved / 60).toFixed(1)} hrs</p>
                </div>
              </div>
            ))}
        </div>
      )}

    </Widget>
  );
};