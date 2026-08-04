import React, { useState } from 'react';
import { LoginHistoryEntry } from '../types';
import { Widget } from './Widget';
import { ShieldIcon, ClockIcon, TrashIcon, GlobeIcon, LockIcon } from './icons/Icons';
import { useAuth } from '../hooks/useAuth.tsx';
import { useToast } from './Toast';

interface SecurityWidgetProps {
  loginHistory: LoginHistoryEntry[];
  onSignOutAll: () => void;
  onOpenSettings: () => void;
  isGuest: boolean;
}

export const SecurityWidget: React.FC<SecurityWidgetProps> = ({ loginHistory, onSignOutAll, onOpenSettings, isGuest }) => {
  const { showToast } = useToast();
  const securityScore = 88;
  const { user } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmStage, setDeleteConfirmStage] = useState(0);
  const [confirmText, setConfirmText] = useState('');

  // Check if we are in cloud mode by verifying if we have an authenticated session
  const isCloudLinked = !!user;

  const handleDeleteAccount = async () => {
    if (deleteConfirmStage === 0) {
      setDeleteConfirmStage(1);
      return;
    }
    
    if (deleteConfirmStage === 1) {
      setDeleteConfirmStage(2);
      return;
    }

    if (confirmText.toUpperCase() !== 'DELETE') return;

    setIsDeleting(true);
    try {
      localStorage.clear();
      window.location.reload();
    } catch (e) {
      showToast("Error deleting account.", "error");
      setIsDeleting(false);
      setDeleteConfirmStage(0);
      setConfirmText('');
    }
  };

  return (
    <Widget title="Security Center" icon={<ShieldIcon />}>
        <div className="flex flex-col h-full space-y-4">
            {/* Neural Link Status */}
            <div className={`p-3 rounded-xl border flex items-center justify-between transition-all duration-500 ${isCloudLinked ? 'bg-blue-500/10 border-blue-500/30' : 'bg-slate-900/60 border-slate-700'}`}>
                <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg ${isCloudLinked ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-800 text-slate-500'}`}>
                        {isCloudLinked ? <GlobeIcon className="h-4 w-4" /> : <LockIcon className="h-4 w-4" />}
                    </div>
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Neural Link</p>
                        <p className={`text-xs font-bold ${isCloudLinked ? 'text-blue-400' : 'text-slate-300'}`}>
                            {isCloudLinked ? 'Cloud Sync Active' : 'Local Vault Mode'}
                        </p>
                    </div>
                </div>
                <div className={`w-2 h-2 rounded-full ${isCloudLinked ? 'bg-blue-400 animate-pulse' : 'bg-slate-600'}`}></div>
            </div>

            <div className="text-center py-2">
                <p className="text-sm text-slate-400">Security Score</p>
                <p className="text-4xl font-bold text-green-400">{securityScore}%</p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
                <button onClick={onOpenSettings} className="bg-slate-700/50 hover:bg-slate-700 p-2.5 rounded-xl font-bold border border-slate-600 transition-colors">Vault PIN</button>
                <button 
                  onClick={onSignOutAll} 
                  disabled={isGuest}
                  className="bg-slate-700/50 hover:bg-slate-700 p-2.5 rounded-xl font-bold border border-slate-600 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Sign Out All
                </button>
            </div>
            
            {!isGuest && (
              <div>
                  <h4 className="font-black text-slate-500 mb-2 text-[10px] uppercase tracking-wider">Recent Activity</h4>
                  <ul className="space-y-2">
                      {loginHistory.slice(0, 2).map(entry => (
                          <li key={entry.id} className="flex items-start space-x-3 text-xs bg-slate-900/40 p-2 rounded-lg border border-slate-800">
                              <ClockIcon className="h-4 w-4 mt-0.5 flex-shrink-0 text-slate-500" />
                              <div>
                                  <p className="font-bold text-slate-300">{entry.device} {entry.isCurrent && <span className="ml-1 text-blue-400">●</span>}</p>
                                  <p className="text-slate-500">{entry.location} • {entry.timestamp}</p>
                              </div>
                          </li>
                      ))}
                  </ul>
              </div>
            )}

            <div className="pt-4 border-t border-slate-800">
                {deleteConfirmStage === 2 && (
                  <div className="mb-3 animate-fade-in">
                    <p className="text-[10px] text-red-400 font-black uppercase mb-1">Type "DELETE" to confirm:</p>
                    <input 
                      type="text" 
                      value={confirmText}
                      onChange={(e) => setConfirmText(e.target.value)}
                      placeholder="DELETE"
                      className="w-full bg-red-500/10 border border-red-500/30 text-white p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-red-500"
                    />
                  </div>
                )}
                
                <button 
                  onClick={handleDeleteAccount}
                  disabled={isDeleting || (deleteConfirmStage === 2 && confirmText.toUpperCase() !== 'DELETE')}
                  className={`w-full flex items-center justify-center space-x-2 py-3 rounded-xl transition-all font-black text-xs uppercase tracking-widest
                    ${deleteConfirmStage === 0 ? 'text-slate-500 hover:text-red-400' : 
                      deleteConfirmStage === 1 ? 'bg-orange-500/20 text-orange-400' : 
                      'bg-red-600 text-white shadow-lg shadow-red-500/30 disabled:opacity-50'}
                  `}
                >
                    {isDeleting ? <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" /> : <TrashIcon className="h-4 w-4" />}
                    <span>
                      {deleteConfirmStage === 0 ? 'Delete Data' : 
                       deleteConfirmStage === 1 ? 'Clear Local Vault?' : 
                       'Confirm Erase'}
                    </span>
                </button>
                
                {deleteConfirmStage > 0 && (
                  <button 
                    onClick={() => { setDeleteConfirmStage(0); setConfirmText(''); }}
                    className="w-full mt-2 text-[10px] text-slate-500 font-bold uppercase hover:text-white"
                  >
                    Cancel
                  </button>
                )}
            </div>
        </div>
    </Widget>
  );
};