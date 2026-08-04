
import React from 'react';
import { XIcon, ShieldCheckIcon, BookOpenIcon, LockIcon } from './icons/Icons';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'privacy' | 'terms';
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, onClose, type }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[70] p-4 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-slate-900 border border-slate-700 w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden animate-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 bg-slate-800/50 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            {type === 'privacy' ? (
                <ShieldCheckIcon className="h-6 w-6 text-green-400" />
            ) : (
                <BookOpenIcon className="h-6 w-6 text-blue-400" />
            )}
            <h2 className="text-xl font-black tracking-tight text-white">
              {type === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full transition-colors text-slate-400 hover:text-white">
            <XIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-grow overflow-y-auto p-8 text-slate-300 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
          <p className="text-[10px] uppercase font-black text-slate-500 mb-8 tracking-widest">Effective Date: October 24, 2023</p>
          
          {type === 'privacy' ? (
            <div className="space-y-8">
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-blue-500 rounded-full mr-3"></span>
                    1. Data Sovereignty & Encryption
                </h3>
                <p className="leading-relaxed">Nova is built with "Privacy by Design." All sensitive data, including financial transactions, health records from Apple Health/Google Fit, and calendar events, are encrypted using industry-standard AES-256 encryption. In "Local Processing Mode," your data is analyzed exclusively on-device.</p>
              </section>
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-blue-500 rounded-full mr-3"></span>
                    2. Third-Party Integrations
                </h3>
                <p className="leading-relaxed">When you connect external services (Google, Flutterwave, QuickBooks, HealthKit), Nova requests the minimum scope of permissions required to automate your life. We do not store your original credentials; all connections use secure OAuth tokens or native system bridges.</p>
              </section>
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-blue-500 rounded-full mr-3"></span>
                    3. AI Data Handling
                </h3>
                <p className="leading-relaxed">Nova utilizes Google Gemini for cognitive processing. We scrub personally identifiable information (PII) before transmission to AI models where technically feasible. Your data is never used to train global AI models without explicit, opt-in consent.</p>
              </section>
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-blue-500 rounded-full mr-3"></span>
                    4. Zero-Monetization of Data
                </h3>
                <p className="leading-relaxed">We believe you are the customer, not the product. Nova does not sell your data to advertisers or data brokers. Our revenue is derived solely from "Nova Pro" premium subscriptions.</p>
              </section>
            </div>
          ) : (
            <div className="space-y-8">
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-purple-500 rounded-full mr-3"></span>
                    1. Agreement to Terms
                </h3>
                <p className="leading-relaxed">By accessing Nova, you agree to these Terms. Nova is an AI-powered life orchestration utility. While we strive for 100% accuracy, AI-generated insights and automations should be verified by the user.</p>
              </section>
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-purple-500 rounded-full mr-3"></span>
                    2. Disclaimers: Health & Finance
                </h3>
                <div className="bg-slate-800/50 border border-red-500/20 p-4 rounded-xl">
                    <p className="text-sm font-semibold text-red-300 mb-2 uppercase tracking-wide">Important Disclaimer</p>
                    <p className="text-sm leading-relaxed">Nova provides summaries of financial and health data. These are NOT professional medical or financial advice. Decisions based on Nova's orchestration should be made in consultation with qualified professionals.</p>
                </div>
              </section>
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-purple-500 rounded-full mr-3"></span>
                    3. Subscription & Payments
                </h3>
                <p className="leading-relaxed">Payments for Nova Pro are processed via Flutterwave. Subscriptions are billed weekly and renew automatically unless cancelled via the User Settings at least 24 hours before the current period ends.</p>
              </section>
              <section>
                <h3 className="text-white font-bold text-lg mb-3 flex items-center">
                    <span className="w-1.5 h-6 bg-purple-500 rounded-full mr-3"></span>
                    4. Prohibited Usage
                </h3>
                <p className="leading-relaxed">Users agree not to use Nova's voice or chat systems to generate harmful, illegal, or harassing content. Attempting to reverse-engineer or breach the security of Nova's "Vault" or API infrastructure is strictly prohibited.</p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-800/30 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center text-[10px] text-slate-500 font-bold uppercase tracking-widest">
            <LockIcon className="h-3 w-3 mr-2" />
            SOC2 Type II Compliant Architecture
          </div>
          <button 
            onClick={onClose}
            className="w-full sm:w-auto px-10 py-3 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl transition-all active:scale-95 shadow-lg shadow-blue-600/20"
          >
            Agree & Continue
          </button>
        </div>
      </div>
    </div>
  );
};
