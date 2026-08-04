import React from 'react';
import { Widget } from './Widget';
import { BookOpenIcon, NovaIcon, OdogwuIcon, ThumbsUpIcon } from './icons/Icons';
import { DailyPhrase, TeamScores } from '../types';

interface PhraseOfTheDayWidgetProps {
  dailyPhrase: DailyPhrase | null;
  teamScores: TeamScores;
  onNewPhrase: () => void;
  onVote: (team: 'Nova' | 'Odogwu') => void;
  isGenerating: boolean;
}

const TeamLeaderboard: React.FC<{ scores: TeamScores }> = ({ scores }) => {
    const totalVotes = scores.nova + scores.odogwu;
    const novaPercentage = totalVotes > 0 ? (scores.nova / totalVotes) * 100 : 50;
    
    return (
        <div className="w-full">
            <div className="flex justify-between items-center text-xs mb-1">
                <p className="font-bold text-blue-300">Team Nova: <span className="text-white">{scores.nova.toLocaleString()}</span></p>
                <p className="font-bold text-yellow-400">Team Odogwu: <span className="text-white">{scores.odogwu.toLocaleString()}</span></p>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-3.5 flex overflow-hidden">
                <div 
                    className="bg-gradient-to-r from-blue-500 to-blue-400 rounded-l-full transition-all duration-500"
                    style={{ width: `${novaPercentage}%` }}
                />
                <div 
                    className="bg-gradient-to-l from-yellow-500 to-yellow-400 rounded-r-full"
                    style={{ width: `${100 - novaPercentage}%` }}
                />
            </div>
        </div>
    );
};

export const PhraseOfTheDayWidget: React.FC<PhraseOfTheDayWidgetProps> = ({
  dailyPhrase, teamScores, onNewPhrase, onVote, isGenerating
}) => {
  return (
    <Widget title="Phrase of the Day" icon={<BookOpenIcon />}>
      {dailyPhrase ? (
        <div className="space-y-4">
            {/* Phrases */}
            <div className="space-y-3">
                 <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-700">
                    <div className="flex items-center space-x-2 mb-1">
                        <NovaIcon className="h-5 w-5"/>
                        <p className="text-xs font-bold text-blue-300">Formal English</p>
                    </div>
                    <p className="text-slate-200 pl-1">{dailyPhrase.novaPhrase}</p>
                 </div>
                 <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-700">
                    <div className="flex items-center space-x-2 mb-1">
                        <OdogwuIcon className="h-5 w-5"/>
                        <p className="text-xs font-bold text-yellow-400">Pidgin English</p>
                    </div>
                    <p className="text-slate-200 pl-1">{dailyPhrase.odogwuPhrase}</p>
                 </div>
            </div>

            {/* Voting & Leaderboard */}
            <div className="pt-4 border-t border-slate-700 space-y-3">
                <h4 className="text-center font-semibold text-sm text-slate-300">
                    {dailyPhrase.votedFor ? `You voted for Team ${dailyPhrase.votedFor}!` : "Who said it better?"}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                    <button 
                        onClick={() => onVote('Nova')}
                        disabled={!!dailyPhrase.votedFor}
                        className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-lg font-bold text-sm transition-all duration-200 border-b-2
                            ${dailyPhrase.votedFor === 'Nova' ? 'bg-blue-600 text-white border-blue-800' : 'bg-slate-700 hover:bg-slate-600 text-slate-200 border-slate-800 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed'}
                        `}
                    >
                        <ThumbsUpIcon className="h-4 w-4"/>
                        <span>Team Nova</span>
                    </button>
                    <button 
                        onClick={() => onVote('Odogwu')}
                        disabled={!!dailyPhrase.votedFor}
                        className={`flex items-center justify-center space-x-2 py-2 px-3 rounded-lg font-bold text-sm transition-all duration-200 border-b-2
                            ${dailyPhrase.votedFor === 'Odogwu' ? 'bg-yellow-500 text-slate-900 border-yellow-700' : 'bg-slate-700 hover:bg-slate-600 text-slate-200 border-slate-800 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed'}
                        `}
                    >
                        <ThumbsUpIcon className="h-4 w-4"/>
                        <span>Team Odogwu</span>
                    </button>
                </div>
                <TeamLeaderboard scores={teamScores} />
            </div>

            {/* New Phrase Button */}
            <div className="pt-4 border-t border-slate-700">
                <button 
                    onClick={onNewPhrase}
                    disabled={isGenerating}
                    className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white font-bold py-2 px-4 rounded-lg transition-all duration-300 shadow-lg shadow-purple-500/20 disabled:opacity-50 disabled:cursor-wait"
                >
                    {isGenerating ? 'Generating...' : 'New Phrase'}
                </button>
            </div>
        </div>
      ) : (
        <div className="flex items-center justify-center h-24">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
        </div>
      )}
    </Widget>
  );
};
