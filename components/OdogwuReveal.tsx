
import React, { useEffect, useState } from 'react';
import { TrophyIcon, StarIcon, LogoIcon } from './icons/Icons';

interface OdogwuRevealProps {
  onComplete: () => void;
  isInline?: boolean;
}

/**
 * OdogwuReveal: The "Blue Forge" Materialization
 * 
 * Animation Sequence:
 * 1. Ignite (0-800ms): A cyan spark explodes into a blue circular portal.
 * 2. Forge (800-2500ms): The Pixar character grows from the center as a vivid blue silhouette.
 * 3. Materialize (2500-5000ms): A scanning light bar sweeps down, "painting" the full color onto the image.
 * 4. Solidify (5000-7500ms): The high-fidelity image is fully clear with orbiting trophy/star icons.
 * 5. Dissolve (7500ms+): The scene fades out into the dashboard.
 */
export const OdogwuReveal: React.FC<OdogwuRevealProps> = ({ onComplete, isInline = false }) => {
  const [stage, setStage] = useState<'ignite' | 'forge' | 'materialize' | 'solidify' | 'dissolve'>('ignite');

  useEffect(() => {
    const timers = [
      setTimeout(() => setStage('forge'), 500),        // Character silhouette appears
      setTimeout(() => setStage('materialize'), 2200), // Scanning color starts
      setTimeout(() => setStage('solidify'), 4800),    // Full clarity reached
      setTimeout(() => setStage('dissolve'), 7500),    // Final fade out
      setTimeout(() => onComplete(), 8800),            // Lifecycle end
    ];
    return () => timers.forEach(clearTimeout);
  }, [onComplete]);

  // Use the provided Pixar character image
  const CHARACTER_URL = "https://pipe.bot/api/v1/assets/81c8f1e6-52c7-4952-ba78-7f9188e6328d";

  const containerClasses = isInline 
    ? "absolute inset-0 z-[50] rounded-2xl overflow-hidden bg-slate-950/90 backdrop-blur-3xl border border-cyan-500/30"
    : "fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-slate-950/95 backdrop-blur-3xl";

  const imageSize = isInline ? "w-64 h-64 md:w-80 md:h-80" : "w-[450px] h-[450px] md:w-[600px] md:h-[600px]";
  const textSize = isInline ? "text-2xl" : "text-5xl md:text-8xl";

  return (
    <div className={`${containerClasses} flex flex-col items-center justify-center transition-all duration-[1200ms] ${stage === 'dissolve' ? 'opacity-0 scale-110 blur-[100px] grayscale' : 'opacity-100'}`}>
      
      {/* 1. Volumetric Environmental Background (Nova Blue/Cyan Only) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Deep blue atmospheric fog */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[160%] h-[160%] bg-blue-600/10 blur-[150px] rounded-full transition-opacity duration-2000 ${stage !== 'dissolve' ? 'opacity-100' : 'opacity-0'}`} />
        
        {/* Dynamic cyan light pulses */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100%] h-[100%] bg-cyan-400/5 blur-[100px] rounded-full animate-pulse" />
        
        {/* Orbital particles */}
        <div className="absolute inset-0 opacity-20">
            {Array.from({ length: 30 }).map((_, i) => (
                <div 
                    key={i}
                    className="absolute w-1 h-1 bg-cyan-300 rounded-full"
                    style={{
                        top: `${Math.random() * 100}%`,
                        left: `${Math.random() * 100}%`,
                        animation: `float ${Math.random() * 5 + 3}s ease-in-out infinite`,
                        animationDelay: `${Math.random() * 5}s`
                    }}
                />
            ))}
        </div>
      </div>

      <div className="relative flex flex-col items-center z-10 w-full h-full justify-center px-6">
        
        {/* 2. The Forge Portal */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none">
            <div className={`rounded-full border-[3px] border-cyan-400/40 shadow-[0_0_50px_rgba(34,211,238,0.3)] transition-all duration-[2000ms] cubic-bezier(0.16, 1, 0.3, 1)
                ${stage === 'ignite' ? 'w-0 h-0 opacity-100 scale-0' : 'w-[1100px] h-[1100px] opacity-0 animate-slow-spin scale-150'}`}
            >
                <div className="absolute inset-0 rounded-full border border-blue-500/20 blur-xl" />
            </div>
            
            {stage === 'ignite' && (
                 <div className="w-16 h-16 bg-white rounded-full shadow-[0_0_60px_30px_#22d3ee] animate-ping" />
            )}
        </div>

        {/* 3. The Pixar Character Manifestation */}
        <div className={`relative transition-all duration-[3000ms] cubic-bezier(0.34, 1.56, 0.64, 1)
            ${stage === 'ignite' ? 'scale-0 opacity-0 blur-3xl' : 'scale-100 opacity-100 blur-0'}`}
        >
            {/* Inner Glow (Volumetric Light) */}
            <div className={`absolute -inset-16 bg-blue-500/15 rounded-full blur-[100px] transition-opacity duration-2000 ${stage === 'solidify' ? 'opacity-100' : 'opacity-40'}`} />
            
            {/* Image Mask/Frame */}
            <div className={`relative ${imageSize} rounded-[4.5rem] overflow-hidden shadow-[0_60px_120px_rgba(0,0,0,0.95)] border border-cyan-400/20 ring-4 ring-slate-900/50`}>
                
                {/* THE PIXAR CHARACTER IMAGE */}
                <img 
                    src={CHARACTER_URL} 
                    alt="Odogwu Persona" 
                    className={`w-full h-full object-cover object-top transition-all duration-[12000ms] ease-out-expo 
                        ${stage === 'forge' ? 'brightness-150 saturate-0 blur-md scale-125' : 'brightness-100 saturate-100 blur-0 scale-105'}`}
                />

                {/* The "Blue Forge" Silhouette Tint */}
                <div className={`absolute inset-0 bg-blue-600 transition-opacity duration-[2000ms] pointer-events-none mix-blend-color
                    ${stage === 'forge' || stage === 'ignite' ? 'opacity-100' : 'opacity-0'}`} 
                />

                {/* The "Materialization" Scanner / Reveal Line */}
                <div className={`absolute inset-0 bg-cyan-50/20 transition-all duration-[2500ms] pointer-events-none mix-blend-overlay
                    ${stage === 'materialize' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full'}`} 
                />
                
                {/* Horizontal digital sweep line */}
                <div className={`absolute left-0 w-full h-[3px] bg-cyan-400 shadow-[0_0_20px_#22d3ee] transition-all duration-[3000ms] ease-in-out
                    ${stage === 'materialize' ? 'top-full opacity-100' : 'top-0 opacity-0'}`}
                />

                {/* Ambient Depth Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-90" />
            </div>

            {/* Orbiting Badges - Nova Blue/Cyan Palette */}
            <div className={`absolute -right-12 top-1/4 p-6 bg-slate-900/95 backdrop-blur-3xl border-2 border-blue-500/50 rounded-3xl shadow-2xl shadow-blue-500/30 transition-all duration-1500 delay-500
                ${stage === 'solidify' ? 'scale-100 opacity-100 translate-x-0' : 'scale-0 opacity-0 translate-x-12'}`}
            >
                <TrophyIcon className={isInline ? "h-8 w-8 text-blue-400" : "h-16 w-16 text-blue-400"} />
                <div className="absolute -inset-1 bg-blue-500/20 blur-lg rounded-3xl -z-10 animate-pulse" />
            </div>
            
            <div className={`absolute -left-10 bottom-1/4 p-5 bg-slate-900/95 backdrop-blur-3xl border-2 border-cyan-400/50 rounded-full shadow-2xl shadow-cyan-400/20 transition-all duration-1500 delay-800
                ${stage === 'solidify' ? 'scale-100 opacity-100 translate-x-0' : 'scale-0 opacity-0 -translate-x-12'}`}
            >
                <StarIcon className={isInline ? "h-6 w-6 text-cyan-300 animate-star-glow" : "h-14 w-14 text-cyan-300 animate-star-glow"} />
            </div>
        </div>

        {/* 4. Text Content - Integrated with Nova UI Brand */}
        <div className={`mt-14 text-center transition-all duration-1500 delay-[1800ms]
          ${stage === 'solidify' ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-16 scale-90 blur-3xl'}`}
        >
          <div className="flex items-center justify-center space-x-5 mb-6">
            <div className="h-px w-16 bg-gradient-to-r from-transparent to-cyan-500/50" />
            <LogoIcon className="h-10 w-10 text-cyan-400 opacity-60" />
            <span className="text-[14px] font-black text-blue-400 uppercase tracking-[0.7em]">Nova Privilege</span>
            <LogoIcon className="h-10 w-10 text-cyan-400 opacity-60" />
            <div className="h-px w-16 bg-gradient-to-l from-transparent to-cyan-500/50" />
          </div>
          <h2 className={`${textSize} font-black text-white italic tracking-tighter uppercase leading-none drop-shadow-[0_0_35px_rgba(34,211,238,0.5)]`}>
            Odogwu's <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-300 to-cyan-600">Favour</span>
          </h2>
          <p className="text-2xl md:text-4xl text-slate-300 font-black mt-6 tracking-tight drop-shadow-xl">Win 4 Weeks Nova Pro</p>
        </div>
      </div>

      <style>{`
        .ease-out-expo {
          transition-timing-function: cubic-bezier(0.19, 1, 0.22, 1);
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) translateX(0); opacity: 0.2; }
          50% { transform: translateY(-20px) translateX(10px); opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};
