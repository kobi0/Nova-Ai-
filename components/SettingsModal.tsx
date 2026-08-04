
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserProfile, SocialConnections, SyncedContact } from '../types';
import { useToast } from './Toast';
import { XIcon, LockIcon, UserIcon, GlobeIcon, LinkIcon, GoogleIcon, FacebookOfficialIcon, LinkedInIcon, UserPlusIcon, CheckmarkIcon, ShieldCheckIcon, BookOpenIcon, BellIcon, TrashIcon, StarIcon, SmartphoneIcon, SparklesIcon, FingerprintIcon } from './icons/Icons';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  updateUserProfile: (data: Partial<UserProfile>) => void;
  userPin: string | null;
  onSetPin: (pin: string | null) => void;
  syncedContacts: SyncedContact[];
  onSyncContacts: () => void;
  isDeviceSynced: boolean;
  onToggleDeviceSync: () => void;
  onToggleSocialConnection: (service: keyof SocialConnections) => void;
  onOpenLegal: (type: 'privacy' | 'terms') => void;
  onTriggerTour: () => void;
  onSignOut: () => void;
  photoURL: string | null;
  isGuest: boolean;
  isPremium: boolean;
  premiumExpiry: string | null;
  role: 'super_admin' | 'admin' | 'user';
}

const ProfileTab: React.FC<{
    profile: UserProfile;
    updateProfile: (data: Partial<UserProfile>) => void;
    photoURL: string | null;
    isGuest: boolean;
    isPremium: boolean;
    premiumExpiry: string | null;
    onSignOut: () => void;
}> = ({ profile, updateProfile, photoURL, isGuest, isPremium, premiumExpiry, onSignOut }) => {
    const [name, setName] = useState(profile.name);
    const [contact, setContact] = useState(profile.contact);
    const [goals, setGoals] = useState(profile.goals);
    const [preferredTitle, setPreferredTitle] = useState(profile.preferredTitle || '');

    const handleSave = () => {
        updateProfile({ name, contact, goals, preferredTitle: preferredTitle || undefined });
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center space-x-4">
                <img src={photoURL || 'https://picsum.photos/80'} alt="User Avatar" className="w-20 h-20 rounded-full border-2 border-slate-600"/>
                <div className="flex-grow">
                    <label htmlFor="name" className="text-sm font-semibold text-slate-400">Display Name</label>
                    <input id="name" type="text" value={name} onChange={e => setName(e.target.value)} onBlur={handleSave} className="w-full bg-slate-900/70 border border-slate-700 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg font-bold" />
                </div>
            </div>
             <div>
                <label htmlFor="title" className="text-sm font-semibold text-slate-400">Preferred Title (e.g. Sir, Madam)</label>
                <input id="title" type="text" value={preferredTitle} onChange={e => setPreferredTitle(e.target.value)} onBlur={handleSave} placeholder="How should AI address you?" className="w-full bg-slate-900/70 border border-slate-700 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
             <div>
                <label htmlFor="contact" className="text-sm font-semibold text-slate-400">Contact Info (Optional)</label>
                <input id="contact" type="text" value={contact} onChange={e => setContact(e.target.value)} onBlur={handleSave} placeholder="email@example.com" className="w-full bg-slate-900/70 border border-slate-700 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
                <label htmlFor="goals" className="text-sm font-semibold text-slate-400">Goals & Preferences</label>
                <textarea id="goals" value={goals} onChange={e => setGoals(e.target.value)} onBlur={handleSave} rows={4} className="w-full bg-slate-900/70 border border-slate-700 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            {/* Subscription Info */}
            <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-700 mt-6">
                <h4 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-widest flex items-center">
                    <StarIcon className="h-4 w-4 mr-2 text-yellow-400" /> Subscription
                </h4>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-white">{isPremium ? 'Nova Pro' : 'Nova Free'}</p>
                        {isPremium && premiumExpiry && (
                            <p className="text-[10px] text-slate-500">
                                Expires: {new Date(premiumExpiry).toLocaleDateString()}
                            </p>
                        )}
                    </div>
                    <span className={`text-[10px] font-black px-2 py-1 rounded ${isPremium ? 'bg-green-500/20 text-green-400' : 'bg-slate-700 text-slate-400'}`}>
                        {isPremium ? 'ACTIVE' : 'BASIC'}
                    </span>
                </div>
            </div>

            {isGuest && (
                 <div className="text-center p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <p className="text-blue-300 text-xs">Sign in to save your profile permanently.</p>
                 </div>
            )}

            <div className="pt-6 border-t border-slate-800">
                <button 
                    onClick={onSignOut}
                    className="w-full flex items-center justify-center space-x-2 py-4 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                >
                    <span>Sign Out of Nova</span>
                </button>
            </div>
        </div>
    );
};

