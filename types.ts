
export type ReminderType = 'voice' | 'vibration' | 'none';
export type VoiceOption = 'Zephyr' | 'Puck';
export type AssistantPersona = 'Nova' | 'Odogwu' | 'Both';
export type Currency = string;

export interface AvailableCurrency {
  code: string;
  symbol: string;
}

export type AmbientSound = 'none' | 'white-noise' | 'rain' | 'forest' | 'cafe';
export type HealthService = 'googleFit' | 'appleHealth';

export type SyncStatus = 'idle' | 'handshake' | 'authorizing' | 'fetching' | 'synced' | 'error';

export interface HealthPermissions {
    steps: boolean;
    sleep: boolean;
    heartRate: boolean;
    activity: boolean;
}

export interface HealthConnectionStatus {
  googleFit: boolean;
  appleHealth: boolean;
  lastSynced?: Date;
  permissions?: HealthPermissions;
}

export interface SocialConnections {
  google: boolean;
  facebook: boolean;
  linkedin: boolean;
}

export interface SyncedContact {
    id: string;
    name: string;
    avatar: string;
    interests?: string[];
    lastContact?: Date;
}

export interface KeyDate {
    id: number;
    contactId: string;
    name: string;
    date: Date;
    type: 'birthday' | 'anniversary' | 'custom';
}

export type UserMood = 'energetic' | 'balanced' | 'tired' | 'stressed';

export type UserRole = 'super_admin' | 'admin' | 'user';

export interface UserProfile {
    name: string;
    contact: string;
    goals: string;
    language: string;
    region: string;
    socials: SocialConnections;
    preferredTitle?: string;
    mood: UserMood;
    screenSaverImage?: string;
    role: UserRole;
    isDeviceSynced: boolean;
}

export interface FocusSession {
  isActive: boolean;
  isPaused: boolean;
  startTime: number | null;
  duration: number; // in minutes
  linkedTaskIds: number[];
  ambientSound: AmbientSound;
  ambientVolume: number; // 0 to 1
  pauseTime?: number | null;
}

export type TaskCategory = 'Work' | 'Personal' | 'Errands';

export interface Task {
  id: number;
  text: string;
  completed: boolean;
  due?: string;
  reminder?: ReminderType;
  category?: TaskCategory;
}

export interface CalendarEvent {
  id: number;
  time: string;
  title: string;
  color: string;
  date: Date;
  reminder?: ReminderType;
}

export interface Badge {
  id: number;
  title: string;
  description: string;
  achieved: boolean;
  icon: string;
}

export interface Highlight {
  id: number;
  userName: string;
  avatar: string;
  text: string;
  timestamp: string;
}

export interface CircleMember {
  id: number;
  name: string;
  avatar: string;
  progress: number;
  timeSaved: number; // in minutes
}

export interface Integration {
  id: string;
  name: string;
  icon: string;
  connected: boolean;
}

export interface Bill {
  id: number;
  name: string;
  amount: number;
  due: string;
}

export interface ScheduledCall {
  id: number;
  contactName: string;
  time: string;
}

export interface Challenge {
  id: number;
  title: string;
  metric: 'tasks' | 'steps';
  goal: number;
}

export interface Suggestion {
  id: number;
  text: string;
  icon: string;
}

export interface LoginHistoryEntry {
  id: number;
  device: string;
  location: string;
  timestamp: string;
  isCurrent?: boolean;
}

export interface CurrentWeather {
  temperature: number;
  description: string;
  icon: string;
  location: string;
  feelsLike?: number;
  humidity?: number;
  windSpeed?: number;
  uvIndex?: number;
  visibility?: number;
}

export interface ForecastDay {
  day: string;
  icon: string;
  high: number;
  low: number;
}

export type ScanType = 'face' | 'fingerprint';

export interface DataSettings {
    isLocalProcessing: boolean;
}

export interface BriefingDialogueTurn {
    speaker: 'Nova' | 'Odogwu';
    line: string;
}

export interface BriefingSection {
  title: string;
  icon: string;
  dialogue: BriefingDialogueTurn[];
  details: string[];
}

export interface DailyPhrase {
    id: string;
    novaPhrase: string;
    odogwuPhrase: string;
    votedFor: 'Nova' | 'Odogwu' | null;
}

export interface TeamScores {
    nova: number;
    odogwu: number;
}

export interface WisdomState {
    currentWisdom: string;
    count: number;
    lastDate: string; // YYYY-MM-DD
}

export interface ContestState {
    shares: number;
    hasEntered: boolean;
    rank: number;
}

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}
