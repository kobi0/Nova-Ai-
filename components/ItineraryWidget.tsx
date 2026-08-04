import React, { useState } from 'react';
import { CalendarEvent } from '../types';
import { Widget } from './Widget';
import { ItineraryIcon, PlusIcon, PencilIcon, TrashIcon, CheckmarkIcon, XIcon } from './icons/Icons';

interface ItineraryWidgetProps {
  events: CalendarEvent[];
  className?: string;
  onAddEvent: (event: Omit<CalendarEvent, 'id' | 'color'>) => void;
  onUpdateEvent: (id: number, data: Partial<CalendarEvent>) => void;
  onDeleteEvent: (id: number) => void;
  updateCount?: number;
  onExpand?: () => void;
}

const formatDateHeader = (date: Date): string => {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    if (date.toDateString() === today.toDateString()) return "Today";
    if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";
    
    return date.toLocaleDateString('en-US', { weekday: 'long' });
};

const EventRow: React.FC<{
    event: CalendarEvent;
    onUpdate: (id: number, data: Partial<CalendarEvent>) => void;
    onDelete: (id: number) => void;
}> = ({ event, onUpdate, onDelete }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState(event.title);
    const [time, setTime] = useState(event.time);

    const handleSave = () => {
        if (title.trim() && time.trim()) {
            onUpdate(event.id, { title, time });
        }
        setIsEditing(false);
    };

    const handleCancel = () => {
        setTitle(event.title);
        setTime(event.time);
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSave();
        if (e.key === 'Escape') handleCancel();
    };

    return (
        <li className="group flex items-center" onDoubleClick={() => setIsEditing(true)}>
            {isEditing ? (
                 <div className="flex items-center flex-grow">
                    <input
                        type="text"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        onKeyDown={handleKeyDown}
                        className="w-20 bg-slate-700 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 mr-3 text-sm"
                        autoFocus
                    />
                    <div className="flex-grow flex items-center">
                        <span className={`w-2 h-2 rounded-full ${event.color} mr-3`}></span>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="bg-slate-700 w-full rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    <button onClick={handleSave} className="p-2 text-green-400 hover:text-green-300"><CheckmarkIcon className="h-4 w-4" /></button>
                    <button onClick={handleCancel} className="p-2 text-red-400 hover:text-red-300"><XIcon className="h-4 w-4" /></button>
                </div>
            ) : (
                <>
                    <div className="w-20 text-right mr-3 font-semibold text-sm text-gray-400">{event.time}</div>
                    <div className="flex-grow flex items-center">
                        <span className={`w-2 h-2 rounded-full ${event.color} mr-3`}></span>
                        <span className="text-gray-200">{event.title}</span>
                    </div>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setIsEditing(true)} className="p-2 text-slate-400 hover:text-white"><PencilIcon className="h-4 w-4"/></button>
                        <button onClick={() => onDelete(event.id)} className="p-2 text-slate-400 hover:text-red-400"><TrashIcon className="h-4 w-4"/></button>
                    </div>
                </>
            )}
        </li>
    );
};

const AddEventForm: React.FC<{
    date: Date;
    onAdd: (event: Omit<CalendarEvent, 'id' | 'color'>) => void;
}> = ({ date, onAdd }) => {
    const [isAdding, setIsAdding] = useState(false);
    const [title, setTitle] = useState('');
    const [time, setTime] = useState('');

    const handleAdd = () => {
        if (title.trim() && time.trim()) {
            onAdd({ title, time, date });
            setTitle('');
            setTime('');
            setIsAdding(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleAdd();
        if (e.key === 'Escape') setIsAdding(false);
    };

    if (!isAdding) {
        return (
            <button onClick={() => setIsAdding(true)} className="w-full text-left text-sm text-slate-400 hover:text-white flex items-center space-x-2 p-2 rounded-md hover:bg-slate-700/50">
                <PlusIcon className="h-4 w-4" />
                <span>Add Event</span>
            </button>
        )
    }

    return (
        <div className="flex items-center space-x-2 p-1 bg-slate-700/50 rounded-lg">
            <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="8:00 AM"
                className="w-24 bg-slate-900/70 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                autoFocus
            />
            <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="New event..."
                className="flex-grow bg-slate-900/70 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            />
            <button onClick={handleAdd} className="p-2 text-green-400 hover:text-green-300"><CheckmarkIcon className="h-4 w-4" /></button>
            <button onClick={() => setIsAdding(false)} className="p-2 text-red-400 hover:text-red-300"><XIcon className="h-4 w-4" /></button>
        </div>
    );
};


export const ItineraryWidget: React.FC<ItineraryWidgetProps> = ({ events, className, onAddEvent, onUpdateEvent, onDeleteEvent, updateCount, onExpand }) => {
    const nextSevenDays = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() + i);
        return date;
    });

    const eventsByDay = nextSevenDays.map(day => ({
        date: day,
        events: events
            .filter(event => new Date(event.date).toDateString() === day.toDateString())
            .sort((a, b) => new Date(`1970/01/01 ${a.time}`).getTime() - new Date(`1970/01/01 ${b.time}`).getTime())
    }));

    return (
        <Widget title="Weekly Itinerary" icon={<ItineraryIcon />} className={className} updateCount={updateCount} onExpand={onExpand}>
            <div className="space-y-6">
                {eventsByDay.map(({ date, events: dayEvents }) => (
                    <div key={date.toISOString()}>
                        <h4 className="text-md font-bold text-gray-300 mb-2 border-b border-gray-700 pb-1 flex justify-between items-center">
                            <span>{formatDateHeader(date)}</span>
                            <span className="text-xs font-normal text-gray-500">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                        </h4>
                        {dayEvents.length > 0 ? (
                            <ul className="space-y-2">
                                {dayEvents.map(event => (
                                    <EventRow
                                        key={event.id}
                                        event={event}
                                        onUpdate={onUpdateEvent}
                                        onDelete={onDeleteEvent}
                                    />
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-gray-500 pl-4 py-2">No events scheduled.</p>
                        )}
                        <div className="mt-2">
                            <AddEventForm date={date} onAdd={onAddEvent} />
                        </div>
                    </div>
                ))}
            </div>
        </Widget>
    );
};