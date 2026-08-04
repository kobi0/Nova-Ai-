import React, { useState } from 'react';
import { ScheduledCall } from '../types';
import { Widget } from './Widget';
import { PhoneOutgoingIcon, XIcon, PencilIcon, PlusIcon } from './icons/Icons';

interface ScheduledCallsWidgetProps {
  calls: ScheduledCall[];
  onAddCall: (contactName: string, time: string) => void;
  onUpdateCall: (id: number, data: Partial<ScheduledCall>) => void;
  onDeleteCall: (id: number) => void;
  className?: string;
  updateCount?: number;
  onExpand?: () => void;
}

const CallItem: React.FC<{ call: ScheduledCall; onUpdate: (id: number, data: Partial<ScheduledCall>) => void; onDelete: (id: number) => void; }> = ({ call, onUpdate, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [contactName, setContactName] = useState(call.contactName);
    const [time, setTime] = useState(call.time);

    const handleSave = () => {
        if (contactName.trim() && time.trim()) {
            onUpdate(call.id, { contactName, time });
        }
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSave();
        if (e.key === 'Escape') setIsEditing(false);
    };

    return (
        <div className="group flex items-center justify-between bg-gray-700/40 p-3 rounded-lg border border-transparent hover:border-blue-500/30 transition-colors">
            {isEditing ? (
                <div className="flex items-center gap-2 flex-grow">
                    <input value={contactName} onChange={e => setContactName(e.target.value)} onKeyDown={handleKeyDown} onBlur={handleSave} className="flex-grow bg-gray-900/70 border border-black/20 shadow-inner text-white rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0" autoFocus />
                    <input value={time} onChange={e => setTime(e.target.value)} onKeyDown={handleKeyDown} onBlur={handleSave} className="w-36 bg-gray-900/70 border border-black/20 shadow-inner text-white rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
            ) : (
                <>
                    <div>
                        <p className="font-semibold text-gray-200">{call.contactName}</p>
                        <p className="text-sm text-blue-400">{call.time}</p>
                    </div>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         <button onClick={() => setIsEditing(true)} className="text-gray-400 hover:text-white p-1.5 rounded-full hover:bg-gray-600/50 transition-colors"><PencilIcon className="h-4 w-4"/></button>
                        <button onClick={() => onDelete(call.id)} className="text-gray-400 hover:text-red-500 p-1.5 rounded-full hover:bg-red-500/10 transition-colors"><XIcon className="h-5 w-5" /></button>
                    </div>
                </>
            )}
        </div>
    );
};

const AddCallForm: React.FC<{ onAdd: (contactName: string, time: string) => void }> = ({ onAdd }) => {
    const [contactName, setContactName] = useState('');
    const [time, setTime] = useState('');

    const handleAdd = () => {
        if (contactName.trim() && time.trim()) {
            onAdd(contactName, time);
            setContactName('');
            setTime('');
        }
    };
    
    return (
        <div className="flex items-center gap-2">
            <input value={contactName} onChange={e => setContactName(e.target.value)} placeholder="Contact Name" className="flex-grow bg-gray-900/70 border border-black/20 shadow-inner text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-0" />
            <input value={time} onChange={e => setTime(e.target.value)} placeholder="Time (e.g., 7 PM)" className="w-36 bg-gray-900/70 border border-black/20 shadow-inner text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button onClick={handleAdd} className="bg-gradient-to-b from-blue-500 to-blue-600 text-white font-bold p-2.5 rounded-lg transition-all duration-200 border-b-4 border-blue-700 hover:from-blue-400 hover:to-blue-500 active:border-b-0 active:translate-y-1 flex items-center justify-center"><PlusIcon className="h-5 w-5"/></button>
        </div>
    );
};

export const ScheduledCallsWidget: React.FC<ScheduledCallsWidgetProps> = ({ calls, onAddCall, onUpdateCall, onDeleteCall, className, updateCount, onExpand }) => {
  return (
    <Widget title="Scheduled Calls" icon={<PhoneOutgoingIcon />} className={className} updateCount={updateCount} onExpand={onExpand}>
      <div className="space-y-3">
        {calls.length > 0 ? (
          calls.map(call => (
            <CallItem 
              key={call.id} 
              call={call} 
              onUpdate={onUpdateCall}
              onDelete={onDeleteCall}
            />
          ))
        ) : (
          <p className="text-gray-500 text-center py-4">No calls scheduled.</p>
        )}
      </div>
      <div className="mt-4 pt-4 border-t border-gray-700">
        <AddCallForm onAdd={onAddCall} />
      </div>
    </Widget>
  );
};