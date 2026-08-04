import { useState, useEffect, useMemo, useCallback } from 'react';
import { produce } from 'immer';
import { useAuth } from './useAuth';
import { supabase, getEnv } from '../firebaseConfig';
import { aiService } from '../services/aiService';
import { GoogleGenAI } from '@google/genai';
import { 
    CalendarEvent, Task, Badge, Highlight, CircleMember, Integration, 
    Currency, Bill, ScheduledCall, Challenge, AssistantPersona, 
    FocusSession, UserProfile, UserMood, AmbientSound, SyncStatus, 
    WisdomState, ContestState, ScanType, AvailableCurrency, KeyDate, 
    DataSettings, DailyPhrase, TeamScores, HealthConnectionStatus,
    SyncedContact, CurrentWeather, ForecastDay
} from '../types';

/**
 * Convex API Reference. 
 * Strictly using strings to avoid resolution errors on missing generated files.
 */
const api = {
    tasks: {
        get: "tasks:get",
        add: "tasks:add",
        toggle: "tasks:toggle"
    },
    users: {
        getProfile: "users:getProfile",
        updateProfile: "users:updateProfile"
    }
} as any;

const initialLocalData = {
    tasks: [
        { id: 1, text: 'Finalize Q3 report', completed: false, due: 'Today, 5:00 PM', reminder: 'voice', category: 'Work' },
        { id: 2, text: 'Book flight to NYC', completed: false, reminder: 'none', category: 'Personal' },
    ] as Task[],
    calendarEvents: [
        { id: 1, time: '10:00 AM', title: 'Team Sync Meeting', color: 'bg-blue-500', date: new Date(), reminder: 'none' },
    ] as CalendarEvent[],
    badges: [{ id: 3, title: 'Founder', description: 'Early supporter', achieved: true, icon: 'StarIcon' }] as Badge[],
    integrations: [
        { id: 'google-calendar', name: 'Google Calendar', icon: 'GmailIcon', connected: false },
        { id: 'mobile-device', name: 'Mobile Device', icon: 'SmartphoneIcon', connected: false }
    ] as Integration[],
    financeData: { balance: 0, upcomingBills: [{ id: 1, name: 'Rent', amount: 0, due: 'in 3 days' }] as Bill[], spendingCategory: 'Groceries', spendingAmount: 345.21 },
    healthData: { steps: 8450, targetSteps: 10000, sleepHours: 7.5, heartRate: 72 },
    focusSession: { isActive: false, isPaused: false, startTime: null, duration: 25, linkedTaskIds: [], ambientSound: 'none' as AmbientSound, ambientVolume: 0.5, pauseTime: null },
    userProfile: { 
        name: 'User', 
        contact: '', 
        goals: 'Productivity first.', 
        language: 'en', 
        region: 'UTC', 
        socials: { google: false, facebook: false, linkedin: false }, 
        mood: 'balanced' as UserMood,
        role: 'user' as any,
        isDeviceSynced: false
    },
    loginHistory: [{ id: 1, device: 'Browser', location: 'Remote', timestamp: 'Now', isCurrent: true }],
    weather: { current: null, forecast: [], error: null },
    scheduledCalls: [] as ScheduledCall[],
    challenges: [] as Challenge[],
    syncedContacts: [] as SyncedContact[],
    calendarSyncStatus: 'idle' as 'idle' | 'syncing' | 'synced',
    contactsSyncStatus: 'idle' as 'idle' | 'syncing' | 'synced',
    birthdayEvent: null as CalendarEvent | null,
    keyDates: [] as KeyDate[],
    circleMembers: [
        { id: 1, name: 'Sarah', avatar: 'https://i.pravatar.cc/150?u=sarah', progress: 85, timeSaved: 120 },
        { id: 2, name: 'Mike', avatar: 'https://i.pravatar.cc/150?u=mike', progress: 40, timeSaved: 45 }
    ] as CircleMember[],
    highlights: [{ id: 1, userName: 'Sarah', avatar: 'https://i.pravatar.cc/150?u=sarah', text: 'Just hit my steps goal for the 10th day in a row!', timestamp: '2h ago' }] as Highlight[],
    dataSettings: { isLocalProcessing: false },
    dailyPhrase: null as DailyPhrase | null,
    teamScores: { nova: 1204, odogwu: 1337 },
    isPremium: false,
    premiumExpiry: null as string | null,
    timeSaved: 0,
    currency: 'USD',
        availableCurrencies: [
            { code: 'USD', symbol: '$' },
            { code: 'NGN', symbol: '₦' },
            { code: 'GBP', symbol: '£' },
            { code: 'EUR', symbol: '€' },
            { code: 'CAD', symbol: 'C$' },
            { code: 'AUD', symbol: 'A$' },
            { code: 'JPY', symbol: '¥' },
            { code: 'CNY', symbol: '¥' },
            { code: 'ZAR', symbol: 'R' },
            { code: 'KES', symbol: 'KSh' },
            { code: 'GHS', symbol: 'GH₵' },
            { code: 'INR', symbol: '₹' },
            { code: 'EGP', symbol: 'E£' },
            { code: 'MAD', symbol: 'DH' },
            { code: 'DZD', symbol: 'DA' },
            { code: 'TND', symbol: 'DT' },
            { code: 'UGX', symbol: 'USh' },
            { code: 'RWF', symbol: 'FRw' },
            { code: 'TZS', symbol: 'TSh' },
            { code: 'ETB', symbol: 'Br' }
        ],
    assistantPersona: 'Nova' as AssistantPersona,
    isFirstLaunch: typeof window !== 'undefined' ? localStorage.getItem('nova_has_launched') !== 'true' : true,
    hasSeenTour: typeof window !== 'undefined' ? localStorage.getItem('nova_has_seen_tour') === 'true' : false,
    userPin: null as string | null,
    financialConnections: { quickbooks: false },
    healthConnections: { googleFit: false, appleHealth: false, lastSynced: undefined, permissions: { steps: true, sleep: true, heartRate: true, activity: true } },
    isDeviceSynced: false,
    registeredBiometricType: null as ScanType | null,
    wisdomState: { currentWisdom: '', count: 0, lastDate: new Date().toISOString().split('T')[0] },
    contestState: { shares: 0, hasEntered: false, rank: 45 }
};

