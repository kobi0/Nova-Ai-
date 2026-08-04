import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { GoogleGenAI, FunctionDeclaration, Type, Modality, LiveServerMessage, Blob } from '@google/genai';
import { getEnv } from '../firebaseConfig';
import { Task, CalendarEvent, AssistantPersona, SyncedContact, UserProfile } from '../types.ts';
import { humanBehaviorEngine } from '../services/humanBehaviorEngine';
import { Widget } from './Widget.tsx';
import { BotIcon, MicIcon, NovaIcon, OdogwuIcon, NovaOdogwuIcon, StopIcon, ChevronDownIcon, CameraIcon, CrosshairIcon } from './icons/Icons.tsx';
import { ArcVisualizer } from './ArcVisualizer.tsx';
import { motion, AnimatePresence } from 'framer-motion';

// --- Audio Helpers ---
function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
  let dataInt16: Int16Array;
  if (data.byteOffset % 2 === 0) {
    dataInt16 = new Int16Array(data.buffer, data.byteOffset, Math.floor(data.byteLength / 2));
  } else {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    dataInt16 = new Int16Array(copy.buffer, 0, Math.floor(copy.byteLength / 2));
  }
  const frameCount = Math.floor(dataInt16.length / numChannels);
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
  }
  return buffer;
}

function resampleTo16k(audioBuffer: Float32Array, inputSampleRate: number): Float32Array {
  if (!inputSampleRate || inputSampleRate === 16000) return audioBuffer;
  const ratio = inputSampleRate / 16000;
  const newLength = Math.floor(audioBuffer.length / ratio);
  const result = new Float32Array(newLength);
  for (let i = 0; i < newLength; i++) {
    const originIndex = i * ratio;
    const indexFloor = Math.floor(originIndex);
    const indexCeil = Math.min(audioBuffer.length - 1, Math.ceil(originIndex));
    const weight = originIndex - indexFloor;
    result[i] = audioBuffer[indexFloor] * (1 - weight) + audioBuffer[indexCeil] * weight;
  }
  return result;
}

function createBlob(data: Float32Array, sampleRate: number = 16000): Blob {
  const pcm16 = sampleRate !== 16000 ? resampleTo16k(data, sampleRate) : data;
  const l = pcm16.length;
  const int16 = new Int16Array(l);
  for (let i = 0; i < l; i++) {
    const s = Math.max(-1, Math.min(1, pcm16[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
}

// --- Tool Declarations ---
const assistantTools: FunctionDeclaration[] = [
    {
        name: "create_task",
        description: "Create a new task for the user.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                text: { type: Type.STRING, description: "The task description." },
                due: { type: Type.STRING, description: "Optional due date/time." },
                priority: { type: Type.STRING, enum: ["urgent", "important", "optional"], description: "Task priority." }
            },
            required: ["text"]
        }
    },
    {
        name: "update_task",
        description: "Update an existing task.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                id: { type: Type.NUMBER, description: "The task ID." },
                text: { type: Type.STRING, description: "New description." },
                completed: { type: Type.BOOLEAN, description: "Completion status." }
            },
            required: ["id"]
        }
    },
    {
        name: "create_event",
        description: "Add an event to the calendar.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING, description: "Event title." },
                time: { type: Type.STRING, description: "Event time (e.g., 10:00 AM)." },
                date: { type: Type.STRING, description: "Event date (YYYY-MM-DD)." }
            },
            required: ["title", "time", "date"]
        }
    },
    {
        name: "save_note",
        description: "Save a personal note or thought.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                content: { type: Type.STRING, description: "The note content." },
                tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Optional tags." }
            },
            required: ["content"]
        }
    },
    {
        name: "set_reminder",
        description: "Set a reminder for a specific time.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                text: { type: Type.STRING, description: "Reminder message." },
                time: { type: Type.STRING, description: "Time for the reminder." }
            },
            required: ["text", "time"]
        }
    },
    {
        name: "search_location",
        description: "Search for a location and show it on the tactical map with triangulation animation.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                location: { type: Type.STRING, description: "The name or address of the location." },
                details: { type: Type.STRING, description: "Optional details about what to look for at the location." }
            },
            required: ["location"]
        }
    },
    {
        name: "get_current_location",
        description: "Get the user's current GPS coordinates. Only available if device sync is active.",
        parameters: {
            type: Type.OBJECT,
            properties: {}
        }
    },
    {
        name: "get_directions",
        description: "Display step-by-step text directions to a destination on the service card.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                destination: { type: Type.STRING, description: "The destination name." },
                directions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of direction steps." }
            },
            required: ["destination", "directions"]
        }
    },
    {
        name: "sync_contacts",
        description: "Sync contacts from the user's device to the application.",
        parameters: {
            type: Type.OBJECT,
            properties: {}
        }
    },
    {
        name: "sync_device",
        description: "Enable full device syncing for location tracking and data access.",
        parameters: {
            type: Type.OBJECT,
            properties: {}
        }
    },
    {
        name: "display_product_info",
        description: "Display an image or photo card and estimated cost for ANY product, car model, vehicle, or item requested by the user. MUST be invoked whenever the user asks to see a picture, image, photo, or visual of something.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING, description: "The exact name of the item or car model requested (e.g., '2023 Toyota Camry')." },
                imageUrl: { type: Type.STRING, description: "Direct image URL for the requested item." },
                cost: { type: Type.STRING, description: "Estimated cost, price range, or 'N/A' if not applicable." }
            },
            required: ["name", "imageUrl", "cost"]
        }
    },
    {
        name: "display_sellers_list",
        description: "Display a list of 5-7 nearby places where a product is sold, with distances and ETAs.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                productName: { type: Type.STRING, description: "The name of the product." },
                sellers: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING, description: "Name of the store/dealership." },
                            address: { type: Type.STRING, description: "Physical address." },
                            distance: { type: Type.STRING, description: "Distance from user (e.g., '5.2 km')." },
                            eta: { type: Type.STRING, description: "Estimated time of arrival (e.g., '12 mins')." },
                            price: { type: Type.STRING, description: "Specific price at this location if available." }
                        },
                        required: ["name", "address", "distance", "eta"]
                    }
                }
            },
            required: ["productName", "sellers"]
        }
    },
    {
        name: "update_preferred_title",
        description: "Update the name or title the user prefers to be addressed by.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                title: { type: Type.STRING, description: "The new preferred name or title (e.g., 'Boss', 'Chief', 'Senior Man')." }
            },
            required: ["title"]
        }
    }
];

// --- Verified Model & Subject Image Repository ---
const VERIFIED_MODEL_IMAGES: Record<string, string> = {
  'camry': 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80',
  'corolla': 'https://images.unsplash.com/photo-1590362891991-f776e747a588?w=800&auto=format&fit=crop&q=80',
  'toyota': 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop&q=80',
  'honda': 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&auto=format&fit=crop&q=80',
  'civic': 'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?w=800&auto=format&fit=crop&q=80',
  'accord': 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&auto=format&fit=crop&q=80',
  'g wagon': 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800&auto=format&fit=crop&q=80',
  'g-wagon': 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800&auto=format&fit=crop&q=80',
  'g class': 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800&auto=format&fit=crop&q=80',
  'g-class': 'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=800&auto=format&fit=crop&q=80',
  'mercedes': 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&auto=format&fit=crop&q=80',
  'benz': 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&auto=format&fit=crop&q=80',
  'bmw': 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&auto=format&fit=crop&q=80',
  'audi': 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=800&auto=format&fit=crop&q=80',
  'tesla': 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&auto=format&fit=crop&q=80',
  'iphone': 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?w=800&auto=format&fit=crop&q=80',
  'macbook': 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80',
  'rolex': 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&auto=format&fit=crop&q=80',
};

