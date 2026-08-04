import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import { StarIcon, ArrowLeftIcon, XIcon } from './icons/Icons';
import { useToast } from './Toast';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPaymentSuccess: () => void;
  userEmail?: string;
  userName?: string;
  userId?: string;
}

const BASE_PRICE_USD = 5.99;

export const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, onClose, onPaymentSuccess, userEmail, userName, userId }) => {
  const { showToast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);
  const [isLoadingRate, setIsLoadingRate] = useState(false);
  const [userCurrency, setUserCurrency] = useState('USD');
  const [userCountry, setUserCountry] = useState('United States');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      const detectLocationAndRate = async () => {
        setIsLoadingRate(true);
        const timeoutId = setTimeout(() => {
            if (isLoadingRate) {
                console.warn("Nova: Location detection timed out. Using defaults.");
                setIsLoadingRate(false);
                setExchangeRate(1);
                setUserCurrency('USD');
            }
        }, 6000);

        try {
          let locData;
          try {
            const locResponse = await axios.get('https://ipapi.co/json/', { timeout: 3500 });
            locData = locResponse.data;
          } catch (e) {
            console.warn("Nova: ipapi.co failed, trying ip-api.com...");
            const locResponse = await axios.get('http://ip-api.com/json/', { timeout: 3500 });
            locData = {
                currency: locResponse.data.currency,
                country_name: locResponse.data.country
            };
          }

          const detectedCurrency = locData.currency || 'USD';
          const detectedCountry = locData.country_name || 'United States';
          
          setUserCurrency(detectedCurrency);
          setUserCountry(detectedCountry);

          const rateResponse = await axios.get(`https://open.er-api.com/v6/latest/USD`, { timeout: 3500 });
          const rate = rateResponse.data.rates[detectedCurrency];
          
          if (rate) {
            setExchangeRate(rate);
          } else {
            setUserCurrency('USD');
            setExchangeRate(1);
          }
        } catch (error) {
          console.error("Error detecting location or rate:", error);
          setUserCurrency('USD');
          setExchangeRate(1);
        } finally {
          clearTimeout(timeoutId);
          setIsLoadingRate(false);
        }
      };
      detectLocationAndRate();
    }
  }, [isOpen]);

  const calculatedAmount = exchangeRate ? (userCurrency === 'USD' ? BASE_PRICE_USD : Math.ceil(BASE_PRICE_USD * exchangeRate)) : BASE_PRICE_USD;

    // Using the environment variable for the public key, falling back to the one provided by the user
    const envKey = import.meta.env.VITE_FLUTTERWAVE_PUBLIC_KEY;
    // Treat placeholder values (like '******') as if the key is not set
    const isPlaceholder = !!(envKey && (envKey.startsWith('***') || envKey.includes('YOUR_KEY')));
    const isUsingEnvKey = !!(envKey && envKey.trim() !== '' && !isPlaceholder);
    const publicKey = (isUsingEnvKey ? envKey : 'FLWPUBK-261da101314cb31a7546a054f3d83654-X').trim();

    // Function to manually load the Flutterwave script if it's missing
    const loadFlutterwaveScript = () => {
        return new Promise<boolean>((resolve) => {
            if ((window as any).FlutterwaveCheckout) {
                resolve(true);
                return;
            }

            const timeout = setTimeout(() => {
                console.warn("Nova: Flutterwave script load timed out.");
                resolve(false);
            }, 10000);

            const script = document.createElement('script');
            script.src = 'https://checkout.flutterwave.com/v3.js';
            script.async = true;
            script.onload = () => {
                clearTimeout(timeout);
                console.log("Nova: Flutterwave script loaded successfully via manual injection.");
                resolve(true);
            };
            script.onerror = () => {
                clearTimeout(timeout);
                console.error("Nova: Failed to load Flutterwave script.");
                resolve(false);
            };
            document.body.appendChild(script);
        });
    };

    useEffect(() => {
        if (isOpen) {
            console.log("Nova: Payment Modal Opened. Checking Flutterwave status...");
            console.log("Nova: Public Key Source:", isUsingEnvKey ? "Environment Variable (VITE_FLUTTERWAVE_PUBLIC_KEY)" : "Hardcoded Fallback");
            console.log("Nova: Public Key being used:", publicKey.substring(0, 15) + "...");
            
            loadFlutterwaveScript().then(loaded => {
                console.log("Nova: Flutterwave script readiness:", loaded);
            });
        }
    }, [isOpen, publicKey]);

    const startPayment = async () => {
        console.log("Nova: Payment button clicked. Current state:", { isProcessing, isLoadingRate });
        
        if (isProcessing) {
            console.warn("Nova: Payment already in progress.");
            return;
        }

        setError(null);
        setIsProcessing(true);

        // Robust key validation
        const cleanKey = publicKey.trim();
        const isSecretKey = cleanKey.startsWith('FLWSECK-') || cleanKey.includes('SECK');
        const isValidPublicKey = cleanKey.startsWith('FLWPUBK-') && cleanKey.length > 20;

        if (isSecretKey) {
            console.error("Nova: Flutterwave Secret Key detected in Public Key field!");
            setError("CRITICAL ERROR: You have entered a Flutterwave SECRET KEY (starting with FLWSECK-) in the Public Key field. For security reasons, NEVER put your Secret Key in the frontend code. Please go to Settings > Secrets and replace VITE_FLUTTERWAVE_PUBLIC_KEY with your PUBLIC KEY (starting with FLWPUBK-).");
            setIsProcessing(false);
            return;
        }

        if (!isValidPublicKey) {
            console.error("Nova: Invalid Flutterwave Public Key detected:", cleanKey);
            
            let detailedError = `Invalid Flutterwave Public Key. It must start with 'FLWPUBK-'. Current value starts with: ${cleanKey.substring(0, 10)}...`;
            
            if (cleanKey.startsWith('***') || cleanKey.includes('YOUR_KEY')) {
                detailedError = "PLACEHOLDER DETECTED: It looks like you have a placeholder value (like '******') in your Settings > Secrets. You must replace 'VITE_FLUTTERWAVE_PUBLIC_KEY' with your actual PUBLIC KEY from your Flutterwave dashboard (Settings > API Keys).";
            } else if (cleanKey.length === 0) {
                detailedError = "MISSING KEY: The Flutterwave Public Key is missing. Please go to Settings > Secrets and add 'VITE_FLUTTERWAVE_PUBLIC_KEY' with your actual PUBLIC KEY (starts with FLWPUBK-).";
            }
            
            setError(detailedError);
            setIsProcessing(false);
            return;
        }

        // Validate amount
        const finalAmount = Number(calculatedAmount.toFixed(2));
        if (isNaN(finalAmount) || finalAmount <= 0) {
            console.error("Nova: Invalid amount:", calculatedAmount);
            setError("Invalid payment amount. Please refresh and try again.");
            setIsProcessing(false);
            return;
        }

        // Ensure script is loaded
        const scriptReady = await loadFlutterwaveScript();
        if (!scriptReady) {
            setIsProcessing(false);
            setError("Could not load the payment system. Please check your internet connection or disable any ad-blockers.");
            return;
        }

        const freshTxRef = `NV_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        console.log("Nova: Initializing Flutterwave with Key:", cleanKey.substring(0, 15) + "...");
        console.log("Nova: Final Config:", { amount: finalAmount, currency: userCurrency, tx_ref: freshTxRef });
        
        // Safety timeout
        const safetyTimeout = setTimeout(() => {
            setIsProcessing(prev => {
                if (prev) {
                    console.warn("Nova: Payment initialization timed out. Force resetting button.");
                    return false;
                }
                return prev;
            });
        }, 12000);

        try {
            if (!(window as any).FlutterwaveCheckout) {
                throw new Error("FlutterwaveCheckout is not defined on window.");
            }

            const paymentParams = {
                public_key: cleanKey,
                tx_ref: freshTxRef,
                amount: finalAmount,
                currency: userCurrency,
                customer: {
                    email: userEmail || 'user@example.com',
                    name: userName || 'Nova User',
                    phone_number: '0000000000',
                },
                customizations: {
                    title: 'Nova Pro Subscription',
                    description: 'Upgrade to Nova Pro Orchestrator',
                    logo: 'https://picsum.photos/seed/nova/200/200',
                },
                meta: {
                    source: "nova-app-v3",
                    userId: userId || 'guest'
                },
                callback: (response: any) => {
                    clearTimeout(safetyTimeout);
                    console.log("Nova: Flutterwave Callback Response:", response);
                    
                    const isSuccessful = response.status === "successful" || 
                                       response.status === "completed" || 
                                       (response.tx_ref && response.status === "success");

                    if (isSuccessful) {
                        onPaymentSuccess();
                        onClose();
                    } else {
                        console.warn("Nova: Payment was not successful:", response.status);
                        showToast(`Payment status: ${response.status || 'Unknown'}. Please try again if the payment failed.`, "error");
                    }
                    setIsProcessing(false);
                    if (typeof (window as any).closePaymentModal === 'function') {
                        (window as any).closePaymentModal();
                    }
                },
                onclose: () => {
                    clearTimeout(safetyTimeout);
                    console.log("Nova: Flutterwave Modal Closed by user");
                    setIsProcessing(false);
                },
            };

            console.log("Nova: Calling FlutterwaveCheckout directly...");
            (window as any).FlutterwaveCheckout(paymentParams);
            
        } catch (error: any) {
            clearTimeout(safetyTimeout);
            console.error("Nova: Flutterwave initialization error:", error);
            setIsProcessing(false);
            setError(`Could not initialize payment: ${error.message || 'Unknown error'}. Please check your internet connection or try a different browser.`);
        }
    };

  if (!isOpen) return null;

  return (
    <div 
        className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-[120] p-4 animate-fade-in" 
        onClick={onClose}
    >
        <div 
            className="bg-[#0A0C10] border border-white/10 p-1 rounded-[2.5rem] max-w-md w-full shadow-[0_0_100px_-20px_rgba(59,130,246,0.3)] relative animate-modal-content overflow-hidden"
            onClick={(e) => e.stopPropagation()}
        >
            {/* Glossy Overlay */}
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-500/5 via-transparent to-indigo-500/5 pointer-events-none" />
            
            <div className="relative bg-slate-900/40 backdrop-blur-3xl rounded-[2.3rem] p-8 border border-white/5">
                {/* Navigation */}
                <div className="absolute top-6 left-8 right-8 flex justify-between items-center z-10">
                    <button 
                        onClick={onClose}
                        className="text-slate-500 hover:text-white transition-colors flex items-center space-x-2 group"
                    >
                        <ArrowLeftIcon className="h-3 w-3 group-hover:-translate-x-1 transition-transform" />
                        <span className="text-[9px] font-black uppercase tracking-[0.2em]">Back to Home</span>
                    </button>
                    
                    <button 
                        onClick={onClose}
                        className="text-slate-500 hover:text-white transition-colors"
                    >
                        <XIcon className="h-4 w-4" />
                    </button>
                </div>

                <div className="text-center mb-8 mt-4">
                    <motion.div 
                        animate={{ y: [0, -10, 0] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="inline-flex p-4 bg-gradient-to-b from-blue-500 to-indigo-600 rounded-3xl mb-6 shadow-[0_10px_30px_-5px_rgba(59,130,246,0.5)] ring-1 ring-white/20"
                    >
                        <StarIcon className="h-10 w-10 text-white drop-shadow-lg"/>
                    </motion.div>
                    
                    <h2 className="text-4xl font-black text-white mb-1 tracking-tighter">Nova Pro</h2>
                    <div className="flex items-center justify-center space-x-2 mb-4">
                        <div className="h-[1px] w-6 bg-gradient-to-r from-transparent to-blue-500/50" />
                        <p className="text-blue-400 text-[9px] font-black uppercase tracking-[0.4em]">Elite Tier</p>
                        <div className="h-[1px] w-6 bg-gradient-to-l from-transparent to-blue-500/50" />
                    </div>
                    
                    <p className="text-slate-400 text-xs font-medium">Securely processed by Flutterwave</p>
                    <p className="text-[8px] text-slate-600 mt-1 uppercase tracking-widest font-bold">Use Public Key (FLWPUBK-), not Secret Key</p>
                </div>

                <div className="bg-slate-900/50 border border-slate-700/50 rounded-2xl p-6 mb-8">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Subscription</span>
                        <span className="text-white font-bold text-sm">Elite Access (Weekly)</span>
                    </div>
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Base Price (Weekly)</span>
                        <span className="text-white font-bold text-sm">${BASE_PRICE_USD} / week</span>
                    </div>
                    <div className="flex justify-between items-center pt-4 border-t border-slate-700/50">
                        <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">Total Due</span>
                        <div className="text-right">
                            <span className="text-blue-400 font-black text-2xl">
                                {isLoadingRate ? (
                                    <span className="animate-pulse">...</span>
                                ) : (
                                    `${userCurrency === 'USD' ? '$' : userCurrency === 'NGN' ? '₦' : ''}${calculatedAmount.toLocaleString()}`
                                )}
                            </span>
                            <p className="text-[9px] text-slate-500 mt-1 font-bold uppercase tracking-tighter">
                                {userCurrency}
                                {userCurrency !== 'USD' && !isLoadingRate && (
                                    <button 
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setUserCurrency('USD');
                                            setExchangeRate(1);
                                        }}
                                        className="ml-2 text-blue-500 hover:underline lowercase"
                                    >
                                        (switch to USD)
                                    </button>
                                )}
                            </p>
                        </div>
                    </div>
                </div>
                
                <div className="space-y-4">
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-4 animate-shake relative">
                            <button 
                                onClick={() => setError(null)}
                                className="absolute top-2 right-2 text-red-400/50 hover:text-red-400 text-[8px] font-bold uppercase"
                            >
                                Clear
                            </button>
                            <p className="text-[10px] text-red-400 font-medium leading-relaxed pr-8">
                                {error}
                            </p>
                        </div>
                    )}

                    {isLoadingRate && (
                        <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-4 flex flex-col items-center space-y-2 mb-4 animate-pulse">
                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span className="text-[9px] text-blue-400 font-bold uppercase tracking-widest">Detecting Region...</span>
                            <button 
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsLoadingRate(false);
                                    setExchangeRate(1);
                                    setUserCurrency('USD');
                                }}
                                className="text-[10px] text-white/70 underline hover:text-white transition-colors uppercase tracking-tighter"
                            >
                                Skip & Use USD
                            </button>
                        </div>
                    )}
                    
                    <button 
                        onClick={startPayment}
                        disabled={isProcessing || isLoadingRate}
                        className="group relative w-full px-8 py-4 rounded-2xl transition-all duration-500 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                    >
                        <div className="absolute inset-0 bg-gradient-to-b from-blue-500 to-blue-700 shadow-[0_8px_20px_-4px_rgba(37,99,235,0.5),inset_0_1px_1px_rgba(255,255,255,0.4)]" />
                        <div className="relative flex items-center justify-center space-x-3">
                            {isProcessing ? (
                                <div className="flex flex-col items-center space-y-2">
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    <span className="text-[8px] text-white/50 animate-pulse">Initializing...</span>
                                </div>
                            ) : (
                                <span className="text-white font-black text-xs uppercase tracking-[0.2em]">
                                    {isLoadingRate ? "Waiting for Region..." : "Complete Payment"}
                                </span>
                            )}
                        </div>
                    </button>
                    
                    {isProcessing && (
                        <div className="flex flex-col items-center space-y-2 animate-fade-in">
                            <p className="text-center text-[9px] text-slate-500 font-bold uppercase tracking-widest leading-relaxed px-4">
                                Initializing secure window...<br/>
                                <span className="text-[8px] opacity-70">Check for popup blockers if it doesn't open.</span>
                            </p>
                            <button 
                                onClick={() => {
                                    console.log("Nova: User clicked manual reset.");
                                    setIsProcessing(false);
                                }} 
                                className="text-[10px] text-blue-400 font-black uppercase tracking-[0.2em] hover:text-blue-300 transition-colors bg-blue-500/5 px-4 py-2 rounded-lg border border-blue-500/10"
                            >
                                Stuck? Click to Reset Button
                            </button>
                            <div className="text-[7px] text-slate-700 font-mono mt-2 flex flex-col items-center">
                                <span>Key: {publicKey.substring(0, 10)}...{publicKey.substring(publicKey.length - 4)}</span>
                                <span>Script: {(window as any).FlutterwaveCheckout ? 'Loaded' : 'Missing'}</span>
                            </div>
                        </div>
                    )}
                    
                    <button 
                        type="button" 
                        onClick={() => {
                            if (isProcessing) {
                                console.log("Nova: Force resetting payment state via button.");
                                setIsProcessing(false);
                            } else {
                                onClose();
                            }
                        }} 
                        className="w-full text-center text-slate-500 text-[10px] font-black uppercase tracking-[0.3em] hover:text-slate-300 transition-colors py-2"
                    >
                        {isProcessing ? "Cancel & Reset Button" : "Back to Homepage"}
                    </button>
                </div>

                <div className="mt-8 flex items-center justify-center space-x-6 opacity-20 grayscale">
                    <img src="https://upload.wikimedia.org/wikipedia/commons/5/5e/Visa_Inc._logo.svg" alt="Visa" className="h-3" />
                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-5" />
                    <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/PayPal.svg" alt="PayPal" className="h-3" />
                </div>
            </div>
        </div>
    </div>
  );
};
