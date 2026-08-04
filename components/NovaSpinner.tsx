import React from 'react';
import { motion } from 'framer-motion';

export const NovaSpinner = () => (
  <div className="relative w-40 h-40 flex items-center justify-center scale-75 sm:scale-100">
    {/* Background Glow */}
    <div className="absolute inset-0 bg-blue-600/10 blur-[60px] rounded-full" />
    
    {/* Outer Orbital Ring */}
    <motion.div 
      animate={{ rotate: 360 }}
      transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
      className="absolute inset-0 border border-white/5 rounded-full"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-blue-400 rounded-full shadow-[0_0_10px_#60a5fa]" />
    </motion.div>
    
    {/* Middle Orbital Ring */}
    <motion.div 
      animate={{ rotate: -360 }}
      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
      className="absolute inset-6 border border-white/10 rounded-full"
    >
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-indigo-400 rounded-full shadow-[0_0_12px_#818cf8]" />
    </motion.div>
    
    {/* Inner Pulsing Ring */}
    <motion.div 
      animate={{ 
        rotate: 360,
        scale: [1, 1.1, 1],
        opacity: [0.3, 0.6, 0.3]
      }}
      transition={{ 
        rotate: { duration: 4, repeat: Infinity, ease: "linear" },
        scale: { duration: 2, repeat: Infinity, ease: "easeInOut" },
        opacity: { duration: 2, repeat: Infinity, ease: "easeInOut" }
      }}
      className="absolute inset-10 border-2 border-transparent border-t-blue-400 border-b-indigo-400 rounded-full shadow-[0_0_30px_rgba(59,130,246,0.5)]"
    />
    
    {/* Core Identity Sphere */}
    <motion.div 
      animate={{ 
        boxShadow: [
          "0 0 20px rgba(59,130,246,0.2)",
          "0 0 40px rgba(59,130,246,0.4)",
          "0 0 20px rgba(59,130,246,0.2)"
        ]
      }}
      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
      className="relative z-10 w-20 h-20 rounded-full bg-slate-900 border border-white/20 flex items-center justify-center overflow-hidden shadow-2xl"
    >
      {/* Inner Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(59,130,246,0.5)_0%,_transparent_70%)]" />
      
      {/* Nova Logo with Rotation and Shimmer */}
      <motion.div
        animate={{ 
          rotate: 360,
          filter: ["brightness(1) contrast(1)", "brightness(1.5) contrast(1.2)", "brightness(1) contrast(1)"]
        }}
        transition={{ 
          rotate: { duration: 8, repeat: Infinity, ease: "linear" },
          filter: { duration: 3, repeat: Infinity, ease: "easeInOut" }
        }}
        className="relative z-20"
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="nova-gradient-spinner" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#3b82f6" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          <path d="M12 2L2 7l10 5 10-5-10-5z" fill="url(#nova-gradient-spinner)" filter="url(#glow)" />
          <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
        </svg>
      </motion.div>
      
      {/* Scanning Line */}
      <motion.div 
        animate={{ y: [-50, 50] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
        className="absolute inset-x-0 h-0.5 bg-blue-400/60 shadow-[0_0_12px_#60a5fa] z-30"
      />
      
      {/* Data Pulse Particles */}
      {[...Array(4)].map((_, i) => (
        <motion.div
          key={i}
          animate={{ 
            scale: [0, 1.5],
            opacity: [0.8, 0],
            x: [0, (i % 2 === 0 ? 1 : -1) * 30],
            y: [0, (i < 2 ? 1 : -1) * 30]
          }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.25 }}
          className="absolute w-1 h-1 bg-blue-400 rounded-full"
        />
      ))}
    </motion.div>
  </div>
);