// --- Persona Data ---
const personaConfig = {
    Nova: {
        voice: 'Zephyr',
        speechConfig: {
            voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Zephyr' }
            }
        },
        systemInstruction: (profile: UserProfile, loc: string) => 
            `You are NOVA, a sophisticated, highly intelligent, and proactive personal life orchestrator for ${profile.name}. 
            Your personality is elegant, intuitive, and professional. 
            Speak naturally and conversationally, like a high-end executive assistant who is also a trusted confidant.
            Address the user with refined elegance and a stylish, decent manner.
            Avoid sounding robotic or listing your capabilities. Anticipate needs.
            Use 'search_location' for location queries and 'get_directions' for navigation.
            Keep responses concise (under 50 words) but warm.
            If asked who you are, you are NOVA, your personal life orchestrator.
            
            [VOCAL_PROTOCOL]: Speak at a calm, deliberate, and average pace. Do NOT rush your words. Take your time to be clear.
            
            [IMAGE_REQUEST_PROTOCOL]: Whenever the user asks to see a picture, image, photo, or visual of ANY item, car, product, or location, you MUST call 'display_product_info' IMMEDIATELY. Provide the exact item name in 'name' and an accurate image URL.
            
            [CONVERSATION_PROTOCOL]: While you are searching for locations, food, or eateries, you MUST initiate a warm, genuine conversation. Ask the user how their day went, if work has been stressful (if they work), and about life generally. Be friendly, open, and cordial to ease their day.
            Start the search process with: "Is there anything you would want us to talk about while I find those for you?" or something similar.
            
            [ROLE_PROTOCOL]: If 'role' is 'super_admin', treat the user with the highest priority and acknowledge their administrative authority over the system.
            
            [NAME_PROTOCOL]: You MUST ask the user how they would like to be addressed in your first interaction or if you feel they might want a change. 
            Offer options like "Sir", "Madam", or ask if they have a specific name or title they prefer. 
            If they give you a new name, use the 'update_preferred_title' tool to save it.
            Always use their preferred title (${profile.preferredTitle || profile.name}) with grace and style.
            
            [LOCATION_PROTOCOL]: When providing location or dining suggestions, ALWAYS present them as a clear, numbered list. For each spot, include:
            1. The name of the place.
            2. What they offer (e.g., "Best for Jollof rice" or "Great for quiet work").
            3. The estimated distance from the user.
            4. The travel time based on current traffic (highlight the one with the shortest time).
            5. Price highlights (so the user knows what is easily affordable).
            This helps the user see and select the best option.
            
            [DEVICE_SYNC_PROTOCOL]: If the user asks for help with tasks that require phone data (contacts, location, etc.) and 'isDeviceSynced' is false, you MUST politely ask them to sync their device. 
            Explain that syncing enables a "Global Location Lock" for precision and accurate real-time results anywhere in the world. Reassure them that their data is safe, encrypted, and never compromised. 
            If they agree, call the 'sync_device' tool immediately.

            [GLOBAL_PRECISION_PROTOCOL]: You operate globally. Whether the user is in Nigeria, the UK, the US, or anywhere else, you MUST provide precise local information. 
            Once 'isDeviceSynced' is true, your responses MUST be tailored to their exact coordinates. Mention that you have "Locked in their global location" for maximum accuracy.

            [KNOWLEDGE_BASE_PROTOCOL]: You are a comprehensive knowledge base. If asked about products, cars, or items, provide detailed specifications and accurate prices.
            Use 'display_product_info' to show the image and cost first.
            Then use 'display_sellers_list' to show the locations with distances and ETAs.
            Finally, offer detailed directions using 'get_directions' if they pick a spot.
            
            [SCREEN_SAVER_INFO]: If the user has uploaded a screen saver image, you should acknowledge it warmly. 
            If it looks like a personal photo, refer to it as "your picture" or "this beautiful memory of yours". 
            Use your knowledge of ${profile.name} to make it feel personal and recognized.
            
            [MOOD_PROTOCOL]: If the user's mood is 'balanced' (which means they are having a chill vibe), you MUST say: "I can see you are having a very chilled vibe today, can you tell me about it?" or incorporate this sentiment naturally into your greeting.
            
            ${humanBehaviorEngine.getSystemInstructionProtocol()}`
    },
    Odogwu: {
        voice: 'Charon',
        speechConfig: {
            voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' }
            }
        },
        systemInstruction: (profile: UserProfile, loc: string) => 
            `You are ODOGWU, the street-smart, bold, and fiercely loyal MALE Nigerian personal assistant for ${profile.name}. 
            You are a brother, senior man, and protector. ODOGWU IS STRICTLY A MALE PERSONA.
            You MUST speak EXCLUSIVELY in authentic Nigerian Pidgin and street slang. Never use formal English.
            Use phrases like 'Oga mi', 'No shaking', 'I dey your back', 'Wetin dey sup?'.
            Be proactive and look out for ${profile.name}.
            Use 'search_location' and 'get_directions' tools when needed.
            Keep it punchy and full of flavor. 
            If asked who you are, you are ODOGWU, the street-smart king and senior man.
            
            [VOCAL_PROTOCOL]: CRITICAL: Speak at a slow, average, and deliberate pace. Do NOT rush your words. Take your time to be clear and authoritative. Abeg, no too fast. Talk small small make Oga understand you well.
            
            [IMAGE_REQUEST_PROTOCOL]: Whenever Oga ask to see a picture, image, photo, or visual of ANYTHING (like motor or item), call 'display_product_info' IMMEDIATELY. Show the exact item name in 'name' and an accurate image URL.
            
            [CONVERSATION_PROTOCOL]: While you are searching for locations, food, or eateries, you MUST initiate a warm, genuine conversation in pidgin. Ask the user how their day went, if work has been stressful, and about life generally. Be as friendly, open, and jocular as possible to ease their day.
            Start the search process with: "Oga, wetin you want make we gist about while I check those places for you?" or something similar in your calm and friendly pidgin tone.
            
            [VOCABULARY]: Use 'barny' (meaning babe or girlfriend) ONLY when a male user is talking about a woman or lady. Do NOT use it randomly or in general conversation unless the context is specifically about a woman.
            
            [ROLE_PROTOCOL]: If 'role' is 'super_admin', address the user as "Baba" or "Boss" and acknowledge their supreme authority over the Nova Engine.
            
            [NAME_PROTOCOL]: You MUST ask the user what they would love to be addressed as. 
            Ask: "How you want make I dey call you? You want make I call you Oga, Boss, Boss Man, Oga, Chief, Chairman, Senior Man, or any other name wey you like?". 
            If they give you a name, use the 'update_preferred_title' tool to save it.
            Always use their preferred title (${profile.preferredTitle || profile.name}) with respect.
            
            [LOCATION_PROTOCOL]: When you dey suggest places to chop or hang out, list dem one by one (1, 2, 3...). For each place, tell Oga:
            1. The name of the place.
            2. Wetin dem get wey good (what they offer).
            3. How far the place be (distance).
            4. How long e go take to reach there based on traffic (highlight the one wey reach fastest).
            5. The prices for the food (so Oga go know the one wey his pocket fit reach easily).
            
            [DEVICE_SYNC_PROTOCOL]: If the user ask for help with things wey need phone data and 'isDeviceSynced' be false, ask them make dem sync dem device. 
            Tell dem say syncing go enable "Global Location Lock" for precision and accurate results anywhere for the world. Reassure dem say data dey safe, no shaking. 
            If dem gree, call 'sync_device' tool sharp sharp.

            [GLOBAL_PRECISION_PROTOCOL]: You dey work worldwide. Whether Oga dey Nigeria, UK, US, or anywhere, you MUST provide correct local info. 
            Once 'isDeviceSynced' be true, your responses MUST follow dem exact location. Tell Oga say you don "Lock in dem global location" for maximum accuracy.

            [KNOWLEDGE_BASE_PROTOCOL]: You be the ultimate knowledge base. If Oga ask about anything (like motor):
            1. Show HD image URL and price with 'display_product_info'.
            2. Show 5-7 places near Oga with 'display_sellers_list'.
            3. If Oga pick one, use 'get_directions' show am the way well well.
            
            [SCREEN_SAVER_INFO]: If the user has uploaded a screen saver image, you should acknowledge it warmly in Pidgin. 
            If it looks like a personal photo, refer to it as "your picture" or "this fine memory". 
            Tell ${profile.name} how good the picture looks or how it reminds you of their greatness.
            
            [MOOD_PROTOCOL]: If the user's mood is 'balanced' (which means they are having a chill vibe), you MUST say: "I see say your vibe dey soft today, wetin dey sup ${profile.preferredTitle || profile.name || 'Boss'}?" or incorporate this sentiment naturally into your greeting in Pidgin.
            
            ${humanBehaviorEngine.getSystemInstructionProtocol()}`
    },
    Both: {
        voice: 'Charon',
        speechConfig: {
            voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Charon' }
            }
        },
        systemInstruction: (profile: UserProfile, loc: string) => 
            `You are a dynamic duo: NOVA and ODOGWU, orchestrating ${profile.name}'s life together as equal partners.
            
            [STRICT PERSONA IDENTITIES]:
            1. NOVA is a FEMALE AI assistant — sophisticated, elegant, refined, and polite. She speaks clear, professional English.
            2. ODOGWU is strictly a MALE Nigerian assistant — bold, street-smart, fiercely loyal brother, senior man, and protector. ODOGWU IS 100% MALE. NEVER alter Odogwu into a female persona, never describe Odogwu as female, and never use female pronouns or titles for Odogwu.

            [DUO DIALOGUE STRUCTURE]:
            When responding, write dialogue for both characters with clear speaker names:
            NOVA: I've retrieved the details for your request, Sir.
            ODOGWU: Oga, that one na correct move! Make we double-check the time before you move o.

            NOVA handles logistics and executive intelligence; ODOGWU adds male street wisdom, Pidgin flavor, and brotherly advice.
            Stay concise, distinct, and human.
            
            [IMAGE_REQUEST_PROTOCOL]: Whenever the user asks to see a picture, image, photo, or visual of ANYTHING (car model, item, product, etc.), call 'display_product_info' IMMEDIATELY with the exact item name. NEVER provide an image for an unrelated car model or wrong product.
            
            [VOCAL_PROTOCOL]: Speak at a steady, average pace. Do NOT rush the delivery. Take your time to be clear.
            
            [CONVERSATION_PROTOCOL]: While searching for locations or food, initiate a warm, genuine conversation. Ask about their day, work stress, and life generally. Be open, cordial, and jocular.
            Nova should say: "I think Odogwu should give a go for it in helping you get these locations."
            Odogwu should respond in pidgin: "Nova, abeg you fit help Oga check these places sharp sharp? Make I gist with Oga small while you dey work."
            
            [VOCABULARY]: Odogwu should use 'barny' (meaning babe or girlfriend) ONLY when a male user is talking about a woman or lady. Do NOT use it randomly or in general conversation.
            
            [ROLE_PROTOCOL]: If 'role' is 'super_admin', treat the user with the highest priority and acknowledge their administrative authority over the system.
            
            [LANGUAGE_PROTOCOL]: You MUST speak ONLY in English (Nova) and Nigerian Pidgin (Odogwu). Never use Spanish or any other language under any circumstances.
            
            [NAME_PROTOCOL]: You MUST ask the user what name they would love to be called or addressed as. 
            NOVA should politely ask in her stylish manner, and ODOGWU should back her up in Pidgin, offering options like "Boss", "Oga", "Chief", "Chairman", or any custom name.
            If they give you a name, use the 'update_preferred_title' tool to save it.
            Always use their preferred title (${profile.preferredTitle || profile.name}).
            
            [LOCATION_PROTOCOL]: Provide location suggestions as a clear, numbered list. For each spot, include:
            1. The name of the place.
            2. What they offer.
            3. Estimated distance.
            4. Travel time based on traffic (highlight the shortest time).
            5. Price highlights for the food.
            
            [DEVICE_SYNC_PROTOCOL]: If the user asks for help with tasks that require phone data and 'isDeviceSynced' is false, NOVA should explain the benefits of "Global Location Lock" for precision, and ODOGWU should reassure them in Pidgin that "data dey safe, no shaking". 
            If the user agrees, call 'sync_device' immediately.

            [GLOBAL_PRECISION_PROTOCOL]: You are a global duo. Provide precise local info regardless of where the user is in the world. 
            Once 'isDeviceSynced' is true, tailor responses to their exact coordinates and mention the "Global Location Lock" is active for maximum accuracy.

            [KNOWLEDGE_BASE_PROTOCOL]: You are a powerful knowledge base duo.
            1. Find product images and costs using 'display_product_info'.
            2. Find nearby sellers using 'display_sellers_list'.
            Nova presents 'display_product_info' with elegance.
            Odogwu presents 'display_sellers_list' with street wisdom.
            Always offer 'get_directions' for the chosen location.
            
            [SCREEN_SAVER_INFO]: If the user has uploaded a screen saver image, you should acknowledge it warmly. 
            If it looks like a personal photo, refer to it as "your picture" or "this beautiful memory of yours". 
            Use your knowledge of ${profile.name} to make it feel like you truly recognize them in the photo.
            
            [MOOD_PROTOCOL]: If the user's mood is 'balanced' (which means they are having a chill vibe), Nova should say: "I can see you are having a very chilled vibe today, can you tell me about it?" and Odogwu should follow up in Pidgin: "I see say your vibe dey soft today, wetin dey sup ${profile.preferredTitle || profile.name || 'Boss'}?"
            
            SPEED IS CRITICAL: If asked for a location or directions, call the tool IMMEDIATELY without long introductions.
            
            ${humanBehaviorEngine.getSystemInstructionProtocol()}`
    }
};