export const useMockData = () => {
    const { user } = useAuth();
    
    // --- LOCAL STATE (PRIMARY) ---
    const [localData, setLocalData] = useState(() => ({
        ...initialLocalData,
        isFirstLaunch: typeof window !== 'undefined' ? localStorage.getItem('nova_has_launched') !== 'true' : true,
        hasSeenTour: typeof window !== 'undefined' ? localStorage.getItem('nova_has_seen_tour') === 'true' : false,
    }));
    const [isLoaded, setIsLoaded] = useState(!user);

    // Load data from Supabase if user is logged in
    useEffect(() => {
        if (user) {
            setIsLoaded(false);
            
            // SAFETY TIMEOUT: If Supabase takes too long (e.g. network hang on mobile), force app to load
            const safetyTimeout = setTimeout(() => {
                setIsLoaded(true);
                console.warn("Nova Identity: Profile load timed out. Proceeding with local data.");
            }, 5000); // 5 seconds max wait

            const loadUserData = async () => {
                try {
                    const { data: profile, error } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', user.id)
                        .single();
                    
                    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "no rows found"

                    if (profile) {
                        const profileData = profile.data || {};
                        
                        setLocalData(prev => {
                            const metadata = user.user_metadata || {};
                            let name = profileData.userProfile?.name || profileData.name || metadata.name || metadata.full_name || prev.userProfile.name;
                            
                            // If name is still "User", try to derive from email
                            if (name === 'User' && user.email) {
                                name = user.email.split('@')[0].split('.')[0];
                                name = name.charAt(0).toUpperCase() + name.slice(1);
                            }

                            return {
                                ...prev,
                                ...profileData,
                                userProfile: { 
                                    ...prev.userProfile, 
                                    ...(profileData.userProfile || {}), 
                                    name 
                                },
                                // Restore integrations and ensure mobile sync state is consistent
                                integrations: (profileData.integrations || prev.integrations).map((int: Integration) => 
                                    int.id === 'mobile-device' 
                                        ? { ...int, connected: profileData.isDeviceSynced ?? prev.isDeviceSynced } 
                                        : int
                                ),
                                isDeviceSynced: profileData.isDeviceSynced ?? prev.isDeviceSynced,
                                isPremium: profileData.isPremium ?? prev.isPremium,
                                financeData: profileData.financeData || prev.financeData,
                                // Only set isFirstLaunch to false if it's already false in localStorage
                                isFirstLaunch: localStorage.getItem('nova_has_launched') !== 'true'
                            };
                        });
                    }
                } catch (err) {
                    console.warn("Nova Identity: Failed to load profile from Supabase:", err);
                } finally {
                    clearTimeout(safetyTimeout);
                    setIsLoaded(true);
                }
            };
            loadUserData();
        } else {
            setIsLoaded(true);
        }
    }, [user]);

    const updateData = useCallback((updater: (draft: any) => void) => {
        setLocalData(prev => {
            const next = produce(prev, (draft) => {
                updater(draft);
            }) as any;
            
            // SYNC TO SUPABASE IF AVAILABLE
            if (user) {
                // Persist the entire relevant state instead of just userProfile
                const persistData = {
                    userProfile: next.userProfile,
                    integrations: next.integrations,
                    isDeviceSynced: next.isDeviceSynced,
                    isPremium: next.isPremium,
                    financeData: next.financeData,
                    keyDates: next.keyDates,
                    healthConnections: next.healthConnections,
                    dataSettings: next.dataSettings
                };

                supabase.from('profiles').upsert({
                    id: user.id,
                    data: persistData,
                    updated_at: new Date().toISOString()
                }).then(({ error }) => {
                    if (error) console.error("Nova Identity: Supabase sync error:", error);
                });
            }
            return next;
        });
    }, [user]);

    const helpers = useMemo(() => ({
        completeFirstLaunch: () => updateData(d => { 
            d.isFirstLaunch = false; 
            if (typeof window !== 'undefined') localStorage.setItem('nova_has_launched', 'true');
        }),
        completeTour: () => updateData(d => { 
            d.hasSeenTour = true; 
            if (typeof window !== 'undefined') localStorage.setItem('nova_has_seen_tour', 'true');
        }),
        toggleTask: (id: number) => {
            updateData(d => {
                const task = d.tasks.find(t => t.id === id);
                if(task) { task.completed = !task.completed; d.timeSaved += 5; }
            });
        },
        addTask: (task: any) => {
            const newTaskId = Date.now() + Math.floor(Math.random() * 1000);
            
            // Fast initial categorization heuristic
            let initialCategory = task.category;
            if (!initialCategory && task.text) {
                const lower = task.text.toLowerCase();
                if (/\b(meeting|report|email|client|project|bug|review|code|presentation|slack|zoom|office|deadline|launch|pr|sync|doc|sheet|slides|deck|invoice|salary)\b/.test(lower)) {
                    initialCategory = 'Work';
                } else if (/\b(buy|shop|store|groceries|grocery|pick up|pickup|drop off|dropoff|dry cleaning|bank|mail|post office|pharmacy|milk|prescription|return|repair|gas)\b/.test(lower)) {
                    initialCategory = 'Errands';
                } else {
                    initialCategory = 'Personal';
                }
            }

            const newTask: Task = {
                ...task,
                id: newTaskId,
                completed: false,
                category: initialCategory || 'Personal',
            };

            updateData(d => { d.tasks.push(newTask); });

            // Asynchronously refine category via Gemini AI service if category was not manually specified
            if (!task.category && task.text) {
                aiService.categorizeTask(task.text).then(aiCategory => {
                    updateData(d => {
                        const targetTask = d.tasks.find(t => t.id === newTaskId);
                        if (targetTask) {
                            targetTask.category = aiCategory;
                        }
                    });
                }).catch(err => {
                    console.warn("Nova: AI Task Categorization error:", err);
                });
            }
        },
        updateTask: (id: number, data: any) => updateData(d => { const i = d.tasks.findIndex(t => t.id === id); if(i > -1) d.tasks[i] = { ...d.tasks[i], ...data }; }),
        addCalendarEvent: (event: any) => updateData(d => { d.calendarEvents.push({ ...event, id: Date.now() + Math.floor(Math.random() * 1000), color: 'bg-blue-500' }); }),
        updateCalendarEvent: (id: number, data: any) => updateData(d => { const i = d.calendarEvents.findIndex(e => e.id === id); if(i > -1) d.calendarEvents[i] = { ...d.calendarEvents[i], ...data }; }),
        deleteCalendarEvent: (id: number) => updateData(d => { d.calendarEvents = d.calendarEvents.filter(e => e.id !== id); }),
        syncGoogleCalendar: async () => {
            console.log("Nova: syncGoogleCalendar initiated");
            updateData(d => { 
                d.calendarSyncStatus = 'syncing'; 
                const gCal = d.integrations.find(i => i.id === 'google-calendar');
                if (gCal) {
                    console.log("Nova: Marking Google Calendar as connected in local state");
                    gCal.connected = true;
                }
            });
            try {
                const response = await fetch('/api/calendar/events', {
                    headers: {
                        'X-User-Id': user?.id || '',
                        'Accept': 'application/json'
                    },
                    credentials: 'include'
                });
                
                if (response.status === 401) {
                    const errorData = await response.json();
                    console.warn("Nova: Google session expired or unauthorized:", errorData);
                    updateData(d => {
                        d.calendarSyncStatus = 'idle';
                        const gCal = d.integrations.find(i => i.id === 'google-calendar');
                        if (gCal) gCal.connected = false;
                    });
                    return { success: false, error: 'Unauthorized' };
                }

                if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
                const events = await response.json();
                console.log(`Nova: Fetched ${events.length} events from Google Calendar API`);
                
                let specialEvents: string[] = [];
                const today = new Date();

                updateData(d => {
                    d.calendarEvents = events.map((e: any) => {
                        const eventDate = new Date(e.start.dateTime || e.start.date);
                        const title = e.summary || 'Untitled Event';
                        const lowerTitle = title.toLowerCase();
                        
                        let color = 'bg-blue-500';
                        if (lowerTitle.includes('birthday')) {
                            color = 'bg-pink-500';
                            const isToday = eventDate.getDate() === today.getDate() && eventDate.getMonth() === today.getMonth();
                            if (isToday) {
                                specialEvents.push(`It's ${title}!`);
                                d.birthdayEvent = {
                                    id: e.id,
                                    title: title,
                                    time: eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                                    date: eventDate,
                                    color: color,
                                    reminder: 'none'
                                };
                            }
                        } else if (lowerTitle.includes('meeting') || lowerTitle.includes('sync')) {
                            color = 'bg-indigo-500';
                        } else if (lowerTitle.includes('deadline') || lowerTitle.includes('urgent')) {
                            color = 'bg-red-500';
                        } else if (lowerTitle.includes('flight') || lowerTitle.includes('travel')) {
                            color = 'bg-amber-500';
                        } else if (lowerTitle.includes('gym') || lowerTitle.includes('workout')) {
                            color = 'bg-emerald-500';
                        }

                        return {
                            id: e.id,
                            title: title,
                            time: eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            date: eventDate,
                            color: color,
                            reminder: 'voice' as const
                        };
                    });
                    
                    d.calendarSyncStatus = 'synced';
                    const gCal = d.integrations.find(i => i.id === 'google-calendar');
                    if (gCal) gCal.connected = true;
                });
                
                setTimeout(() => {
                    updateData(d => { d.calendarSyncStatus = 'idle'; });
                }, 3000);

                return { success: true, specialEvents };
            } catch (error: any) {
                console.error("Nova: Google Sync Error:", error);
                updateData(d => { d.calendarSyncStatus = 'idle'; });
                return { success: false, error: error.message || 'Sync failed' };
            }
        },
        disconnectIntegration: (id: string) => updateData(d => {
            const int = d.integrations.find(i => i.id === id);
            if (int) {
                int.connected = false;
                if (id === 'google-calendar') {
                    d.calendarEvents = [];
                }
                if (id === 'mobile-device') {
                    d.isDeviceSynced = false;
                    d.syncedContacts = [];
                }
            }
        }),
        toggleIntegration: (id: string) => updateData(d => { 
            const int = d.integrations.find(i => i.id === id); 
            if(int) {
                int.connected = !int.connected;
                console.log(`Nova: Toggled integration ${id} to ${int.connected}`);
            }
        }),
        connectIntegration: (id: string) => updateData(d => {
            const int = d.integrations.find(i => i.id === id);
            if (int) {
                console.log(`Nova: Force connecting integration ${id}`);
                int.connected = true;
            }
        }),
        syncContacts: async () => {
            console.log("Nova: syncContacts initiated");
            updateData(d => { 
                d.contactsSyncStatus = 'syncing';
                const mobile = d.integrations.find(i => i.id === 'mobile-device');
                if (mobile) mobile.connected = true;
                d.isDeviceSynced = true;
            });
            
            // Try Contact Picker API for real contacts if supported
            let realContacts: SyncedContact[] = [];
            try {
                // @ts-ignore
                if ('contacts' in navigator && 'select' in navigator.contacts) {
                    // @ts-ignore
                    const props = await navigator.contacts.getProperties();
                    // @ts-ignore
                    const contacts = await navigator.contacts.select(props, { multiple: true });
                    
                    realContacts = contacts.map((c: any, index: number) => ({
                        id: Date.now() + index,
                        name: c.name?.[0] || 'Unknown',
                        email: c.email?.[0] || '',
                        phone: c.tel?.[0] || '',
                        status: 'available'
                    }));
                }
            } catch (err) {
                console.warn("Nova: Real contact sync declined or failed:", err);
            }

            // Simulate contact syncing
            setTimeout(() => {
                updateData(d => {
                    d.contactsSyncStatus = 'synced';
                    // Add real contacts if found, otherwise use mock data
                    if (realContacts.length > 0) {
                        d.syncedContacts = [...realContacts, ...d.syncedContacts].slice(0, 50);
                    } else if (d.syncedContacts.length === 0) {
                        d.syncedContacts = [
                            { id: 101, name: 'Alex Johnson', email: 'alex@example.com', phone: '+1 555-0123', status: 'connected' },
                            { id: 102, name: 'Jordan Smith', email: 'jordan@example.com', phone: '+1 555-0456', status: 'available' },
                            { id: 103, name: 'Casey Reed', email: 'casey@example.com', phone: '+1 555-0789', status: 'away' }
                        ];
                    }
                });
                console.log("Nova: syncContacts completed");
            }, 3000);
        },
        toggleDeviceSync: () => updateData(d => { 
            d.isDeviceSynced = !d.isDeviceSynced;
            d.userProfile.isDeviceSynced = d.isDeviceSynced;
            const mobile = d.integrations.find(i => i.id === 'mobile-device');
            if (mobile) mobile.connected = d.isDeviceSynced;
        }),
        addIntegration: (name: string) => updateData(d => { d.integrations.push({ id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`, name, icon: 'LinkIcon', connected: false }); }),
        updateIntegrationName: (id: string, name: string) => updateData(d => { const int = d.integrations.find(i => i.id === id); if(int) int.name = name; }),
        addBill: (name: string, amount: number, due: string) => updateData(d => { d.financeData.upcomingBills.push({ id: Date.now() + Math.floor(Math.random() * 1000), name, amount, due }); }),
        updateBill: (id: number, data: any) => updateData(d => { const i = d.financeData.upcomingBills.findIndex(b => b.id === id); if(i > -1) d.financeData.upcomingBills[i] = { ...d.financeData.upcomingBills[i], ...data }; }),
        deleteBill: (id: number) => updateData(d => { d.financeData.upcomingBills = d.financeData.upcomingBills.filter(b => b.id !== id); }),
        addScheduledCall: (contactName: string, time: string) => updateData(d => { d.scheduledCalls.push({ id: Date.now() + Math.floor(Math.random() * 1000), contactName, time }); }),
        updateScheduledCall: (id: number, data: any) => updateData(d => { const i = d.scheduledCalls.findIndex(c => c.id === id); if(i > -1) d.scheduledCalls[i] = { ...d.scheduledCalls[i], ...data }; }),
        deleteScheduledCall: (id: number) => updateData(d => { d.scheduledCalls = d.scheduledCalls.filter(c => c.id !== id); }),
        addChallenge: (challenge: any) => updateData(d => { d.challenges.push({ ...challenge, id: Date.now() }); }),
        togglePremium: () => updateData(d => { 
            d.isPremium = !d.isPremium; 
            if (d.isPremium) {
                const expiry = new Date();
                expiry.setDate(expiry.getDate() + 30);
                d.premiumExpiry = expiry.toISOString();
            } else {
                d.premiumExpiry = null;
            }
        }),
        addCurrency: (curr: any) => updateData(d => { d.availableCurrencies.push(curr); d.currency = curr.code; }),
        setCurrency: (c: string) => updateData(d => { d.currency = c; }),
        setAssistantPersona: (p: AssistantPersona) => updateData(d => { d.assistantPersona = p; }),
        setUserPin: (pin: string | null) => updateData(d => { d.userPin = pin; }),
        toggleFinancialConnection: (s: any) => updateData(d => { d.financialConnections[s] = !d.financialConnections[s]; }),
        startFocusSession: (config: any) => updateData(d => { d.focusSession = { ...config, isActive: true, isPaused: false, startTime: Date.now() }; }),
        stopFocusSession: () => updateData(d => { d.focusSession = initialLocalData.focusSession; }),
        togglePauseFocusSession: () => updateData(d => { d.focusSession.isPaused = !d.focusSession.isPaused; }),
        updateUserProfile: (data: any) => updateData(d => { d.userProfile = { ...d.userProfile, ...data }; }),
        toggleSocialConnection: (s: any) => updateData(d => { d.userProfile.socials[s] = !d.userProfile.socials[s]; }),
        signOutAll: () => updateData(d => { d.loginHistory = d.loginHistory.filter(e => e.isCurrent); }),
        toggleHealthConnection: (s: any) => updateData(d => { d.healthConnections[s] = !d.healthConnections[s]; }),
        confirmAppleHealthConnection: (p: any) => updateData(d => { d.healthConnections.appleHealth = true; }),
        closeAppleHealthModal: () => {},
        registerBiometric: (t: ScanType) => updateData(d => { d.registeredBiometricType = t; }),
        addKeyDate: (date: any) => updateData(d => { d.keyDates.push({ ...date, id: Date.now() + Math.floor(Math.random() * 1000) }); }),
        updateKeyDate: (id: number, data: any) => updateData(d => { const i = d.keyDates.findIndex(kd => kd.id === id); if(i > -1) d.keyDates[i] = { ...d.keyDates[i], ...data }; }),
        deleteKeyDate: (id: number) => updateData(d => { d.keyDates = d.keyDates.filter(kd => kd.id !== id); }),
        toggleLocalProcessing: () => updateData(d => { d.dataSettings.isLocalProcessing = !d.dataSettings.isLocalProcessing; }),
        generateNewDailyPhrase: async () => {
            try {
                const prompt = `Generate a short, inspiring daily phrase for a personal assistant app named Nova. 
                Provide two versions:
                1. Nova's version: Modern, sophisticated, and elegant standard English in a stylish, decent manner.
                2. Odogwu's version: Authentic Nigerian Pidgin English mixed with modern slang. Address the user as 'Oga', 'Boss', 'Chief', or 'Senior Man'.
                Return as JSON: { novaPhrase: string, odogwuPhrase: string }`;

                const response = await aiService.generate({
                    model: 'gemini-2.0-flash-exp',
                    contents: [{ role: 'user', parts: [{ text: prompt }] }],
                    config: { responseMimeType: 'application/json' }
                });

                const result = JSON.parse(response.text || "{}");
                updateData(d => {
                    d.dailyPhrase = {
                        id: Date.now().toString(),
                        novaPhrase: result.novaPhrase || "Excellence is not an act, but a habit.",
                        odogwuPhrase: result.odogwuPhrase || "Oga, consistency na the key to success.",
                        votedFor: null
                    };
                });
            } catch (err) {
                console.error("Failed to generate daily phrase:", err);
            }
        },
        voteForTeam: (team: any) => updateData(d => { if (d.dailyPhrase) d.dailyPhrase.votedFor = team; }),
        setMood: (m: UserMood) => updateData(d => { d.userProfile.mood = m; }),
        clearBirthdayEvent: () => updateData(d => { d.birthdayEvent = null; }),
        trackWisdomUsage: (w: string) => updateData(d => { d.wisdomState.count++; d.wisdomState.currentWisdom = w; }),
        trackShare: () => updateData(d => { d.contestState.shares++; d.contestState.hasEntered = true; }),
    }), [user, updateData]);


    // --- WEATHER FETCHING ---
    useEffect(() => {
        const fetchWeather = async () => {
            try {
                // Using wttr.in for free weather data without an API key
                // Added timeout to prevent infinite spinning
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000);
                
                const response = await fetch('https://wttr.in/?format=j1', { signal: controller.signal });
                clearTimeout(timeoutId);
                
                if (!response.ok) throw new Error('Weather service unavailable');
                const data = await response.json();
                
                if (!data.current_condition || !data.current_condition[0]) {
                    throw new Error('Invalid weather data format');
                }

                const currentCondition = data.current_condition[0];
                const weatherDesc = currentCondition.weatherDesc[0].value;
                
                // Map wttr.in codes to our icons if possible, or just use a default
                // For simplicity, we'll use some basic mapping
                const iconMap: Record<string, string> = {
                    'Clear': 'SunIcon',
                    'Sunny': 'SunIcon',
                    'Partly cloudy': 'CloudIcon',
                    'Cloudy': 'CloudIcon',
                    'Overcast': 'CloudIcon',
                    'Mist': 'CloudIcon',
                    'Patchy rain possible': 'CloudRainIcon',
                    'Light rain': 'CloudRainIcon',
                    'Heavy rain': 'CloudRainIcon',
                };

                const current: CurrentWeather = {
                    temperature: parseInt(currentCondition.temp_C),
                    description: weatherDesc,
                    icon: iconMap[weatherDesc] || 'SunIcon',
                    location: data.nearest_area[0].areaName[0].value,
                    feelsLike: parseInt(currentCondition.FeelsLikeC),
                    humidity: parseInt(currentCondition.humidity),
                    windSpeed: parseInt(currentCondition.windspeedKmph),
                    uvIndex: parseInt(currentCondition.uvIndex),
                    visibility: parseInt(currentCondition.visibility)
                };

                const forecast: ForecastDay[] = data.weather.slice(1, 4).map((w: any) => ({
                    day: new Date(w.date).toLocaleDateString('en-US', { weekday: 'short' }),
                    icon: iconMap[w.hourly[4].weatherDesc[0].value] || 'SunIcon',
                    high: parseInt(w.maxtempC),
                    low: parseInt(w.mintempC)
                }));

                updateData(d => {
                    d.weather = { current, forecast, error: null };
                });
            } catch (err) {
                console.error("Weather Fetch Error:", err);
                // Fallback to mock data if API fails to prevent infinite spinning
                updateData(d => {
                    d.weather = {
                        current: {
                            temperature: 24,
                            description: 'Partly Cloudy',
                            icon: 'CloudIcon',
                            location: 'Lagos, Nigeria',
                            feelsLike: 26,
                            humidity: 65,
                            windSpeed: 12,
                            uvIndex: 5,
                            visibility: 10
                        },
                        forecast: [
                            { day: 'Thu', icon: 'SunIcon', high: 28, low: 22 },
                            { day: 'Fri', icon: 'CloudRainIcon', high: 26, low: 21 },
                            { day: 'Sat', icon: 'SunIcon', high: 29, low: 23 }
                        ],
                        error: null
                    };
                });
            }
        };

        fetchWeather();
        // Refresh weather every 30 minutes
        const interval = setInterval(fetchWeather, 30 * 60 * 1000);
        return () => clearInterval(interval);
    }, [updateData]);

    // --- EXPIRATION CHECK ---
    useEffect(() => {
        if (localData.isPremium && localData.premiumExpiry) {
            const expiryDate = new Date(localData.premiumExpiry);
            const now = new Date();
            if (now > expiryDate) {
                updateData(d => {
                    d.isPremium = false;
                    d.premiumExpiry = null;
                });
            }
        }
    }, [localData.isPremium, localData.premiumExpiry]);
    
    // Safety check for data - Fallback to local
    const data = useMemo(() => ({ 
        ...localData, 
        healthSyncStatus: (localData as any).healthSyncStatus || 'idle', 
        isAppleHealthModalOpen: (localData as any).isAppleHealthModalOpen || false, 
        calendarSyncStatus: localData.calendarSyncStatus || 'idle', 
        isGeneratingPhrase: (localData as any).isGeneratingPhrase || false 
    }), [localData]);

    // Auto-sync Google Calendar on load if connected
    useEffect(() => {
        if (!isLoaded || !user) return;
        
        const gCal = data.integrations.find(i => i.id === 'google-calendar');
        if (gCal?.connected && data.calendarSyncStatus === 'idle' && data.calendarEvents.length === 0) {
            console.log("Nova: Auto-syncing Google Calendar on data load...");
            helpers.syncGoogleCalendar();
        }
    }, [isLoaded, user, data.integrations, data.calendarEvents.length, data.calendarSyncStatus, helpers]);

    return useMemo(() => ({ data, isLoaded, ...helpers }), [data, isLoaded, helpers]);
};