import React, { useState } from 'react';
import { KeyDate, SyncedContact } from '../types';
import { Widget } from './Widget';
import { GiftIcon, PlusIcon } from './icons/Icons';

interface KeyDatesWidgetProps {
  keyDates: KeyDate[];
  syncedContacts: SyncedContact[];
  onAddKeyDate: (date: Omit<KeyDate, 'id'>) => void;
}

const formatDate = (date: Date) => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const keyDate = new Date(date);
    keyDate.setHours(0,0,0,0);
    const diffTime = keyDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Past';
    if (diffDays === 0) return 'Today!';
    if (diffDays === 1) return 'Tomorrow';
    return `in ${diffDays} days`;
};

export const KeyDatesWidget: React.FC<KeyDatesWidgetProps> = ({ keyDates, syncedContacts, onAddKeyDate }) => {
    const upcomingDates = keyDates
        .map(kd => ({...kd, dateObj: new Date(kd.date)}))
        .filter(kd => kd.dateObj >= new Date(new Date().setDate(new Date().getDate() - 1))) // Show today and future
        .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
    
    const [isAdding, setIsAdding] = useState(false);
    const [newContactId, setNewContactId] = useState('');
    const [newName, setNewName] = useState('');
    const [newDate, setNewDate] = useState('');
    const [newType, setNewType] = useState<'birthday' | 'anniversary' | 'custom'>('birthday');
    
    const handleAdd = () => {
        if (!newContactId || !newName || !newDate) return;
        const [year, month, day] = newDate.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        onAddKeyDate({ contactId: newContactId, name: newName, date, type: newType });
        setIsAdding(false);
        // reset form
        setNewContactId('');
        setNewName('');
        setNewDate('');
        setNewType('birthday');
    };

    return (
        <Widget title="Key Dates" icon={<GiftIcon />}>
            <div className="space-y-3">
                {upcomingDates.length > 0 ? (
                    upcomingDates.slice(0, 4).map(kd => {
                        const contact = syncedContacts.find(c => c.id === kd.contactId);
                        return (
                            <div key={kd.id} className="flex items-center justify-between p-2 bg-slate-700/50 rounded-lg">
                                <div className="flex items-center space-x-3">
                                    {contact && <img src={contact.avatar} alt={contact.name} className="w-8 h-8 rounded-full" />}
                                    <div>
                                        <p className="font-semibold text-slate-200">{kd.name}</p>
                                        <p className="text-xs text-slate-400">{kd.dateObj.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</p>
                                    </div>
                                </div>
                                <p className="font-bold text-sm text-blue-300">{formatDate(kd.dateObj)}</p>
                            </div>
                        )
                    })
                ) : (
                    <p className="text-center text-slate-500 py-4">No upcoming dates.</p>
                )}
            </div>
            
            {isAdding && (
                <div className="mt-4 pt-4 border-t border-slate-700 space-y-2 animate-fade-in-up-sm">
                    <select value={newContactId} onChange={e => setNewContactId(e.target.value)} className="w-full select-hyper-realistic">
                        <option value="">Select Contact</option>
                        {syncedContacts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <input type="text" value={newName} onChange={e => setNewName(e.target.value)} placeholder="Event Name (e.g., Birthday)" className="w-full bg-slate-700/50 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className="w-full bg-slate-700/50 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <select value={newType} onChange={e => setNewType(e.target.value as any)} className="w-full select-hyper-realistic">
                        <option value="birthday">Birthday</option>
                        <option value="anniversary">Anniversary</option>
                        <option value="custom">Custom</option>
                    </select>
                    <div className="flex justify-end space-x-2">
                        <button onClick={() => setIsAdding(false)} className="px-3 py-1 text-sm bg-slate-600 hover:bg-slate-500 rounded">Cancel</button>
                        <button onClick={handleAdd} className="px-3 py-1 text-sm bg-blue-600 hover:bg-blue-500 rounded">Save</button>
                    </div>
                </div>
            )}
            
            {!isAdding && (
                <div className="mt-4 pt-4 border-t border-slate-700">
                    <button onClick={() => setIsAdding(true)} className="w-full flex items-center justify-center space-x-2 text-blue-300 hover:text-white bg-blue-500/10 hover:bg-blue-500/20 py-2 rounded-lg transition-colors">
                        <PlusIcon className="h-5 w-5" />
                        <span>Add Key Date</span>
                    </button>
                </div>
            )}
        </Widget>
    );
};
