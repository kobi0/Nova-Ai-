import React, { useEffect, useState, useRef } from 'react';
import { Task, CalendarEvent, AssistantPersona } from '../types';
import { aiService } from '../services/aiService';

function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


interface ReminderHandlerProps {
  tasks: Task[];
  events: CalendarEvent[];
  persona: AssistantPersona;
}

export const ReminderHandler: React.FC<ReminderHandlerProps> = ({ tasks, events, persona }) => {
  const [triggeredReminders, setTriggeredReminders] = useState<Set<string>>(new Set());
  const audioContextRef = useRef<AudioContext | null>(null);
  
  const parseDateTime = (item: Task | CalendarEvent): Date | null => {
    const now = new Date();
    let targetDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let timeString: string;

    if ('date' in item) { 
      targetDate = new Date(item.date);
      timeString = item.time;
    } else {
      if (!item.due) return null;
      const parts = item.due.split(',').map(p => p.trim());
      if (parts.length < 2) return null;
      const dayPart = parts[0].toLowerCase();
      timeString = parts[1];
      if (dayPart === 'tomorrow') targetDate.setDate(now.getDate() + 1);
      else if (dayPart !== 'today') return null;
    }
    
    const timeParts = timeString.match(/(\d+):(\d+)\s?(AM|PM)/i);
    if (!timeParts) return null;

    let hours = parseInt(timeParts[1], 10);
    const minutes = parseInt(timeParts[2], 10);
    const period = timeParts[3].toUpperCase();
    if (period === 'PM' && hours < 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;

    const finalDateTime = new Date(targetDate);
    finalDateTime.setHours(hours, minutes, 0, 0);
    return finalDateTime;
  };

  const isTimeForReminder = (item: Task | CalendarEvent): boolean => {
    const dueDateTime = parseDateTime(item);
    if (!dueDateTime) return false;
    const now = new Date();
    const timeDifference = dueDateTime.getTime() - now.getTime();
    return timeDifference > 0 && timeDifference <= 60000;
  };

  const sendNotification = (title: string, options: NotificationOptions) => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'show-notification', payload: { title, options } });
    } else {
        new Notification(title, options);
    }
  };

  const speak = async (text: string) => {
    try {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const audioCtx = audioContextRef.current;
        if (audioCtx.state === 'suspended') {
            await audioCtx.resume().catch(() => {});
        }
        const voiceName = persona === 'Odogwu' ? 'Puck' : 'Zephyr';
        const base64Audio = await aiService.generateSpeech(text, {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } }
        });
        
        if (base64Audio && audioContextRef.current) {
            const audioBuffer = await decodeAudioData(decode(base64Audio), audioContextRef.current, 24000, 1);
            const source = audioContextRef.current.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioContextRef.current.destination);
            source.start();
        }
    } catch (error) {
        console.error("Error speaking reminder:", error);
    }
  };

  const triggerReminder = (item: Task | CalendarEvent) => {
    const isEvent = 'date' in item;
    const key = isEvent ? `event-${item.id}` : `task-${item.id}`;
    if (triggeredReminders.has(key)) return;
    setTriggeredReminders(prev => new Set(prev).add(key));

    if (item.reminder === 'vibration') {
        sendNotification('🔒 Private Reminder', {
            body: 'Tap to unlock and view your sensitive event.',
            data: { reminderId: key, isPrivate: true },
            tag: key,
            renotify: true,
        } as any);
    } else if (item.reminder === 'voice') {
        const reminderText = isEvent ? `Reminder for your event: ${item.title} at ${item.time}` : `Reminder for your task: ${item.text}`;
        speak(reminderText);
        sendNotification('Nova Reminder', {
            body: reminderText,
            data: { reminderId: key, isPrivate: false },
            tag: key,
            renotify: true,
        } as any);
    }
  };
  
  useEffect(() => {
    const interval = setInterval(() => {
      if (Notification.permission !== 'granted') return;
      const allItems: (Task | CalendarEvent)[] = [...tasks, ...events];
      for (const item of allItems) {
        if ('completed' in item && item.completed) continue;
        if (item.reminder && item.reminder !== 'none' && isTimeForReminder(item)) triggerReminder(item);
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [tasks, events, triggeredReminders]);

  return null;
};