import React from 'react';
import { Widget } from './Widget';
import { SunIcon, IconMap, WindIcon, DropletsIcon, EyeIcon, ThermometerIcon } from './icons/Icons';
import { CurrentWeather, ForecastDay } from '../types';
import { motion } from 'framer-motion';

interface WeatherWidgetProps {
    weatherData: {
        current: CurrentWeather | null;
        forecast: ForecastDay[];
        error: string | null;
    }
}

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({ weatherData }) => {
    const { current, forecast, error } = weatherData;

    const renderContent = () => {
        if (!current && !error) {
            return (
                <div className="flex items-center justify-center h-64">
                    <div className="relative">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400"></div>
                        <div className="absolute inset-0 animate-ping rounded-full h-12 w-12 border border-blue-400/30"></div>
                    </div>
                </div>
            );
        }

        if (error) {
            return (
                <div className="flex flex-col items-center justify-center h-64 text-center p-4">
                    <div className="bg-red-500/10 p-3 rounded-full mb-3">
                        <span className="text-red-500 text-2xl font-bold">!</span>
                    </div>
                    <p className="text-slate-400 text-sm">{error}</p>
                </div>
            );
        }

        if (current) {
            const CurrentIcon = IconMap[current.icon] || SunIcon;

            return (
                <div className="flex flex-col h-full space-y-6">
                    {/* Main Section */}
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-2 text-slate-400">
                                <span className="text-xs font-medium uppercase tracking-wider">{current.location}</span>
                            </div>
                            <div className="flex items-baseline gap-1">
                                <span className="text-6xl font-black text-white tracking-tighter">{current.temperature}°</span>
                                <span className="text-xl text-slate-500 font-medium">C</span>
                            </div>
                            <p className="text-blue-400 font-bold text-lg tracking-tight">{current.description}</p>
                        </div>
                        <motion.div 
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="relative"
                        >
                            <div className="absolute inset-0 bg-yellow-400/20 blur-3xl rounded-full" />
                            <CurrentIcon className="w-24 h-24 text-yellow-300 drop-shadow-[0_0_15px_rgba(252,211,77,0.5)] relative z-10" />
                        </motion.div>
                    </div>

                    {/* Detailed Stats Grid */}
                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { label: 'Feels Like', value: `${current.feelsLike ?? current.temperature}°`, icon: ThermometerIcon, color: 'orange', rgb: '251, 146, 60' },
                            { label: 'Humidity', value: `${current.humidity ?? '--'}%`, icon: DropletsIcon, color: 'blue', rgb: '59, 130, 246' },
                            { label: 'Wind Speed', value: `${current.windSpeed ?? '--'} km/h`, icon: WindIcon, color: 'teal', rgb: '20, 184, 166' },
                            { label: 'Visibility', value: `${current.visibility ?? '--'} km`, icon: EyeIcon, color: 'purple', rgb: '168, 85, 247' }
                        ].map((stat, i) => (
                            <motion.button
                                key={stat.label}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.1 }}
                                whileHover={{ scale: 1.02, translateY: -4 }}
                                whileTap={{ scale: 0.98 }}
                                className="relative overflow-hidden bg-gradient-to-br from-slate-900/60 to-slate-950/80 backdrop-blur-3xl border border-white/10 p-5 rounded-[32px] flex items-center gap-4 text-left group transition-all duration-500 hover:border-white/25 hover:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.7),inset_0_1px_1px_rgba(255,255,255,0.1)]"
                            >
                                {/* Hyper-realistic Glass Highlight */}
                                <div className="absolute inset-0 bg-gradient-to-tr from-white/10 via-transparent to-transparent opacity-30 group-hover:opacity-60 transition-opacity duration-700" />
                                
                                {/* Specular Highlight */}
                                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

                                {/* Dynamic Glow Background */}
                                <div 
                                    className="absolute -right-6 -bottom-6 w-24 h-24 blur-3xl rounded-full opacity-10 group-hover:opacity-30 transition-all duration-700"
                                    style={{ backgroundColor: `rgb(${stat.rgb})` }}
                                />

                                <div className="relative">
                                    <div className={`bg-slate-950/90 p-3.5 rounded-2xl shadow-[inset_0_2px_4px_rgba(0,0,0,0.5),0_4px_12px_rgba(0,0,0,0.3)] border border-white/10 group-hover:scale-110 group-hover:border-${stat.color}-500/40 transition-all duration-500`}>
                                        <stat.icon className={`w-6 h-6 text-${stat.color}-400 drop-shadow-[0_0_15px_rgba(${stat.rgb},0.8)]`} />
                                    </div>
                                </div>
                                
                                <div className="relative z-10">
                                    <p className="text-[9px] text-slate-500 uppercase font-black tracking-[0.25em] mb-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
                                        {stat.label}
                                    </p>
                                    <p className="text-lg font-black text-white tracking-tight group-hover:text-blue-50 transition-colors">
                                        {stat.value}
                                    </p>
                                </div>
                            </motion.button>
                        ))}
                    </div>

                    {/* Forecast Section */}
                    <div className="pt-8 border-t border-white/5">
                        <div className="flex items-center justify-between mb-6 px-2">
                            <div className="flex items-center gap-3">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Atmospheric Outlook</span>
                            </div>
                            <div className="h-[1px] flex-1 bg-gradient-to-r from-slate-800 via-slate-800 to-transparent ml-8" />
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            {forecast.map((day, index) => {
                                const ForecastIcon = IconMap[day.icon] || SunIcon;
                                return (
                                    <motion.button 
                                        key={index}
                                        initial={{ y: 20, opacity: 0 }}
                                        animate={{ y: 0, opacity: 1 }}
                                        whileHover={{ scale: 1.05, translateY: -8 }}
                                        whileTap={{ scale: 0.94 }}
                                        transition={{ 
                                            type: "spring",
                                            stiffness: 300,
                                            damping: 20,
                                            delay: index * 0.1 
                                        }}
                                        className="relative overflow-hidden bg-gradient-to-b from-slate-900/80 to-slate-950/90 backdrop-blur-2xl p-6 rounded-[36px] border border-white/10 text-center group transition-all duration-500 hover:border-blue-500/40 hover:shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.1)]"
                                    >
                                        {/* Animated Background Gradient */}
                                        <div className="absolute inset-0 bg-gradient-to-b from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                                        
                                        {/* Specular Edge */}
                                        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />

                                        <p className="relative z-10 font-black text-[10px] text-slate-500 uppercase tracking-[0.25em] mb-6 group-hover:text-blue-300 transition-colors">
                                            {day.day}
                                        </p>
                                        
                                        <div className="relative mb-7">
                                            <div className="absolute inset-0 bg-blue-400/20 blur-3xl rounded-full scale-150 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                                            <ForecastIcon className="w-14 h-14 mx-auto text-slate-300 group-hover:text-white group-hover:scale-110 transition-all duration-500 drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)]" />
                                        </div>
                                        
                                        <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 bg-slate-950/80 py-4 rounded-[24px] border border-white/10 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] group-hover:border-blue-500/30 transition-all duration-500">
                                            <span className="text-lg font-black text-white tracking-tighter">{day.high}°</span>
                                            <div className="w-8 h-[1px] bg-white/10" />
                                            <span className="text-[12px] font-bold text-slate-500">{day.low}°</span>
                                        </div>
                                    </motion.button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            );
        }
        
        return null;
    };

    return (
        <Widget title="Weather Intelligence" icon={<SunIcon className="text-yellow-400" />}>
            <div className="p-1">
                {renderContent()}
            </div>
        </Widget>
    );
};