const SecurityTab: React.FC<{
    currentPin: string | null;
    onSetPin: (pin: string | null) => void;
    onTriggerTour: () => void;
    registeredBiometricType: string | null;
    onRegisterBiometric: (type: 'fingerprint' | 'face' | 'iris') => void;
}> = ({ currentPin, onSetPin, onTriggerTour, registeredBiometricType, onRegisterBiometric }) => {
    const { showToast } = useToast();
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [message, setMessage] = useState('');
    const [notifStatus, setNotifStatus] = useState<NotificationPermission>(
        typeof Notification !== 'undefined' ? Notification.permission : 'denied'
    );
    const [isRequesting, setIsRequesting] = useState(false);

    const requestNotifications = async () => {
        if (typeof Notification === 'undefined') {
            showToast("Notifications are not supported in this browser.", "info");
            return;
        }
        
        setIsRequesting(true);
        try {
            const permission = await Notification.requestPermission();
            setNotifStatus(permission);
            if (permission === 'denied') {
                showToast("Notification permission was denied. Please enable it in your browser settings to receive alerts.", "error");
            }
        } catch (error) {
            console.error("Notification request failed:", error);
        } finally {
            setIsRequesting(false);
        }
    };

    const handleSetPin = () => {
        if (pin.length !== 4) { setMessage('PIN must be 4 digits.'); return; }
        if (pin !== confirmPin) { setMessage('PINs do not match.'); return; }
        onSetPin(pin);
        setMessage('PIN saved successfully!');
        setTimeout(() => { setMessage(''); setPin(''); setConfirmPin(''); }, 2000);
    };

    const clearAppCache = async () => {
        if (window.confirm("This will clear cached assets and reload the app. Continue?")) {
            const keys = await caches.keys();
            await Promise.all(keys.map(key => caches.delete(key)));
            window.location.reload();
        }
    };

    return (
         <div className="space-y-6">
            <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-700">
                <h4 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-widest flex items-center">
                    <ShieldCheckIcon className="h-4 w-4 mr-2 text-emerald-400" /> Biometric Identity
                </h4>
                <div className="space-y-3">
                    <p className="text-[10px] text-slate-500 italic mb-2">Secure your session with hardware-level biometric authentication.</p>
                    <button 
                        onClick={() => onRegisterBiometric('fingerprint')}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all ${
                            registeredBiometricType 
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                                : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
                        }`}
                    >
                        <div className="flex items-center space-x-3">
                            <FingerprintIcon className={`h-5 w-5 ${registeredBiometricType ? 'animate-pulse' : ''}`} />
                            <span className="font-bold text-xs">{registeredBiometricType ? 'Biometric Active' : 'Setup Biometrics'}</span>
                        </div>
                        {registeredBiometricType && <CheckmarkIcon className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-700">
                <h4 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-widest flex items-center">
                    <BellIcon className="h-4 w-4 mr-2 text-blue-400" /> Notifications
                </h4>
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-white">Push Alerts</p>
                        <p className="text-[10px] text-slate-500">Status: {notifStatus.toUpperCase()}</p>
                    </div>
                    {notifStatus === 'granted' ? (
                        <span className="text-green-400 text-xs font-black flex items-center bg-green-500/10 px-3 py-1.5 rounded-lg border border-green-500/20">
                            <CheckmarkIcon className="h-3.5 w-3.5 mr-1.5" /> ACTIVE
                        </span>
                    ) : notifStatus === 'denied' ? (
                        <button onClick={requestNotifications} className="bg-red-500/20 text-red-400 text-[10px] font-black px-3 py-1.5 rounded-lg border border-red-500/30 hover:bg-red-500/30 transition-colors">BLOCKED</button>
                    ) : (
                        <motion.button 
                            disabled={isRequesting}
                            onClick={requestNotifications} 
                            whileHover={{ scale: 1.05, boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)' }}
                            whileTap={{ scale: 0.95 }}
                            className={`relative group overflow-hidden ${isRequesting ? 'bg-blue-600/50' : 'bg-blue-600'} text-[10px] font-black px-5 py-2.5 rounded-xl transition-all shadow-lg`}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '1.5s' }} />
                            <span className="relative z-10 tracking-[0.1em]">{isRequesting ? 'WAITING...' : 'ENABLE'}</span>
                        </motion.button>
                    )}
                </div>
            </div>

            <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-700">
                <h4 className="text-sm font-bold text-slate-300 mb-4 uppercase tracking-widest flex items-center">
                    <LockIcon className="h-4 w-4 mr-2 text-yellow-400" /> Vault PIN
                </h4>
                <div className="space-y-3">
                    <input 
                        type="password" 
                        maxLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="New PIN" 
                        className="w-full text-center bg-slate-900 border border-slate-700 rounded-lg p-2"
                    />
                    <input 
                        type="password" 
                        maxLength={4}
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                        placeholder="Confirm PIN" 
                        className="w-full text-center bg-slate-900 border border-slate-700 rounded-lg p-2"
                    />
                    {message && <p className="text-center text-green-400 text-xs">{message}</p>}
                    <button onClick={handleSetPin} className="w-full bg-blue-600 font-bold py-2 rounded-lg text-sm">Update Vault</button>
                </div>
            </div>

            <button 
                onClick={clearAppCache}
                className="w-full flex items-center justify-center space-x-2 py-3 text-slate-500 hover:text-red-400 text-[10px] font-black uppercase tracking-widest transition-colors"
            >
                <TrashIcon className="h-4 w-4" />
                <span>Clear Local Cache</span>
            </button>

            <button 
                onClick={onTriggerTour}
                className="w-full flex items-center justify-center space-x-2 py-3 text-slate-500 hover:text-blue-400 text-[10px] font-black uppercase tracking-widest transition-colors"
            >
                <SparklesIcon className="h-4 w-4" />
                <span>Re-trigger Guided Tour</span>
            </button>
        </div>
    );
};

const ConnectionsTab: React.FC<{
    socials: SocialConnections;
    onToggleSocial: (service: keyof SocialConnections) => void;
    contacts: SyncedContact[];
    onSyncContacts: () => void;
    isDeviceSynced: boolean;
    onToggleDeviceSync: () => void;
}> = ({ socials, onToggleSocial, contacts, onSyncContacts, isDeviceSynced, onToggleDeviceSync }) => {
    const [syncing, setSyncing] = useState<string | null>(null);

    const handleSocialToggle = (service: keyof SocialConnections) => {
        if (socials[service]) {
            onToggleSocial(service);
            return;
        }

        setSyncing(service);
        // Simulate a real integration handshake
        setTimeout(() => {
            onToggleSocial(service);
            setSyncing(null);
        }, 1500);
    };

    return (
        <div className="space-y-6">
            <div>
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-1">Device Integration</h4>
                <p className="text-[9px] text-slate-600 mb-4 font-medium italic">Syncing your mobile device allows Nova to read local calendar, contacts, and system data.</p>
                <button 
                    onClick={onToggleDeviceSync} 
                    className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${
                        isDeviceSynced 
                            ? 'bg-blue-500/10 border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.1)]' 
                            : 'bg-slate-800/40 border-slate-700 hover:border-slate-500'
                    }`}
                >
                    <div className="flex items-center space-x-3">
                        <SmartphoneIcon className="h-5 w-5 text-blue-400" />
                        <span className="font-bold text-sm">Mobile Device</span>
                    </div>
                    <div className="flex items-center">
                        {isDeviceSynced ? (
                            <div className="flex items-center space-x-2">
                                <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Synced</span>
                                <CheckmarkIcon className="h-4 w-4 text-blue-400" />
                            </div>
                        ) : (
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Enable Sync</span>
                        )}
                    </div>
                </button>
            </div>
            <div>
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-1">Social Intelligence Sync</h4>
                <p className="text-[9px] text-slate-600 mb-4 font-medium italic">Nova analyzes your social graph to predict networking opportunities and meeting contexts.</p>
                <div className="space-y-3">
                    {(['google', 'facebook', 'linkedin'] as const).map((service) => (
                        <button 
                            key={service}
                            disabled={syncing === service}
                            onClick={() => handleSocialToggle(service)} 
                            className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all duration-300 ${
                                socials[service] 
                                    ? 'bg-green-500/10 border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.1)]' 
                                    : 'bg-slate-800/40 border-slate-700 hover:border-slate-500'
                            }`}
                        >
                            <div className="flex items-center space-x-3">
                                {service === 'google' && <GoogleIcon className="h-5 w-5" />}
                                {service === 'facebook' && <FacebookOfficialIcon className="h-5 w-5" />}
                                {service === 'linkedin' && <LinkedInIcon className="h-5 w-5" />}
                                <span className="font-bold text-sm capitalize">{service}</span>
                            </div>
                            <div className="flex items-center">
                                {syncing === service ? (
                                    <div className="flex items-center space-x-2">
                                        <span className="text-[9px] font-black text-blue-400 animate-pulse">INTEGRATING...</span>
                                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                                    </div>
                                ) : socials[service] ? (
                                    <div className="flex items-center space-x-2">
                                        <span className="text-[9px] font-black text-green-400 uppercase tracking-widest">Linked</span>
                                        <CheckmarkIcon className="h-4 w-4 text-green-400" />
                                    </div>
                                ) : (
                                    <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Connect</span>
                                )}
                            </div>
                        </button>
                    ))}
                </div>
            </div>
            <div>
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-1">Contact Matrix</h4>
                <p className="text-[9px] text-slate-600 mb-4 font-medium italic">Syncing contacts allows Nova to automate birthday reminders and call scheduling.</p>
                <motion.button 
                    onClick={onSyncContacts} 
                    whileHover={{ scale: 1.02, backgroundColor: 'rgba(37, 99, 235, 0.8)' }}
                    whileTap={{ scale: 0.98 }}
                    className="relative group w-full p-4 rounded-2xl bg-blue-600/40 border border-blue-500/30 text-white font-black text-[10px] uppercase tracking-[0.2em] transition-all overflow-hidden"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-[100%] group-hover:animate-periodic-shine" style={{ animationDuration: '2s' }} />
                    <span className="relative z-10">{contacts.length > 0 ? `Resync ${contacts.length} Contacts` : 'Sync Address Book'}</span>
                </motion.button>
            </div>
        </div>
    );
};

const LegalTab: React.FC<{ onOpen: (type: 'privacy' | 'terms') => void }> = ({ onOpen }) => (
    <div className="space-y-6">
        <div className="space-y-3">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Legal Documents</h4>
            <button onClick={() => onOpen('privacy')} className="w-full flex items-center justify-between p-4 bg-slate-700/30 hover:bg-slate-700/50 border border-slate-700 rounded-2xl transition-all">
                <div className="flex items-center space-x-3">
                    <ShieldCheckIcon className="h-5 w-5 text-green-400" />
                    <span className="font-semibold text-sm">Privacy Policy</span>
                </div>
                <div className="flex items-center space-x-2">
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">In-App</span>
                    <GlobeIcon className="h-4 w-4 text-slate-500" />
                </div>
            </button>
            <button onClick={() => onOpen('terms')} className="w-full flex items-center justify-between p-4 bg-slate-700/30 hover:bg-slate-700/50 border border-slate-700 rounded-2xl transition-all">
                <div className="flex items-center space-x-3">
                    <BookOpenIcon className="h-5 w-5 text-blue-400" />
                    <span className="font-semibold text-sm">Terms of Service</span>
                </div>
                <div className="flex items-center space-x-2">
                    <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">In-App</span>
                    <GlobeIcon className="h-4 w-4 text-slate-500" />
                </div>
            </button>
            <div className="flex justify-center space-x-4 pt-2">
                <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="text-[9px] font-black uppercase tracking-widest text-blue-400 hover:text-blue-300 transition-colors">View Privacy Online</a>
                <span className="text-slate-700">|</span>
                <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="text-[9px] font-black uppercase tracking-widest text-blue-400 hover:text-blue-300 transition-colors">View Terms Online</a>
            </div>
        </div>

        <div className="pt-4 border-t border-slate-800">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-4">Support & Feedback</h4>
            <div className="bg-blue-600/10 border border-blue-600/20 p-4 rounded-2xl">
                <p className="text-xs text-blue-200 mb-4 leading-relaxed">Need help with your life orchestration? Our team is available 24/7 to assist with technical issues or feature requests.</p>
                <a 
                    href="mailto:support@nova-orchestrator.ai" 
                    className="w-full flex items-center justify-center space-x-2 py-3 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest rounded-xl transition-all"
                >
                    <GlobeIcon className="h-4 w-4" />
                    <span>Contact Support</span>
                </a>
            </div>
        </div>

        <div className="text-center pt-4 opacity-40">
            <p className="text-[10px] font-black uppercase tracking-widest">Nova Engine v3.1.2</p>
            <p className="text-[8px] mt-1">© 2023 Nova Life Orchestrator</p>
        </div>
    </div>
);

const AdminTab: React.FC = () => {
    const [users, setUsers] = useState([
        { id: '1', email: 'user1@example.com', name: 'John Doe', role: 'user' },
        { id: '2', email: 'user2@example.com', name: 'Jane Smith', role: 'user' },
        { id: '3', email: 'kpatricks007@gmail.com', name: 'Super Admin', role: 'super_admin' },
    ]);

    const toggleRole = (id: string) => {
        setUsers(prev => prev.map(u => {
            if (u.id === id && u.role !== 'super_admin') {
                return { ...u, role: u.role === 'admin' ? 'user' : 'admin' };
            }
            return u;
        }));
    };

    return (
        <div className="space-y-6">
            <div className="bg-blue-500/10 border border-blue-500/20 p-4 rounded-2xl mb-6">
                <h4 className="text-xs font-black text-blue-400 uppercase tracking-widest mb-2">Super Admin Dashboard</h4>
                <p className="text-[10px] text-blue-200/70 leading-relaxed">
                    As Super Admin, you can grant "Full Access" (Admin role) to users. 
                    Admin users enjoy all privileges except administrative controls.
                </p>
            </div>

            <div className="space-y-3">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">User Directory</h4>
                {users.map(u => (
                    <div key={u.id} className="flex items-center justify-between p-4 bg-slate-800/40 border border-slate-700 rounded-2xl">
                        <div className="flex items-center space-x-3">
                            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold">
                                {u.name.charAt(0)}
                            </div>
                            <div>
                                <p className="text-sm font-bold">{u.name}</p>
                                <p className="text-[10px] text-slate-500">{u.email}</p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3">
                            <span className={`text-[8px] font-black px-2 py-1 rounded uppercase tracking-widest ${
                                u.role === 'super_admin' ? 'bg-purple-500/20 text-purple-400' :
                                u.role === 'admin' ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-500'
                            }`}>
                                {u.role.replace('_', ' ')}
                            </span>
                            {u.role !== 'super_admin' && (
                                <button 
                                    onClick={() => toggleRole(u.id)}
                                    className="text-[9px] font-black text-blue-400 hover:text-blue-300 uppercase tracking-widest transition-colors"
                                >
                                    {u.role === 'admin' ? 'Revoke Access' : 'Grant Full Access'}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const SettingsModal: React.FC<SettingsModalProps> = (props) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'connections' | 'security' | 'legal' | 'admin'>('profile');

  if (!props.isOpen) return null;

  const tabButtonClasses = (tabName: typeof activeTab) => 
    `flex-1 py-3 px-1 text-[10px] font-black uppercase tracking-widest focus:outline-none transition-all ${
        activeTab === tabName 
            ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-500' 
            : 'bg-slate-900 text-slate-500 hover:text-slate-300'
    }`;
  
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl flex items-center justify-center z-[100] p-4 animate-fade-in" onClick={props.onClose}>
        <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full shadow-2xl relative flex flex-col animate-modal-content overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex border-b border-slate-800">
                 <button onClick={() => setActiveTab('profile')} className={tabButtonClasses('profile')}>Profile</button>
                 <button onClick={() => setActiveTab('connections')} className={tabButtonClasses('connections')}>Intelligence</button>
                 <button onClick={() => setActiveTab('security')} className={tabButtonClasses('security')}>Alerts</button>
                 <button onClick={() => setActiveTab('legal')} className={tabButtonClasses('legal')}>Legal</button>
                 {props.role === 'super_admin' && (
                    <button onClick={() => setActiveTab('admin')} className={tabButtonClasses('admin')}>Admin</button>
                 )}
            </div>

            <div className="flex-grow p-6 overflow-y-auto max-h-[70vh]">
               {activeTab === 'profile' && <ProfileTab profile={props.userProfile} updateProfile={props.updateUserProfile} photoURL={props.photoURL} isGuest={props.isGuest} isPremium={props.isPremium} premiumExpiry={props.premiumExpiry} onSignOut={props.onSignOut} />}
               {activeTab === 'connections' && <ConnectionsTab socials={props.userProfile.socials} onToggleSocial={props.onToggleSocialConnection} contacts={props.syncedContacts} onSyncContacts={props.onSyncContacts} isDeviceSynced={props.isDeviceSynced} onToggleDeviceSync={props.onToggleDeviceSync} />}
               {activeTab === 'security' && <SecurityTab currentPin={props.userPin} onSetPin={props.onSetPin} onTriggerTour={props.onTriggerTour} registeredBiometricType={props.registeredBiometricType} onRegisterBiometric={props.onRegisterBiometric} />}
               {activeTab === 'legal' && <LegalTab onOpen={props.onOpenLegal} />}
               {activeTab === 'admin' && <AdminTab />}
            </div>
            
            <button onClick={props.onClose} className="p-4 bg-slate-800 border-t border-slate-700 text-center text-xs font-black uppercase tracking-widest text-slate-400 hover:text-white">
                Close Settings
            </button>
        </div>
    </div>
  );
};