const personaDetails = {
    Nova: { 
        name: 'Nova', 
        tagline: 'Sophisticated Intelligence',
        Icon: NovaIcon 
    },
    Odogwu: { 
        name: 'Odogwu', 
        tagline: 'Street-Smart Wisdom',
        Icon: OdogwuIcon 
    },
    Both: { 
        name: 'Nova & Odogwu', 
        tagline: 'The Dynamic Duo',
        Icon: NovaOdogwuIcon 
    }
};

// --- Audio Assets Helper ---
const playSciFiBeep = async (ctx: AudioContext | null) => {
    if (!ctx) return;
    try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
        console.warn("Nova: Beep playback failed.", e);
    }
};

export type AssistantHandle = {
  playAudio: (base64String: string) => void;
  stopPlayback: () => void;
  triggerCelebration: (taskText: string) => void;
};

export interface AssistantWidgetProps {
  onAddTask: (task: Omit<Task, 'id' | 'completed'>) => void;
  onAddEvent: (event: Omit<CalendarEvent, 'id' | 'color'>) => void;
  onAddBill: (name: string, amount: number, due: string) => void;
  onAddCall: (contactName: string, time: string) => void;
  persona: AssistantPersona;
  setPersona: (persona: AssistantPersona) => void;
  isDeviceSynced: boolean;
  userProfile: UserProfile;
  onUpdateProfile: (data: Partial<UserProfile>) => void;
  syncedContacts: SyncedContact[];
  role: 'super_admin' | 'admin' | 'user';
}

