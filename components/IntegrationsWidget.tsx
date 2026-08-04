import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Integration } from '../types';
import { Widget } from './Widget';
import { LinkIcon, PlusIcon, SyncIcon, PencilIcon, IconMap, CheckmarkIcon, XIcon } from './icons/Icons';

interface IntegrationsWidgetProps {
  integrations: Integration[];
  onConnectClick: (integration: Integration) => void;
  onDisconnectClick: (id: string) => void;
  onAddIntegration: (name: string) => void;
  onUpdateIntegrationName: (id: string, newName: string) => void;
  onSyncCalendar: () => void;
  onSyncContacts: () => void;
  calendarSyncStatus: 'idle' | 'syncing' | 'synced';
  contactsSyncStatus: 'idle' | 'syncing' | 'synced';
  isDeviceSynced: boolean;
  isPremium: boolean;
  className?: string;
}

const FREE_TIER_LIMIT = 3;

export const IntegrationsWidget: React.FC<IntegrationsWidgetProps> = ({ integrations, onConnectClick, onDisconnectClick, onAddIntegration, onUpdateIntegrationName, onSyncCalendar, onSyncContacts, calendarSyncStatus, contactsSyncStatus, isDeviceSynced, isPremium, className }) => {
  const [newIntegrationName, setNewIntegrationName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const connectedCount = integrations.filter(i => i.connected).length;
  const atFreeLimit = !isPremium && connectedCount >= FREE_TIER_LIMIT;

  const handleAddClick = () => {
    if (atFreeLimit) return;
    onAddIntegration(newIntegrationName);
    setNewIntegrationName('');
  };

  const handleEdit = (integration: Integration) => {
    setEditingId(integration.id);
    setEditingName(integration.name);
  };
  
  const handleSaveEdit = () => {
    if (editingId) {
        onUpdateIntegrationName(editingId, editingName);
    }
    setEditingId(null);
    setEditingName('');
  };
  
  const getSyncButtonText = () => {
    switch (calendarSyncStatus) {
        case 'syncing': return 'Syncing...';
        case 'synced': return 'Synced!';
        default: return 'Sync';
    }
  }

  const isAnySyncing = calendarSyncStatus === 'syncing' || contactsSyncStatus === 'syncing';

  return (
    <>
      <Widget title="Integrations" icon={<LinkIcon />} className={className}>
        <div className="space-y-4">
          {isAnySyncing && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-2xl flex items-center space-x-3 mb-2"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-blue-400/30 blur-md rounded-full animate-pulse" />
                <SyncIcon className="h-4 w-4 text-blue-400 animate-spin" />
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Neural Stream Active</p>
                <p className="text-[8px] text-blue-400/80 font-bold uppercase tracking-[0.2em] mt-1">
                  {calendarSyncStatus === 'syncing' ? 'Synchronizing Cloud Intelligence...' : 'Orchestrating Social Graph...'}
                </p>
              </div>
            </motion.div>
          )}
          <div className="space-y-3">
          {integrations.map(integration => {
            const IconComponent = IconMap[integration.icon];
            const isConnected = integration.connected || (integration.id === 'mobile-device' && isDeviceSynced);
            
            return (
                <div key={integration.id} className="group flex flex-col bg-slate-800/30 backdrop-blur-md p-5 rounded-2xl border border-white/5 shadow-xl hover:shadow-blue-500/5 hover:border-white/10 transition-all duration-500 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center min-w-0 flex-1">
                        <div className={`mr-4 flex-shrink-0 p-3 rounded-xl transition-all duration-500 ${isConnected ? 'bg-blue-500/10 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.15)]' : 'bg-slate-900/50 text-slate-600 border border-white/5'}`}>
                            {IconComponent && <IconComponent className="h-6 w-6" />}
                        </div>
                        {editingId === integration.id ? (
                            <input 
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                onBlur={handleSaveEdit}
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                                className="bg-slate-900/50 text-white rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-blue-500/50 w-full border border-white/10 backdrop-blur-sm"
                                autoFocus
                            />
                        ) : (
                            <div className="flex flex-col min-w-0">
                                <span className="text-slate-100 font-bold tracking-tight truncate">{integration.name}</span>
                                {integration.id === 'google-calendar' && !isConnected && (
                                    <p className="text-[10px] text-slate-500 mt-0.5 font-medium">Sync your Google Calendar</p>
                                )}
                                {integration.id === 'mobile-device' && !isConnected && (
                                    <div className="relative mt-4 p-5 bg-blue-500/[0.02] backdrop-blur-3xl rounded-[2rem] border border-blue-500/20 overflow-hidden group/card shadow-[inset_0_0_30px_rgba(59,130,246,0.05)]">
                                        {/* Animated Background Gradients */}
                                        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-indigo-500/10 pointer-events-none" />
                                        <motion.div 
                                            animate={{ 
                                                opacity: [0.3, 0.6, 0.3],
                                                scale: [1, 1.1, 1]
                                            }}
                                            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                            className="absolute -top-10 -right-10 w-32 h-32 bg-blue-400/10 blur-3xl rounded-full"
                                        />
                                        
                                        <div className="flex items-start justify-between relative z-10">
                                            <div className="flex items-center space-x-4">
                                                <div className="relative">
                                                    <div className="absolute inset-0 bg-blue-400/20 blur-lg rounded-full animate-pulse" />
                                                    <div className="relative p-2.5 bg-slate-950 rounded-xl border border-blue-500/30">
                                                        <SyncIcon className="h-4 w-4 text-blue-400 animate-spin-slow" />
                                                    </div>
                                                </div>
                                                <div className="flex flex-col">
                                                    <div className="flex items-center space-x-2">
                                                        <span className="text-[10px] text-white font-black uppercase tracking-[0.25em]">Nova Core Link</span>
                                                        <span className="px-1.5 py-0.5 bg-emerald-500/20 border border-emerald-500/30 rounded text-[7px] font-black text-emerald-400 uppercase tracking-widest">Ready</span>
                                                    </div>
                                                    <p className="text-[8px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">Identity Verification Protocol v4.2</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Signal Strength Visualizer */}
                                        <div className="mt-5 flex items-end space-x-1 h-4">
                                            {[0.4, 0.7, 0.5, 0.9, 0.6, 0.8, 0.4].map((h, i) => (
                                                <motion.div 
                                                    key={i}
                                                    animate={{ height: [`${h * 100}%`, `${(h * 0.5 + 0.2) * 100}%`, `${h * 100}%`] }}
                                                    transition={{ duration: 1.5 + i * 0.2, repeat: Infinity, ease: "easeInOut" }}
                                                    className="w-1 bg-blue-500/40 rounded-full"
                                                />
                                            ))}
                                            <span className="text-[7px] text-slate-600 font-black uppercase tracking-widest ml-2 mb-0.5">Signal: Optimized</span>
                                        </div>

                                        <div className="mt-5 pt-4 border-t border-blue-500/10 flex items-center justify-between relative z-10">
                                            <div className="flex items-center space-x-3">
                                                <div className="flex -space-x-1.5">
                                                    {[1, 2, 3].map(i => (
                                                        <div key={i} className="w-4 h-4 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center overflow-hidden">
                                                            <div className="w-full h-full bg-gradient-to-br from-blue-400/20 to-indigo-400/20 animate-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
                                                        </div>
                                                    ))}
                                                </div>
                                                <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest">3 Nodes Active</span>
                                            </div>
                                            <div className="flex items-center space-x-1.5">
                                                <div className="w-1 h-1 rounded-full bg-blue-500 shadow-[0_0_5px_rgba(59,130,246,1)]" />
                                                <span className="text-[7px] text-blue-400/60 font-black uppercase tracking-widest">Secure Bridge</span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                {isConnected && (
                                    <div className="flex items-center mt-1 space-x-1.5">
                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
                                        <span className="text-[9px] text-blue-400 font-black uppercase tracking-widest">Active Connection</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        {isConnected ? (
                            <div className="flex flex-col items-end space-y-2">
                                <div className="flex items-center space-x-2">
                                    {(integration.id === 'google-calendar' && calendarSyncStatus === 'syncing') && (
                                        <SyncIcon className="w-3 h-3 text-blue-400 animate-spin" />
                                    )}
                                    <span className={`px-3 py-1 border rounded-lg text-[9px] font-black uppercase tracking-widest shadow-sm ${
                                        (integration.id === 'google-calendar' && calendarSyncStatus === 'syncing')
                                            ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                                            : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                                    }`}>
                                        {(integration.id === 'google-calendar' && calendarSyncStatus === 'syncing') ? 'Syncing...' : 'Connected'}
                                    </span>
                                </div>
                                <div className="flex space-x-2">
                                    {integration.id === 'google-calendar' && (
                                        <button 
                                            onClick={onSyncCalendar}
                                            disabled={calendarSyncStatus === 'syncing'}
                                            className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:bg-blue-500/20 transition-all active:scale-95 disabled:opacity-50"
                                            title="Sync Calendar"
                                        >
                                            <SyncIcon className={`w-3 h-3 ${calendarSyncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                                        </button>
                                    )}
                                    <button 
                                        onClick={() => onDisconnectClick(integration.id)} 
                                        className="px-3 py-1.5 text-[8px] font-black uppercase tracking-[0.1em] rounded-lg bg-slate-900/50 text-red-400/80 border border-red-500/10 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition-all duration-300 active:scale-95 whitespace-nowrap"
                                    >
                                        End Connection
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={() => onConnectClick(integration)}
                                disabled={integration.id === 'google-calendar' && calendarSyncStatus === 'syncing'}
                                className={`px-5 py-2 text-[9px] font-black uppercase tracking-[0.15em] rounded-xl transition-all duration-500 flex items-center space-x-2 ${
                                    integration.id === 'mobile-device' 
                                    ? 'bg-blue-600 text-white shadow-[0_10px_20px_rgba(37,99,235,0.2)] hover:shadow-[0_15px_30px_rgba(37,99,235,0.4)] hover:-translate-y-0.5 active:translate-y-0' 
                                    : 'bg-slate-900/50 border border-white/5 text-slate-500 hover:bg-blue-600 hover:text-white hover:border-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.2)] active:scale-95'
                                }`}
                            >
                                {integration.id === 'google-calendar' && calendarSyncStatus === 'syncing' ? (
                                    <>
                                        <SyncIcon className="w-3 h-3 animate-spin" />
                                        <span>Syncing...</span>
                                    </>
                                ) : (
                                    isConnected ? 'Connected' : (integration.id === 'mobile-device' ? 'Initialize Link' : (integration.id === 'google-calendar' ? 'Link Google Account' : 'Connect'))
                                )}
                            </button>
                        )}
                        {integration.id.startsWith('custom-') && !editingId && (
                            <button onClick={() => handleEdit(integration)} className="text-slate-500 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity p-2">
                                <PencilIcon className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>

                {isConnected && (
                    <div className="flex items-center justify-between pt-3 border-t border-white/5">
                        <div className="flex items-center space-x-2">
                            {integration.id === 'google-calendar' && (
                                <button onClick={onSyncCalendar} disabled={calendarSyncStatus !== 'idle'} className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 text-[10px] font-black uppercase tracking-widest py-2 px-4 rounded-xl border border-blue-500/20 transition-all disabled:opacity-50 disabled:cursor-wait flex items-center group/btn">
                                    <SyncIcon className={`h-3.5 w-3.5 mr-2 transition-transform duration-500 ${calendarSyncStatus === 'syncing' ? 'animate-spin' : 'group-hover/btn:rotate-180'}`} />
                                    {getSyncButtonText()}
                                </button>
                            )}
                            {integration.id === 'mobile-device' && (
                                <button 
                                    onClick={onSyncContacts} 
                                    disabled={contactsSyncStatus === 'syncing'}
                                    className="relative group/sync overflow-hidden bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 text-white text-[9px] font-black uppercase tracking-[0.2em] py-2 px-5 rounded-xl border border-blue-500/40 transition-all duration-500 flex items-center shadow-[0_0_15px_rgba(59,130,246,0.15)] hover:shadow-[0_0_25px_rgba(59,130,246,0.25)] active:scale-95 group disabled:opacity-50"
                                >
                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover/sync:translate-x-full transition-transform duration-1000" />
                                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.2)_0%,transparent_70%)]" />
                                    <SyncIcon className={`h-3.5 w-3.5 mr-2.5 transition-transform duration-700 ${contactsSyncStatus === 'syncing' ? 'animate-spin' : 'group-hover/sync:rotate-180'} text-blue-400 group-hover:text-white`} />
                                    <span className="relative z-10 drop-shadow-sm">{contactsSyncStatus === 'syncing' ? 'Syncing...' : 'Sync Device'}</span>
                                    
                                    {/* Animated Border Glow */}
                                    <div className="absolute inset-0 rounded-xl border border-white/0 group-hover:border-white/20 transition-colors duration-500" />
                                </button>
                            )}
                        </div>
                        
                        <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-800/50 rounded-lg border border-white/5">
                            <CheckmarkIcon className="h-3 w-3 text-green-400" />
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-tighter">Verified</span>
                        </div>
                    </div>
                )}
                </div>
            )
          })}
        </div>
        <div className="mt-4 pt-4 border-t border-gray-700">
          {atFreeLimit ? (
             <div className="text-center p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-yellow-400 text-sm">Upgrade to Pro to add more integrations.</p>
             </div>
          ) : (
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={newIntegrationName}
                onChange={(e) => setNewIntegrationName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddClick()}
                placeholder="Add new service..."
                className="flex-grow bg-gray-900/70 border border-black/20 shadow-inner text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0"
              />
              <button
                onClick={handleAddClick}
                disabled={!newIntegrationName.trim()}
                className="bg-gradient-to-b from-blue-500 to-blue-600 text-white font-bold p-2.5 rounded-lg transition-all duration-200 border-b-4 border-blue-700 hover:from-blue-400 hover:to-blue-500 active:border-b-0 active:translate-y-1 flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed disabled:active:translate-y-0"
              >
                <PlusIcon className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
        </div>
      </Widget>
    </>
  );
};