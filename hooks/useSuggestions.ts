import React, { useState, useEffect } from 'react';
import { Suggestion, CalendarEvent, Task, KeyDate, SyncedContact, CurrentWeather, ForecastDay } from '../types';

export const useSuggestions = (
    events: CalendarEvent[], 
    tasks: Task[],
    keyDates: KeyDate[],
    syncedContacts: SyncedContact[],
    weather: {
        current: CurrentWeather | null;
        forecast: ForecastDay[];
        error: string | null;
    }
): Suggestion[] => {
    const [suggestions, setSuggestions] = useState<Suggestion[]>([]);

    useEffect(() => {
        const newSuggestions: Suggestion[] = [];
        
        // CRITICAL: Robust defensive check for all array inputs
        const safeEvents = Array.isArray(events) ? events : [];
        const safeTasks = Array.isArray(tasks) ? tasks : [];
        const safeKeyDates = Array.isArray(keyDates) ? keyDates : [];
        const safeContacts = Array.isArray(syncedContacts) ? syncedContacts : [];

        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        // Logic 1: Check for a busy morning tomorrow
        const tomorrowsMorningEvents = safeEvents.filter(e => {
            if (!e || !e.date || !e.time) return false;
            const eventDate = new Date(e.date);
            if (eventDate.getFullYear() !== tomorrow.getFullYear() || 
                eventDate.getMonth() !== tomorrow.getMonth() ||
                eventDate.getDate() !== tomorrow.getDate()) {
                return false;
            }
            const timeString = e.time.toUpperCase();
            if (timeString.includes('PM')) return false;
            const [hourStr] = timeString.split(/:| /);
            let hour = parseInt(hourStr, 10);
            if (hour === 12 && timeString.includes('AM')) hour = 0;
            return hour < 12;
        });

        if (tomorrowsMorningEvents.length >= 2) {
            newSuggestions.push({
                id: 1,
                text: "You have a busy morning tomorrow. Shall I add 'Order breakfast' to your tasks for a smooth start?",
                icon: 'LightbulbIcon'
            });
        }

        // Logic 2: Uncompleted tasks before the next meeting today
        const todaysEvents = safeEvents
            .filter(e => e && e.date && new Date(e.date).toDateString() === today.toDateString())
            .sort((a, b) => new Date(`1970/01/01 ${a.time}`).getTime() - new Date(`1970/01/01 ${b.time}`).getTime());
        
        const nextTodaysEvent = todaysEvents.find(event => {
            if (!event || !event.time) return false;
            const timeString = event.time.toUpperCase();
            const [hourStr, minuteStr] = timeString.split(/:| /);
            let hour = parseInt(hourStr, 10);
            const minute = parseInt(minuteStr, 10) || 0;
            if (timeString.includes('PM') && hour < 12) hour += 12;
            if (timeString.includes('AM') && hour === 12) hour = 0;
            const eventTime = new Date(today);
            eventTime.setHours(hour, minute);
            return eventTime > now;
        });

        if (nextTodaysEvent && safeTasks && Array.isArray(safeTasks) && safeTasks.some(t => t && !t.completed)) {
             newSuggestions.push({ 
                id: 2, 
                text: `You have open tasks before your ${nextTodaysEvent.time} meeting today. Want to focus on them?`, 
                icon: 'LightbulbIcon' 
            });
        }
        
        // Logic 3: Upcoming key dates (birthdays)
        const twoWeeksFromNow = new Date();
        twoWeeksFromNow.setDate(new Date().getDate() + 14);

        safeKeyDates.forEach((kd, idx) => {
            if (!kd || !kd.date) return;
            const keyDate = new Date(kd.date);
            if (keyDate > new Date() && keyDate <= twoWeeksFromNow && kd.type === 'birthday') {
                const contact = safeContacts.find(c => c && c.id === kd.contactId);
                if (contact) {
                     newSuggestions.push({
                        id: 1000 + idx, 
                        text: `${contact.name}'s birthday is coming up on ${keyDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}. Need some gift ideas?`,
                        icon: 'GiftIcon'
                    });
                }
            }
        });
        
        // Logic 4: Check-in reminders
        const oneMonthAgo = new Date();
        oneMonthAgo.setDate(new Date().getDate() - 30);
        
        safeContacts.forEach((contact, idx) => {
            if (contact && contact.lastContact && new Date(contact.lastContact) < oneMonthAgo) {
                 newSuggestions.push({
                    id: 2000 + idx,
                    text: `You haven't caught up with ${contact.name} in a while. Want to schedule a call?`,
                    icon: 'PhoneIcon'
                });
            }
        });

        // Logic 5: Contingency planning for weather
        if (weather && Array.isArray(weather.forecast)) {
            const outdoorKeywords = ['park', 'outdoor', 'picnic', 'hike', 'beach'];
            const rainKeywords = ['rain', 'thunderstorm'];
            
            safeEvents.forEach((event, idx) => {
                if (!event || !event.title) return;
                const eventTitle = (event.title || '').toLowerCase();
                const isOutdoor = outdoorKeywords.some(kw => eventTitle.includes(kw));
                if (isOutdoor) {
                    const eventDate = new Date(event.date);
                    const dayOfWeek = eventDate.toLocaleDateString('en-US', { weekday: 'short' });
                    
                    const dayForecast = weather.forecast.find(f => f && f.day === dayOfWeek);

                    if (dayForecast && rainKeywords.some(kw => (dayForecast.icon || '').toLowerCase().includes(kw))) {
                         newSuggestions.push({
                            id: 3000 + idx,
                            text: `Looks like rain is forecast for your event '${event.title}'. Shall I find some indoor alternatives nearby?`,
                            icon: 'LightbulbIcon'
                        });
                    }
                }
            });
        }

        // Use a Set to filter out duplicate suggestions based on text
        const uniqueSuggestions = Array.from(new Map(newSuggestions.map(item => [item.text, item])).values());
        setSuggestions(uniqueSuggestions);

    }, [events, tasks, keyDates, syncedContacts, weather]);

    return suggestions;
}