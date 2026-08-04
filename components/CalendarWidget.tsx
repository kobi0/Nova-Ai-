
import React, { useState } from 'react';
import { CalendarEvent, ReminderType } from '../types';
import { Widget } from './Widget';
import { CalendarIcon, PencilIcon, PlusIcon, VibrateIcon, BellIcon } from './icons/Icons';

interface CalendarWidgetProps {
  events: CalendarEvent[];
  onAddEvent: (event: Omit<CalendarEvent, 'id' | 'color'>) => void;
  onUpdateEvent: (id: number, data: Partial<CalendarEvent>) => void;
  updateCount?: number;
  onExpand?: () => void;
}

const colorToGradient = (color: string) => {
    switch (color) {
        case 'bg-blue-500': return 'from-blue-500 to-blue-600';
        case 'bg-green-500': return 'from-green-500 to-green-600';
        case 'bg-purple-500': return 'from-purple-500 to-purple-600';
        case 'bg-red-500': return 'from-red-500 to-red-600';
        case 'bg-indigo-500': return 'from-indigo-500 to-indigo-600';
        case 'bg-yellow-500': return 'from-yellow-400 to-yellow-500';
        default: return 'from-slate-500 to-slate-600';
    }
}

const ReminderControls: React.FC<{ reminder: ReminderType; onSetReminder: (reminder: ReminderType) => void; }> = ({ reminder, onSetReminder }) => {
    return (
        <div className="flex items-center space-x-2">
            <button 
                title="Vibration Reminder (for sensitive & private events)"
                onClick={() => onSetReminder(reminder === 'vibration' ? 'none' : 'vibration')} 
                className={`transition-colors ${reminder === 'vibration' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
            >
                <VibrateIcon className="h-5 w-5" />
            </button>
            <button 
                title="Voice Reminder"
                onClick={() => onSetReminder(reminder === 'voice' ? 'none' : 'voice')} 
                className={`transition-colors ${reminder === 'voice' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
            >
                <BellIcon className="h-5 w-5" />
            </button>
        </div>
    );
};

const EventItem: React.FC<{ event: CalendarEvent; onUpdate: (id: number, data: Partial<CalendarEvent>) => void }> = ({ event, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(event.title);
    const [time, setTime] = useState(event.time);

    const handleSave = () => {
        onUpdate(event.id, { title, time });
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleSave();
        } else if (e.key === 'Escape') {
            setIsEditing(false);
            setTitle(event.title);
            setTime(event.time);
        }
    };

    return (
        <div className="group flex items-center">
            <div className="w-24 text-right mr-4 font-semibold text-slate-300">
                {isEditing ? (
                    <input
                        type="text"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={handleSave}
                        className="w-full bg-slate-700 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                    />
                ) : (
                    event.time
                )}
            </div>
            <div className={`flex-grow p-3 rounded-lg bg-gradient-to-br ${colorToGradient(event.color)} text-white shadow-lg border-t border-white/20 group-hover:scale-[1.02] transition-transform duration-200 flex justify-between items-center`}>
                {isEditing ? (
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={handleSave}
                        className="bg-transparent w-full focus:outline-none placeholder-white/70"
                    />
                ) : (
                    <span>{event.title}</span>
                )}
                <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    {!isEditing && (
                        <button onClick={() => setIsEditing(true)} className="text-white/70 hover:text-white">
                            <PencilIcon className="h-4 w-4" />
                        </button>
                    )}
                    <ReminderControls 
                        reminder={event.reminder || 'none'}
                        onSetReminder={(r) => onUpdate(event.id, { reminder: r })}
                    />
                </div>
            </div>
        </div>
    );
};


export const CalendarWidget: React.FC<CalendarWidgetProps> = ({ events, onAddEvent, onUpdateEvent, updateCount, onExpand }) => {
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventTime, setNewEventTime] = useState('');
  const [newEventDay, setNewEventDay] = useState<'today' | 'tomorrow'>('today');
  const [newReminder, setNewReminder] = useState<ReminderType>('none');

  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  const isSameDay = (d1: Date, d2: Date) => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  }
  
  const handleAddEvent = () => {
    const targetDate = newEventDay === 'today' ? today : tomorrow;
    onAddEvent({ title: newEventTitle, time: newEventTime, date: targetDate, reminder: newReminder });
    setNewEventTitle('');
    setNewEventTime('');
    setNewReminder('none');
  };

  const todaysEvents = events.filter(e => isSameDay(new Date(e.date), today)).sort((a, b) => new Date(`1970/01/01 ${a.time}`).getTime() - new Date(`1970/01/01 ${b.time}`).getTime());
  const tomorrowsEvents = events.filter(e => isSameDay(new Date(e.date), tomorrow)).sort((a, b) => new Date(`1970/01/01 ${a.time}`).getTime() - new Date(`1970/01/01 ${b.time}`).getTime());

  return (
    <Widget title="Schedule" icon={<CalendarIcon />} updateCount={updateCount} onExpand={onExpand}>
      <div className="space-y-4">
        {todaysEvents.length > 0 && (
          <div>
            <h4 className="text-md font-bold text-slate-300 mb-3 border-b border-slate-700 pb-1">Today</h4>
            <div className="space-y-4">
              {todaysEvents.map(event => <EventItem key={event.id} event={event} onUpdate={onUpdateEvent} />)}
            </div>
          </div>
        )}
        
        {tomorrowsEvents.length > 0 && (
          <div className="mt-6">
            <h4 className="text-md font-bold text-slate-300 mb-3 border-b border-slate-700 pb-1">Tomorrow</h4>
            <div className="space-y-4">
              {tomorrowsEvents.map(event => <EventItem key={event.id} event={event} onUpdate={onUpdateEvent} />)}
            </div>
          </div>
        )}

        {todaysEvents.length === 0 && tomorrowsEvents.length === 0 && (
          <p className="text-slate-400 text-center pt-4">No upcoming events.</p>
        )}
      </div>

       <div className="mt-4 pt-4 border-t border-slate-700 space-y-2">
            <div className="flex items-center space-x-2">
                <input
                    type="text"
                    value={newEventTitle}
                    onChange={(e) => setNewEventTitle(e.target.value)}
                    placeholder="Event title"
                    className="flex-grow bg-slate-700/50 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                    type="text"
                    value={newEventTime}
                    onChange={(e) => setNewEventTime(e.target.value)}
                    placeholder="10:00 AM"
                    className="w-28 bg-slate-700/50 text-white rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
            </div>
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <label className="flex items-center space-x-2 cursor-pointer">
                        <input type="radio" name="eventDay" value="today" checked={newEventDay === 'today'} onChange={() => setNewEventDay('today')} className="form-radio bg-slate-700 border-slate-600 text-blue-500 focus:ring-blue-500"/>
                        <span className="text-sm text-slate-300">Today</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                        <input type="radio" name="eventDay" value="tomorrow" checked={newEventDay === 'tomorrow'} onChange={() => setNewEventDay('tomorrow')} className="form-radio bg-slate-700 border-slate-600 text-blue-500 focus:ring-blue-500"/>
                        <span className="text-sm text-slate-300">Tomorrow</span>
                    </label>
                </div>
                 <div className="flex items-center space-x-2">
                    <ReminderControls reminder={newReminder} onSetReminder={setNewReminder} />
                    <button
                        onClick={handleAddEvent}
                        disabled={!newEventTitle || !newEventTime}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold p-2 rounded-lg transition-colors flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Add Event"
                    >
                        <PlusIcon className="h-5 w-5" />
                    </button>
                </div>
            </div>
      </div>
    </Widget>
  );
};