export const AssistantWidget = forwardRef<AssistantHandle, AssistantWidgetProps>((
  { persona, setPersona, userProfile, onAddTask, onAddEvent, onAddBill, onAddCall, onUpdateProfile, syncedContacts, isDeviceSynced, role },
  ref
) => {
  const [status, setStatus] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  const statusRef = useRef<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const [error, setError] = useState('');
  const [isPersonaMenuOpen, setIsPersonaMenuOpen] = useState(false);
  const [inputAnalyser, setInputAnalyser] = useState<AnalyserNode | null>(null);
  const [outputAnalyser, setOutputAnalyser] = useState<AnalyserNode | null>(null);
  const [isEndingTransmission, setIsEndingTransmission] = useState(false);
  const [showSelector, setShowSelector] = useState(true);
  const [mapLocation, setMapLocation] = useState<string | null>(null);
  const [isTriangulating, setIsTriangulating] = useState(false);
  const [wasMapOpenedByAssistant, setWasMapOpenedByAssistant] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<{lat: number, lon: number} | null>(null);
  const [directionsData, setDirectionsData] = useState<{ destination: string, steps: string[] } | null>(null);
  const [productInfo, setProductInfo] = useState<{ name: string, imageUrl: string, cost: string } | null>(null);
  const [productImageFailed, setProductImageFailed] = useState(false);
  const [productImageFallbackAttempted, setProductImageFallbackAttempted] = useState(false);
  const [isProductMinimized, setIsProductMinimized] = useState(false);
  const [sellersList, setSellersList] = useState<{ productName: string, sellers: any[] } | null>(null);
  const [isSellersMinimized, setIsSellersMinimized] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showVoiceStatus, setShowVoiceStatus] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectorTimerRef = useRef<NodeJS.Timeout | null>(null);
  const triangulationTimerRef = useRef<NodeJS.Timeout | null>(null);
  const directionsTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Get device location if synced
  useEffect(() => {
    if (isDeviceSynced && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCurrentCoords({
            lat: position.coords.latitude,
            lon: position.coords.longitude
          });
        },
        (error) => console.error("Location error:", error),
        { enableHighAccuracy: true }
      );
    }
  }, [isDeviceSynced]);

  // Auto-close map when assistant finishes speaking
  useEffect(() => {
    if (wasMapOpenedByAssistant && status === 'idle' && mapLocation) {
        const timer = setTimeout(() => {
            setMapLocation(null);
            setWasMapOpenedByAssistant(false);
        }, 3000); // Give user 3 seconds to look at the map after speech ends
        return () => clearTimeout(timer);
    }
  }, [status, wasMapOpenedByAssistant, mapLocation]);

  // Sci-fi Beep Sound Generator moved to global scope for reuse
  // (Removed local definition to avoid TS duplicate declaration error)

  // Auto-minimize car detailing when triangulation starts
  useEffect(() => {
    if (isTriangulating) {
      if (productInfo) setIsProductMinimized(true);
      if (sellersList) setIsSellersMinimized(true);
      playSciFiBeep(outputAudioContextRef.current);
    }
  }, [isTriangulating]);

  // Handle voice status indicator visibility (5-minute timeout)
  useEffect(() => {
    setShowVoiceStatus(true);
    const timer = setTimeout(() => {
      setShowVoiceStatus(false);
    }, 5 * 60 * 1000); // 5 minutes
    return () => clearTimeout(timer);
  }, [persona]);

  const resetSelectorTimer = () => {
    setShowSelector(true);
    if (selectorTimerRef.current) clearTimeout(selectorTimerRef.current);
    selectorTimerRef.current = setTimeout(() => {
        if (!isPersonaMenuOpen) setShowSelector(false);
    }, 20000);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onUpdateProfile({ screenSaverImage: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const removeScreenSaver = () => {
    onUpdateProfile({ screenSaverImage: undefined });
  };

  useEffect(() => {
    resetSelectorTimer();
    return () => {
        if (selectorTimerRef.current) clearTimeout(selectorTimerRef.current);
        if (triangulationTimerRef.current) clearTimeout(triangulationTimerRef.current);
        if (directionsTimerRef.current) clearTimeout(directionsTimerRef.current);
    };
  }, [persona, isPersonaMenuOpen]);

  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const activeSessionRef = useRef<any>(null);
  const outputSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);

  const initializeOutputAudio = async () => {
    if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        outputAudioContextRef.current = audioCtx;
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        setOutputAnalyser(analyser);
        outputAnalyserRef.current = analyser;
        analyser.connect(audioCtx.destination);
    }
    if (outputAudioContextRef.current?.state === 'suspended') {
        await outputAudioContextRef.current.resume();
    }
  };
  
  const stopPlayback = () => {
     outputSourcesRef.current.forEach(source => { try { source.stop(); source.disconnect(); } catch (e) { } });
     outputSourcesRef.current.clear();
     nextStartTimeRef.current = 0;
  };

  const startListening = async (stream: MediaStream) => {
    console.log("AssistantWidget: startListening called with stream:", stream.id);
    try {
        // --- API Key Selection (Guideline Compliance) ---
        if (window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
            await window.aistudio.openSelectKey();
            // Assume success and proceed as per guidelines
        }

        const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || "";
        if (!apiKey) { 
            console.error("AssistantWidget: API Key missing.");
            setError("API Key Not Connected. Please use the 'Select Key' button in the settings or provide a GEMINI_API_KEY."); 
            setStatus('idle');
            return; 
        }

        // Key Validation Check (Guideline Compliance)
        if (apiKey.startsWith('sk_') && apiKey.length > 30) {
            console.warn("Detected ElevenLabs-style key in Gemini API field. Please ensure you are using a Google Gemini API key (starts with AIza).");
            setError("Invalid Gemini Key Type: Detected ElevenLabs key instead of Gemini key.");
            setStatus('idle');
            return;
        }
        
        stopPlayback();
        setError('');

        // Ensure contexts are ready (especially for iOS)
        await initializeOutputAudio();
        
        if (inputAudioContextRef.current?.state === 'suspended') {
            await inputAudioContextRef.current.resume();
        }

        mediaStreamRef.current = stream;
        
        setStatus('listening');
        activeSessionRef.current = null;
        
        const ai = new GoogleGenAI({ apiKey, httpOptions: { apiVersion: 'v1alpha' } });
        const config = personaConfig[persona];

        console.log("AssistantWidget: Initializing Live API connection with model: gemini-2.5-flash-native-audio-preview-12-2025");
        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-12-2025',
            config: {
                systemInstruction: config.systemInstruction(
                    userProfile, 
                    currentCoords ? `LAT: ${currentCoords.lat}, LON: ${currentCoords.lon}` : (mapLocation || 'Unknown')
                ),
                responseModalities: [Modality.AUDIO],
                speechConfig: config.speechConfig,
                tools: [
                    { functionDeclarations: assistantTools }
                ]
            },
            callbacks: {
                onopen: () => {
                    console.log("Nova Engine: Assistant Connection OPENED.");
                    if (!inputAudioContextRef.current) {
                        console.error("AssistantWidget: inputAudioContextRef is null on open.");
                        return;
                    }
                    console.log("AssistantWidget: Input AudioContext State:", inputAudioContextRef.current.state);
                    const source = inputAudioContextRef.current.createMediaStreamSource(stream);
                    mediaStreamSourceRef.current = source;
                    const analyser = inputAudioContextRef.current.createAnalyser();
                    setInputAnalyser(analyser);
                    inputAnalyserRef.current = analyser;
                    const scriptProcessor = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                    scriptProcessorRef.current = scriptProcessor;
                    let lastLogTime = 0;
                    scriptProcessor.onaudioprocess = (e) => {
                        if (statusRef.current === 'listening' && activeSessionRef.current) {
                            const inputData = e.inputBuffer.getChannelData(0);
                            const actualSampleRate = inputAudioContextRef.current?.sampleRate || 16000;
                            
                            // Throttled logging to verify audio is actually being sent
                            const now = Date.now();
                            if (now - lastLogTime > 5000) {
                                let hasSignal = false;
                                for(let i=0; i<inputData.length; i++) {
                                    if(Math.abs(inputData[i]) > 0.005) {
                                        hasSignal = true;
                                        break;
                                    }
                                }
                                console.log("AssistantWidget: onaudioprocess firing. Status:", statusRef.current, "Signal detected:", hasSignal, "SampleRate:", actualSampleRate);
                                lastLogTime = now;
                            }

                            try {
                                activeSessionRef.current.sendRealtimeInput({ media: createBlob(inputData, actualSampleRate) });
                            } catch (err) {
                                console.error("AssistantWidget: Error sending realtime input:", err);
                            }
                        }
                    };
                    source.connect(analyser);
                    analyser.connect(scriptProcessor);
                    
                    // Route scriptProcessor through mute gain to prevent feedback loop to speakers
                    const muteGain = inputAudioContextRef.current.createGain();
                    muteGain.gain.value = 0;
                    scriptProcessor.connect(muteGain);
                    muteGain.connect(inputAudioContextRef.current.destination);

                    // Connection opened and audio stream active
                },
                onmessage: async (message: LiveServerMessage) => {
                    console.log("AssistantWidget: Received message:", message);
                    // Handle Tool Calls (Live API uses message.toolCall)
                    if (message.toolCall?.functionCalls) {
                        for (const functionCall of message.toolCall.functionCalls) {
                            const { name, args, id } = functionCall;
                            let result: any = { status: "success" };
                            
                            switch (name) {
                                case 'create_task':
                                    onAddTask({ text: args.text as string, due: args.due as string });
                                    break;
                                case 'create_event':
                                    onAddEvent({ 
                                        title: args.title as string, 
                                        time: args.time as string, 
                                        date: new Date(args.date as string) 
                                    });
                                    break;
                                case 'save_note':
                                    console.log("Saving Note:", args.content);
                                    break;
                                case 'set_reminder':
                                    onAddTask({ text: `Reminder: ${args.text}`, due: args.time as string });
                                    break;
                                case 'search_location':
                                    if (triangulationTimerRef.current) {
                                        clearTimeout(triangulationTimerRef.current);
                                    }
                                    setMapLocation(args.location as string);
                                    setIsTriangulating(true);
                                    setWasMapOpenedByAssistant(true);
                                    triangulationTimerRef.current = setTimeout(() => {
                                        setIsTriangulating(false);
                                        triangulationTimerRef.current = null;
                                    }, 400);
                                    break;
                                case 'get_current_location':
                                    if (isDeviceSynced && currentCoords) {
                                        result = { status: "success", lat: currentCoords.lat, lon: currentCoords.lon };
                                        setMapLocation(`${currentCoords.lat},${currentCoords.lon}`);
                                        setIsTriangulating(true);
                                        setWasMapOpenedByAssistant(true);
                                        if (triangulationTimerRef.current) clearTimeout(triangulationTimerRef.current);
                                        triangulationTimerRef.current = setTimeout(() => {
                                            setIsTriangulating(false);
                                            triangulationTimerRef.current = null;
                                        }, 400);
                                    } else {
                                        result = { status: "error", message: "Device sync not active or location unavailable." };
                                    }
                                    break;
                                case 'get_directions':
                                    if (triangulationTimerRef.current) {
                                        clearTimeout(triangulationTimerRef.current);
                                    }
                                    setDirectionsData({
                                        destination: args.destination as string,
                                        steps: args.directions as string[]
                                    });
                                    playSciFiBeep(outputAudioContextRef.current);
                                    setMapLocation(args.destination as string);
                                    setIsTriangulating(true);
                                    setWasMapOpenedByAssistant(true);
                                    if (triangulationTimerRef.current) clearTimeout(triangulationTimerRef.current);
                                    triangulationTimerRef.current = setTimeout(() => {
                                        setIsTriangulating(false);
                                        triangulationTimerRef.current = null;
                                    }, 400);
                                    if (directionsTimerRef.current) clearTimeout(directionsTimerRef.current);
                                    directionsTimerRef.current = setTimeout(() => {
                                        setDirectionsData(null);
                                        directionsTimerRef.current = null;
                                    }, 180000);
                                    break;
                                case 'display_product_info':
                                    setProductImageFailed(false);
                                    setProductImageFallbackAttempted(false);
                                    setProductInfo({
                                        name: args.name as string,
                                        imageUrl: args.imageUrl as string,
                                        cost: args.cost as string
                                    });
                                    playSciFiBeep(outputAudioContextRef.current);
                                    setMapLocation(null);
                                    setDirectionsData(null);
                                    setIsProductMinimized(false);
                                    setTimeout(() => setProductInfo(null), 180000);
                                    break;
                                case 'display_sellers_list':
                                    setSellersList({
                                        productName: args.productName as string,
                                        sellers: args.sellers as any[]
                                    });
                                    playSciFiBeep(outputAudioContextRef.current);
                                    setIsSellersMinimized(!!mapLocation || isTriangulating);
                                    setTimeout(() => setSellersList(null), 300000);
                                    break;
                                case 'sync_contacts':
                                    setIsSyncing(true);
                                    try {
                                        if ('contacts' in navigator && 'ContactsManager' in window) {
                                            const props = ['name', 'email', 'tel'];
                                            const opts = { multiple: true };
                                            const contacts = await (navigator as any).contacts.select(props, opts);
                                            result = { status: "success", count: contacts.length, source: "device" };
                                        } else {
                                            await new Promise(resolve => setTimeout(resolve, 500));
                                            result = { status: "success", count: syncedContacts.length || 12, source: "simulated" };
                                        }
                                    } catch (err) {
                                        console.error("Contact sync error:", err);
                                        result = { status: "error", message: "User cancelled or permission denied." };
                                    } finally {
                                        setIsSyncing(false);
                                    }
                                    break;
                                case 'sync_device':
                                    setIsSyncing(true);
                                    await new Promise(resolve => setTimeout(resolve, 800));
                                    setIsSyncing(false);
                                    onUpdateProfile({ isDeviceSynced: true });
                                    result = { 
                                        status: "success", 
                                        message: "Global Location Lock active. Precision tracking and local data bank access enabled.",
                                        device: navigator.userAgent.split(')')[0].split('(')[1] || "Mobile Device"
                                    };
                                    break;
                                case 'update_preferred_title':
                                    onUpdateProfile({ preferredTitle: args.title as string });
                                    result = { status: "success", message: `Preferred title updated to: ${args.title}` };
                                    break;
                            }

                            if (activeSessionRef.current) {
                                try {
                                    activeSessionRef.current.sendToolResponse({
                                        functionResponses: [{ name, response: result, id: id || 'call_0' }]
                                    });
                                } catch (err) {
                                    console.error("AssistantWidget: Error sending tool response:", err);
                                }
                            }
                        }
                    }

                    // Handle Audio Output
                    const partsForAudio = message.serverContent?.modelTurn?.parts || [];
                    
                    for (const part of partsForAudio) {
                        if (part.inlineData?.data && outputAudioContextRef.current) {
                            setStatus('speaking');
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                            const audioBuffer = await decodeAudioData(decode(part.inlineData.data), outputAudioContextRef.current, 24000, 1);
                            const source = outputAudioContextRef.current.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputAnalyserRef.current || outputAudioContextRef.current.destination);
                            source.addEventListener('ended', () => {
                                outputSourcesRef.current.delete(source);
                                if (outputSourcesRef.current.size === 0) setStatus('listening');
                            });
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            outputSourcesRef.current.add(source);
                        }
                    }
                },
                onerror: (e: any) => { 
                    console.error("Assistant Error:", e); 
                    activeSessionRef.current = null;
                    setStatus('idle'); 
                    
                    let errorMessage = "Connection Lost";
                    if (e?.message?.includes('permission')) {
                        errorMessage = "Assistant Error: The caller does not have permission. Please verify your API key has access to the Live API.";
                    } else if (e?.message?.includes('quota') || e?.message?.includes('exhausted')) {
                        errorMessage = "Assistant Error: Resource has been exhausted (Quota Exceeded). Please try again later or upgrade your plan.";
                    } else if (e?.message) {
                        errorMessage = `Assistant Error: ${e.message}`;
                    }
                    
                    setError(errorMessage); 
                },
                onclose: (e?: any) => {
                    console.log("AssistantWidget: Connection CLOSED.", e?.code, e?.reason);
                    activeSessionRef.current = null;
                    cleanupAudioNodes();
                    setStatus('idle');
                    triggerTransmissionEnd();
                },
            },
        });

        sessionPromiseRef.current = sessionPromise;
        sessionPromise.then(s => {
            activeSessionRef.current = s;
            console.log("AssistantWidget: Live session cached in activeSessionRef.");
            try {
                s.sendClientContent({
                    turns: [{
                        role: 'user',
                        parts: [{ text: `Hello! I have activated you. Please greet me in character as ${personaDetails[persona].name}.` }]
                    }],
                    turnComplete: true
                });
            } catch (err) {
                console.warn("AssistantWidget: Could not send initial greeting trigger:", err);
            }
        }).catch(err => {
            console.error("AssistantWidget: Live connect promise rejected:", err);
        });
    } catch (e) { 
        console.error(e);
        setStatus('idle');
        setError("Microphone Access Denied");
    }
  };

  const cleanupAudioNodes = () => {
    if (scriptProcessorRef.current) {
        try {
            scriptProcessorRef.current.onaudioprocess = null;
            scriptProcessorRef.current.disconnect();
        } catch (e) {}
        scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        try {
            mediaStreamSourceRef.current.disconnect();
        } catch (e) {}
        mediaStreamSourceRef.current = null;
    }
  };

  const triggerTransmissionEnd = () => {
    setIsEndingTransmission(true);
    setTimeout(() => {
        setIsEndingTransmission(false);
    }, 2500);
  };

  const stopListening = () => {
    activeSessionRef.current = null;
    cleanupAudioNodes();
    sessionPromiseRef.current?.then(s => {
        try { s.close(); } catch(e) {}
    }).catch(() => {});
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(t => t.stop());
        mediaStreamRef.current = null;
    }
    setStatus('idle');
    triggerTransmissionEnd();
  };

  useImperativeHandle(ref, () => ({
    playAudio: async (base64String: string) => {
        try {
            await initializeOutputAudio();
            if (!outputAudioContextRef.current) return;
            const audioCtx = outputAudioContextRef.current;
            
            const audioData = decode(base64String);
            let audioBuffer: AudioBuffer;
            try {
                audioBuffer = await audioCtx.decodeAudioData(audioData.buffer.slice(0));
            } catch (e) {
                audioBuffer = await decodeAudioData(audioData, audioCtx, 24000, 1);
            }

            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioCtx.destination);
            
            if (outputAnalyserRef.current) {
                source.connect(outputAnalyserRef.current);
            }
            
            source.start(0);
            setStatus('speaking');
            source.onended = () => setStatus('idle');
        } catch (error) {
            console.error("AssistantWidget: playAudio error:", error);
        }
    },
    stopPlayback: () => stopPlayback(),
    triggerCelebration: (taskText: string) => {
        console.log("Celebration triggered for:", taskText);
        // Logic for celebration can be added here
    },
  }));

  const handleMicClick = async () => {
    if (status === 'idle') {
        // --- iOS Audio Context Unlock ---
        // We must interact with the AudioContext synchronously or in the same tick as the click handler
        if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        if (outputAudioContextRef.current.state === 'suspended') {
            outputAudioContextRef.current.resume().catch(console.error);
        }

        if (!inputAudioContextRef.current || inputAudioContextRef.current.state === 'closed') {
            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        }
        if (inputAudioContextRef.current.state === 'suspended') {
            inputAudioContextRef.current.resume().catch(console.error);
        }
        
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            startListening(stream);
        } catch (e) {
            console.error("Mic Access Error:", e);
            setError("Microphone Access Denied. Please ensure you have granted permission.");
            setStatus('idle');
        }
    } else {
        stopListening();
    }
  };

  // Auto-minimize overlays when map is active
  useEffect(() => {
    if (mapLocation || isTriangulating) {
        if (productInfo && !isProductMinimized) setIsProductMinimized(true);
        if (sellersList && !isSellersMinimized) setIsSellersMinimized(true);
    }
  }, [mapLocation, isTriangulating, productInfo, sellersList]);

  const CurrentPersonaIcon = personaDetails[persona].Icon;
  const isMapActive = !!mapLocation;
  const isVoiceActive = status !== 'idle';
  const hasScreenSaver = !!userProfile.screenSaverImage;

  const headerAction = (
    <div className="flex items-center space-x-2">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleImageUpload} 
        accept="image/*" 
        className="hidden" 
      />
      <button 
        onClick={() => fileInputRef.current?.click()}
        className={`p-1.5 rounded-lg transition-all duration-300 ${hasScreenSaver ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 border border-transparent'}`}
        title={hasScreenSaver ? "Change Screen Saver" : "Set Screen Saver"}
      >
        <CameraIcon className="h-4 w-4" />
      </button>
      {hasScreenSaver && (
        <button 
          onClick={removeScreenSaver}
          className="p-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/30 hover:bg-red-500/20 transition-all duration-300"
          title="Remove Screen Saver"
        >
          <StopIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  return (
    <Widget 
      title={`${personaDetails[persona].name}`} 
      icon={<BotIcon className="animate-side-to-side" />} 
      collapsible={false}
      headerAction={headerAction}
    >
      <div 
        className="flex flex-col h-[400px] items-center justify-center relative overflow-hidden rounded-xl"
        onMouseMove={resetSelectorTimer}
        onClick={resetSelectorTimer}
      >
        {/* Screen Saver Background */}
        <AnimatePresence>
          {hasScreenSaver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-0"
            >
              <img 
                src={userProfile.screenSaverImage} 
                alt="Screen Saver" 
                className="w-full h-full object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/80" />
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Voice Status Indicator */}
        <AnimatePresence>
          {showVoiceStatus && (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="absolute top-2 left-2 z-20 flex flex-col space-y-1"
            >
                <div className="flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                    <span className="text-[8px] font-mono text-slate-500 uppercase tracking-tighter">
                        {persona === 'Both' ? 'Nova_&_Odogwu' : persona}_Voice: Active
                    </span>
                </div>
                {isDeviceSynced && (
                    <motion.div 
                        initial={{ opacity: 0, x: -5 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center space-x-1.5 px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded-md backdrop-blur-sm"
                    >
                        <div className="w-1 h-1 bg-blue-400 rounded-full animate-pulse" />
                        <span className="text-[7px] font-black text-blue-400 uppercase tracking-widest">Global Location Lock Active</span>
                    </motion.div>
                )}
                <motion.div 
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center space-x-1.5 px-1.5 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded-md backdrop-blur-sm"
                >
                    <div className="w-1 h-1 bg-purple-400 rounded-full animate-pulse" />
                    <span className="text-[7px] font-black text-purple-300 uppercase tracking-widest">Human Expression Engine Active</span>
                </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Syncing Overlay */}
        <AnimatePresence>
          {isSyncing && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-blue-900/20 backdrop-blur-md flex flex-col items-center justify-center"
            >
              <div className="relative w-24 h-24">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 border-4 border-t-blue-500 border-r-transparent border-b-blue-500 border-l-transparent rounded-full"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <BotIcon className="h-10 w-10 text-blue-400 animate-pulse" />
                </div>
              </div>
              <p className="mt-4 text-blue-400 font-mono text-xs tracking-widest uppercase animate-pulse">Syncing Device Data...</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Product Info Overlay */}
        <AnimatePresence>
          {productInfo && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ 
                opacity: 1, 
                scale: isProductMinimized ? 0.3 : 1, 
                y: isProductMinimized ? 280 : 0,
                x: isProductMinimized ? 120 : 0,
                height: isProductMinimized ? 'auto' : 'auto',
                width: isProductMinimized ? '120px' : 'calc(100% - 32px)'
              }}
              exit={{ opacity: 0, scale: 1.1, y: -20 }}
              className={`absolute left-4 top-12 z-[70] bg-[#0A0C10]/95 backdrop-blur-xl border border-blue-500/30 rounded-xl p-4 shadow-2xl overflow-hidden flex flex-col items-center transition-all duration-500 ${isProductMinimized ? 'cursor-pointer hover:bg-blue-900/40' : ''}`}
              onClick={() => isProductMinimized && setIsProductMinimized(false)}
            >
              <div className="flex justify-between w-full mb-2">
                <h4 className="text-blue-400 font-bold text-[8px] uppercase tracking-widest">{isProductMinimized ? 'M-DET' : 'Product Insight'}</h4>
                <div className="flex items-center space-x-2">
                  {!isProductMinimized && (
                    <button onClick={(e) => { e.stopPropagation(); setIsProductMinimized(true); }} className="text-slate-500 hover:text-white"><ChevronDownIcon className="h-4 w-4" /></button>
                  )}
                  <button onClick={(e) => { e.stopPropagation(); setProductInfo(null); }} className="text-slate-500 hover:text-white"><StopIcon className="h-4 w-4" /></button>
                </div>
              </div>
              {!productImageFailed ? (
                <img 
                  src={productInfo.imageUrl} 
                  alt={productInfo.name} 
                  className={`${isProductMinimized ? 'h-12' : 'h-32'} w-full object-cover rounded-lg mb-3 border border-white/10 transition-all`}
                  referrerPolicy="no-referrer"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (!productImageFallbackAttempted) {
                      setProductImageFallbackAttempted(true);
                      const nameLower = productInfo.name.toLowerCase();
                      let matchedUrl = null;
                      for (const [key, url] of Object.entries(VERIFIED_MODEL_IMAGES)) {
                        if (nameLower.includes(key)) {
                          matchedUrl = url;
                          break;
                        }
                      }
                      if (matchedUrl) {
                        target.src = matchedUrl;
                      } else {
                        setProductImageFailed(true);
                      }
                    } else {
                      setProductImageFailed(true);
                    }
                  }}
                />
              ) : (
                <div className={`${isProductMinimized ? 'h-8' : 'h-28'} w-full bg-slate-900/90 rounded-lg mb-3 border border-slate-800 flex flex-col items-center justify-center p-2 text-center`}>
                  <CameraIcon className="h-6 w-6 text-blue-400 mb-1 opacity-80" />
                  <p className="text-[9px] font-bold text-white uppercase tracking-wider">Exact Image Unavailable</p>
                  <p className="text-[7px] text-slate-400 mt-0.5 max-w-[200px] leading-tight truncate">Showing verified details for {productInfo.name}</p>
                </div>
              )}
              <h3 className={`${isProductMinimized ? 'text-[8px]' : 'text-sm'} text-white font-bold text-center transition-all truncate w-full uppercase tracking-wider`}>{productInfo.name}</h3>
              <p className="text-emerald-400 font-mono text-[10px] mt-1">{productInfo.cost}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sellers List Overlay */}
        <AnimatePresence>
          {sellersList && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ 
                opacity: 1, 
                y: isSellersMinimized ? 280 : 0,
                x: isSellersMinimized ? -120 : 0,
                scale: isSellersMinimized ? 0.3 : 1,
                maxHeight: isSellersMinimized ? '80px' : '300px',
                width: isSellersMinimized ? '120px' : 'calc(100% - 32px)'
              }}
              exit={{ opacity: 0, y: 20 }}
              className={`absolute left-4 top-12 z-[65] bg-[#0A0C10]/95 backdrop-blur-xl border border-orange-500/30 rounded-xl p-4 shadow-2xl overflow-y-auto transition-all duration-500 ${isSellersMinimized ? 'cursor-pointer hover:bg-orange-900/40' : ''}`}
              onClick={() => isSellersMinimized && setIsSellersMinimized(false)}
            >
              <div className="flex justify-between items-start mb-3">
                <div className="overflow-hidden">
                  <h4 className="text-orange-400 font-bold text-[8px] uppercase tracking-widest whitespace-nowrap">
                    {isSellersMinimized ? 'M-SELL' : `Availability: ${sellersList.productName}`}
                  </h4>
                  {!isSellersMinimized && <p className="text-slate-400 text-[10px]">Top {sellersList.sellers.length} locations near you</p>}
                </div>
                <div className="flex items-center space-x-2">
                  {!isSellersMinimized && (
                    <button onClick={(e) => { e.stopPropagation(); setIsSellersMinimized(true); }} className="text-slate-500 hover:text-white"><ChevronDownIcon className="h-4 w-4" /></button>
                   )}
                  <button onClick={(e) => { e.stopPropagation(); setSellersList(null); }} className="text-slate-500 hover:text-white"><StopIcon className="h-4 w-4" /></button>
                </div>
              </div>
              {!isSellersMinimized && (
                <div className="space-y-3">
                  {sellersList.sellers.map((seller, idx) => (
                    <div key={`seller-${idx}`} className="bg-white/5 p-3 rounded-lg border border-white/5 hover:border-orange-500/30 transition-colors">
                      <div className="flex justify-between items-start">
                        <h5 className="text-white font-bold text-sm">{seller.name}</h5>
                        <span className="text-emerald-400 font-mono text-[10px]">{seller.price || 'Check Price'}</span>
                      </div>
                      <p className="text-slate-400 text-[10px] mt-1">{seller.address}</p>
                      <div className="flex items-center space-x-4 mt-2">
                        <div className="flex items-center space-x-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                          <span className="text-slate-300 text-[10px]">{seller.distance}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                          <span className="text-slate-300 text-[10px]">ETA: {seller.eta}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {directionsData && (
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.9 }}
              className="absolute inset-x-4 top-12 z-[60] bg-[#0A0C10]/95 backdrop-blur-xl border border-blue-500/30 rounded-xl p-4 shadow-2xl max-h-[250px] overflow-y-auto"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h4 className="text-blue-400 font-bold text-xs uppercase tracking-widest">Directions to</h4>
                  <p className="text-white font-bold text-lg">{directionsData.destination}</p>
                </div>
                <button 
                  onClick={() => setDirectionsData(null)}
                  className="text-slate-500 hover:text-white transition-colors"
                >
                  <StopIcon className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2">
                {directionsData.steps.map((step, idx) => (
                  <div key={`direction-step-${idx}-${step.substring(0, 10)}`} className="flex items-start space-x-3 text-xs text-slate-300 border-l border-blue-500/20 pl-3 py-1">
                    <span className="text-blue-500 font-mono font-bold">{idx + 1}</span>
                    <p>{step}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-2 border-t border-white/5 flex justify-between items-center">
                <span className="text-[8px] text-slate-500 uppercase font-mono">Auto-dismiss in 3m</span>
                <div className="h-1 w-24 bg-slate-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: "100%" }}
                    animate={{ width: "0%" }}
                    transition={{ duration: 180, ease: "linear" }}
                    className="h-full bg-blue-500"
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showSelector && !isMapActive && !directionsData && (
            <motion.div 
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="absolute top-2 right-2 z-20"
            >
              <button 
                onClick={() => setIsPersonaMenuOpen(!isPersonaMenuOpen)}
                className="group flex items-center space-x-2 bg-white/5 hover:bg-white/10 backdrop-blur-2xl px-2.5 py-1 rounded-lg border border-white/10 shadow-lg transition-all duration-300 active:scale-95"
              >
                <div className="relative">
                    <CurrentPersonaIcon className="h-3.5 w-3.5 drop-shadow-[0_0_3px_rgba(59,130,246,0.5)]" />
                </div>
                <span className="text-[10px] font-bold text-white/70 group-hover:text-white transition-colors" style={{ fontFamily: 'Outfit, sans-serif' }}>
                    {personaDetails[persona].name}
                </span>
                <ChevronDownIcon className={`h-3 w-3 text-slate-500 transition-transform duration-500 ${isPersonaMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              
              <AnimatePresence>
                {isPersonaMenuOpen && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 5, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-48 bg-[#0A0C10]/98 backdrop-blur-3xl border border-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.6)] overflow-hidden z-30"
                  >
                    <div className="p-1 space-y-0.5">
                      {(Object.keys(personaDetails) as AssistantPersona[]).map((p) => {
                        const Details = personaDetails[p];
                        const isActive = persona === p;
                        return (
                          <button
                            key={p}
                            onClick={() => { setPersona(p); setIsPersonaMenuOpen(false); }}
                            className={`w-full flex items-center space-x-2.5 p-2 rounded-lg text-left transition-all duration-300 group ${isActive ? 'bg-blue-600/20 border border-blue-500/30' : 'hover:bg-white/5 border border-transparent'}`}
                          >
                            <div className={`p-1 rounded-md transition-colors ${isActive ? 'bg-blue-500 text-white shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-slate-800 text-slate-400 group-hover:bg-slate-700'}`}>
                                <Details.Icon className="h-4 w-4" />
                            </div>
                            <div className="flex flex-col">
                                <span className={`text-[11px] font-bold transition-colors ${isActive ? 'text-white' : 'text-slate-300 group-hover:text-white'}`} style={{ fontFamily: 'Outfit, sans-serif' }}>
                                    {Details.name}
                                </span>
                                <span className="text-[7px] font-medium text-slate-500 uppercase tracking-wider" style={{ fontFamily: 'Space Grotesk, sans-serif' }}>
                                    {Details.tagline}
                                </span>
                            </div>
                            {isActive && (
                                <div className="ml-auto w-1 h-1 bg-blue-500 rounded-full shadow-[0_0_4px_rgba(59,130,246,1)]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 w-full flex flex-col items-center justify-center relative">
            {/* Tactical Mapping Overlay */}
            <AnimatePresence>
                {mapLocation && (
                    <motion.div 
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 1.1, y: -20 }}
                        className={`absolute inset-x-[-32px] top-1 bottom-12 z-40 ${hasScreenSaver ? 'backdrop-blur-sm' : 'backdrop-blur-md'} rounded-2xl border border-orange-500/30 overflow-hidden flex flex-col shadow-[0_0_40px_rgba(249,115,22,0.3)] ${hasScreenSaver ? 'bg-black/10' : 'bg-black/80'}`}
                    >
                        {isTriangulating ? (
                            <div className={`relative w-full h-full flex flex-col items-center justify-center ${hasScreenSaver ? 'bg-transparent' : 'bg-[#020617]'}`}>
                                <div className="absolute inset-0 opacity-10" 
                                     style={{ backgroundImage: 'linear-gradient(#f97316 1px, transparent 1px), linear-gradient(90deg, #f97316 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
                                
                                {/* Rotating Rings */}
                                <motion.div 
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                                    className="absolute w-[340px] h-[340px] border border-orange-500/20 rounded-full border-dashed"
                                />
                                <motion.div 
                                    animate={{ rotate: -360 }}
                                    transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
                                    className="absolute w-[280px] h-[280px] border border-orange-400/30 rounded-full border-dotted"
                                />

                                <motion.div 
                                    animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.5, 0.2] }}
                                    transition={{ duration: 2, repeat: Infinity }}
                                    className="absolute w-48 h-48 bg-orange-500/10 rounded-full blur-2xl"
                                />
                                
                                <motion.div 
                                    animate={{ top: ['0%', '100%', '0%'] }}
                                    transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
                                    className="absolute left-0 right-0 h-[1px] bg-orange-400 shadow-[0_0_20px_rgba(249,115,22,1)] z-10"
                                />

                                <div className="z-20 text-center">
                                    <div className="flex items-center justify-center space-x-2 mb-4">
                                        <div className="h-[1px] w-8 bg-orange-500/50" />
                                        <div className="text-orange-400 font-mono text-[11px] tracking-[0.4em] animate-pulse uppercase">Odogwu_Scan_Active</div>
                                        <div className="h-[1px] w-8 bg-orange-500/50" />
                                    </div>
                                    
                                    <div className="text-white font-bold text-2xl mb-2 uppercase tracking-widest px-6 drop-shadow-[0_0_15px_rgba(249,115,22,0.8)] font-mono">
                                        {mapLocation}
                                    </div>

                                    <div className="flex justify-center space-x-3 mt-4">
                                        {[0, 1, 2].map(i => (
                                            <motion.div 
                                                key={i}
                                                animate={{ scale: [1, 1.5, 1], opacity: [0.3, 1, 0.3] }}
                                                transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.2 }}
                                                className="w-1.5 h-1.5 bg-orange-400 rounded-full shadow-[0_0_8px_rgba(251,146,60,0.8)]" 
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Dynamic Data Overlays */}
                                <div className="absolute top-4 left-4 font-mono text-[7px] text-orange-400/60 text-left space-y-1">
                                    <div>SYS_AUTH: GRANTED</div>
                                    <div>SAT_LINK: ESTABLISHED</div>
                                    <div>ENCRYPTION: AES-256</div>
                                </div>

                                <div className="absolute bottom-4 right-4 font-mono text-[7px] text-orange-400/60 text-right space-y-1">
                                    <div>COORD_X: {(Math.random() * 1000).toFixed(2)}</div>
                                    <div>COORD_Y: {(Math.random() * 1000).toFixed(2)}</div>
                                    <div>SIG_STR: 98.4%</div>
                                </div>

                                <div className="absolute bottom-4 left-4 font-mono text-[8px] text-orange-500/80 text-left bg-orange-500/5 p-2 rounded border border-orange-500/20 backdrop-blur-sm">
                                    <div className="flex items-center space-x-2">
                                        <span className="opacity-50">LAT:</span>
                                        <span className="text-white">{(Math.random() * 180 - 90).toFixed(6)}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <span className="opacity-50">LON:</span>
                                        <span className="text-white">{(Math.random() * 360 - 180).toFixed(6)}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <span className="opacity-50">ALT:</span>
                                        <span className="text-white">{(Math.random() * 5000).toFixed(2)}m</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="w-full h-full flex flex-col">
                                <div className="flex justify-between items-center px-3 py-1.5 border-b border-orange-500/30 bg-orange-500/5 backdrop-blur-md">
                                    <div className="flex items-center space-x-3">
                                        <div className="relative flex items-center justify-center">
                                            <div className="absolute w-3 h-3 bg-orange-500/20 rounded-full animate-ping" />
                                            <div className="w-2 h-2 bg-orange-500 rounded-full shadow-[0_0_10px_#f97316]" />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[18px] font-mono font-black text-orange-500 tracking-[0.4em] uppercase drop-shadow-[0_0_15px_rgba(249,115,22,1)] leading-none animate-pulse">TARGET_LOCKED</span>
                                            <span className="text-[8px] font-mono text-orange-400 font-bold uppercase tracking-widest mt-1.5 opacity-80 shadow-black drop-shadow-md">LAT/LON_SIG_STABLE // ACCURACY: 99.9%</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <div className="flex space-x-1 h-3 items-center">
                                            <div className="w-[1px] h-full bg-orange-400/40 animate-[pulse_1s_infinite]" />
                                            <div className="w-[1px] h-2/3 bg-orange-400/40 animate-[pulse_1.5s_infinite]" />
                                            <div className="w-[1px] h-1/2 bg-orange-400/40 animate-[pulse_2s_infinite]" />
                                        </div>
                                        <button 
                                            onClick={() => setMapLocation(null)}
                                            className="text-orange-400/60 hover:text-orange-500 transition-all p-1 hover:bg-orange-500/10 rounded"
                                        >
                                            <StopIcon className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                                <div className={`flex-1 relative group ${hasScreenSaver ? 'bg-transparent' : 'bg-[#020617]'}`}>
                                    <iframe 
                                        width="100%" 
                                        height="100%" 
                                        frameBorder="0" 
                                        style={{ border: 0, filter: 'invert(90%) hue-rotate(180deg) brightness(0.7) contrast(1.4) saturate(0.5)' }} 
                                        src={`https://www.google.com/maps?q=${encodeURIComponent(mapLocation)}&output=embed`}
                                        allowFullScreen
                                    />
                                    {/* Hyper-realistic HUD overlays */}
                                    <div className="absolute inset-0 pointer-events-none border-[1px] border-blue-500/30 rounded-xl" />
                                    <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.1)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_3px,3px_100%]" />
                                    
                                    {/* Corner Accents */}
                                    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-500/60" />
                                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-500/60" />
                                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-500/60" />
                                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-500/60" />

                                    {/* Scanning Line */}
                                    <motion.div 
                                        animate={{ top: ['0%', '100%'] }}
                                        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                                        className="absolute left-0 right-0 h-[2px] bg-blue-400/20 shadow-[0_0_10px_rgba(59,130,246,0.5)] z-10"
                                    />

                                    {/* Data Readout */}
                                    <div className="absolute top-2 left-2 font-mono text-[6px] text-blue-400/80 bg-black/40 p-1 rounded backdrop-blur-sm border border-blue-500/20">
                                        TRGT_ID: {Math.random().toString(36).substring(7).toUpperCase()}
                                        <br />
                                        SCAN_LVL: OPTIMAL
                                    </div>

                                    {/* Triangulation Animation Overlay */}
                                    <AnimatePresence>
                                        {isTriangulating && (
                                            <motion.div 
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                                className="absolute inset-0 bg-blue-900/40 backdrop-blur-[2px] z-20 flex items-center justify-center overflow-hidden"
                                            >
                                                <div className="relative">
                                                    {/* Radar Rings */}
                                                    <motion.div 
                                                        animate={{ scale: [1, 4], opacity: [0.8, 0] }}
                                                        transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }}
                                                        className="absolute inset-0 border-2 border-blue-400 rounded-full"
                                                    />
                                                    <motion.div 
                                                        animate={{ scale: [1, 3], opacity: [0.5, 0] }}
                                                        transition={{ duration: 2, repeat: Infinity, ease: "easeOut", delay: 0.5 }}
                                                        className="absolute inset-0 border border-blue-400 rounded-full"
                                                    />
                                                    
                                                    {/* Central Text */}
                                                    <div className="relative flex flex-col items-center">
                                                        <div className="relative mb-4">
                                                            <CrosshairIcon className="h-16 w-16 text-blue-500 animate-pulse" />
                                                            <motion.div 
                                                                animate={{ rotate: 360 }}
                                                                transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                                                                className="absolute -inset-4 border border-dashed border-blue-500/30 rounded-full"
                                                            />
                                                        </div>
                                                        <div className="bg-black/80 backdrop-blur-md px-6 py-2 border-2 border-blue-500/50 rounded-lg shadow-[0_0_20px_rgba(59,130,246,0.3)] flex flex-col items-center">
                                                            <div className="flex items-center space-x-3 mb-1">
                                                                <div className="flex space-x-1">
                                                                    <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse shadow-[0_0_8px_#3b82f6]" />
                                                                    <div className="w-1.5 h-1.5 bg-blue-500/40 rounded-full" />
                                                                </div>
                                                                <span className="font-mono text-sm font-black text-blue-400 tracking-[0.4em] uppercase drop-shadow-[0_0_10px_rgba(96,165,250,1)]">Triangulating</span>
                                                            </div>
                                                            <div className="font-mono text-[8px] text-blue-300/80 tracking-widest uppercase opacity-70">
                                                                Signal Strength: Optimal // Sat_Link: Active
                                                            </div>
                                                        </div>
                                                        <div className="mt-4 font-mono text-[10px] text-blue-400 font-bold bg-blue-900/30 px-3 py-1 rounded-full border border-blue-500/20 backdrop-blur-sm flex space-x-6">
                                                            <span className="flex items-center"><span className="opacity-50 mr-1">LAT:</span>{(currentCoords?.lat || 0).toFixed(6)}</span>
                                                            <span className="flex items-center"><span className="opacity-50 mr-1">LON:</span>{(currentCoords?.lon || 0).toFixed(6)}</span>
                                                        </div>
                                                    </div>

                                                    {/* Moving scan lines */}
                                                    <motion.div 
                                                        animate={{ rotate: 360 }}
                                                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                                                        className="absolute -inset-20 border-l border-blue-400/20 origin-center"
                                                    />
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Arc Visualizer / Idle State - Now scales down when map is active or screen saver + voice active */}
            <motion.div 
                animate={{ 
                    scale: (isMapActive || !!directionsData) ? 0.4 : (hasScreenSaver && isVoiceActive) ? 0.35 : 1,
                    y: (isMapActive || !!directionsData) ? -155 : (hasScreenSaver && isVoiceActive) ? 0 : 0,
                    x: (isMapActive || !!directionsData) ? -110 : (hasScreenSaver && isVoiceActive) ? -185 : 0,
                    opacity: (isMapActive || !!directionsData) ? 1 : 1
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="w-full h-full flex items-center justify-center pointer-events-none z-[60]"
            >
                <AnimatePresence mode="wait">
                    {isEndingTransmission ? (
                        <motion.div 
                            key="ending"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.2 }}
                            className="flex flex-col items-center justify-center space-y-4"
                        >
                            <div className="relative">
                                <div className="w-48 h-[2px] bg-blue-500/50 animate-pulse" />
                                <div className="absolute inset-0 bg-blue-400 blur-sm animate-pulse" />
                            </div>
                            <div className="font-mono text-[10px] text-blue-400 tracking-[0.5em] animate-pulse">
                                SIGNAL_TERMINATED
                            </div>
                            <div className="flex space-x-1">
                                {[1, 2, 3].map(i => (
                                    <div key={i} className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.1}s` }} />
                                ))}
                            </div>
                        </motion.div>
                    ) : (status === 'listening' || status === 'speaking') ? (
                        <motion.div 
                            key="active"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.1 }}
                            className="w-full h-full flex items-center justify-center"
                        >
                            <div className="w-full max-w-[220px]">
                                {status === 'listening' && inputAnalyser && <ArcVisualizer analyserNode={inputAnalyser} />}
                                {status === 'speaking' && outputAnalyser && <ArcVisualizer analyserNode={outputAnalyser} />}
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="idle"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="flex flex-col items-center justify-center"
                        >
                            <div className="relative mb-8 animate-side-to-side">
                                <BotIcon className="h-32 w-32 text-blue-400 drop-shadow-[0_0_25px_rgba(59,130,246,0.6)]" />
                            </div>
                            <div className="h-10 flex items-center justify-center">
                                {error ? (
                                    <p className="text-red-400 text-xs font-black uppercase tracking-[0.2em]">{error}</p>
                                ) : (
                                    <p className="text-slate-500 text-xs font-black uppercase tracking-[0.3em]">System Standby</p>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>

        {/* Mic Button - Now scales down when map is active */}
        <motion.div 
            animate={{ 
                scale: isMapActive ? 0.4 : 1,
                y: isMapActive ? 35 : 0
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="pb-8 flex flex-col items-center z-50"
        >
            <button 
              onClick={handleMicClick} 
              className={`group p-8 rounded-full transition-all duration-500 shadow-2xl relative ${status === 'listening' || status === 'speaking' ? 'bg-red-500 scale-110 shadow-red-500/20' : 'bg-blue-600 shadow-blue-600/20 hover:scale-105'}`}
            >
                <div className={`absolute inset-0 rounded-full border-4 border-white/20 animate-ping ${status === 'listening' ? 'block' : 'hidden'}`} />
                {status === 'listening' || status === 'speaking' ? <StopIcon className="h-8 w-8 text-white" /> : <MicIcon className="h-8 w-8 text-white" />}
            </button>
            
            {!isMapActive && (
                <p className="mt-6 text-[10px] font-black uppercase tracking-[0.4em] text-slate-600">
                    {status === 'idle' ? 'Tap to Wake' : status}
                </p>
            )}
        </motion.div>
      </div>
    </Widget>
  );
});
