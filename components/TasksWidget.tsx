import React, { useState } from 'react';
import { Task, ReminderType, TaskCategory } from '../types';
import { Widget } from './Widget';
import { CheckListIcon, PlusIcon, PencilIcon, BellIcon, VibrateIcon, SparklesIcon } from './icons/Icons';

interface TasksWidgetProps {
  tasks: Task[];
  onToggleTask: (id: number) => void;
  onAddTask: (task: Omit<Task, 'id' | 'completed'> & { category?: TaskCategory }) => void;
  onUpdateTask: (id: number, data: Partial<Task>) => void;
  updateCount?: number;
  onExpand?: () => void;
}

const categoryStyles: Record<TaskCategory, { badge: string; dot: string }> = {
  Work: {
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40 hover:bg-indigo-500/30',
    dot: 'bg-indigo-400'
  },
  Personal: {
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30',
    dot: 'bg-emerald-400'
  },
  Errands: {
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30',
    dot: 'bg-amber-400'
  }
};

const CategoryBadge: React.FC<{ category?: TaskCategory; onChangeCategory?: (cat: TaskCategory) => void }> = ({ category = 'Personal', onChangeCategory }) => {
  const categories: TaskCategory[] = ['Work', 'Personal', 'Errands'];
  const safeCategory: TaskCategory = (category === 'Work' || category === 'Errands') ? category : 'Personal';
  const style = categoryStyles[safeCategory];

  const handleCycle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!onChangeCategory) return;
    const currentIndex = categories.indexOf(safeCategory);
    const nextCategory = categories[(currentIndex + 1) % categories.length];
    onChangeCategory(nextCategory);
  };

  return (
    <button
      type="button"
      onClick={handleCycle}
      title="Click to cycle category (Work, Personal, Errands)"
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase border transition-all cursor-pointer ${style.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot} mr-1.5`} />
      {category}
    </button>
  );
};

const ReminderControls: React.FC<{ reminder: ReminderType; onSetReminder: (reminder: ReminderType) => void; }> = ({ reminder, onSetReminder }) => {
    return (
        <div className="flex items-center space-x-2">
            <button 
                title="Vibration Reminder"
                onClick={(e) => { e.stopPropagation(); onSetReminder(reminder === 'vibration' ? 'none' : 'vibration'); }} 
                className={`transition-colors ${reminder === 'vibration' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
            >
                <VibrateIcon className="h-4 w-4" />
            </button>
            <button 
                title="Voice Reminder"
                onClick={(e) => { e.stopPropagation(); onSetReminder(reminder === 'voice' ? 'none' : 'voice'); }} 
                className={`transition-colors ${reminder === 'voice' ? 'text-blue-400' : 'text-slate-500 hover:text-slate-300'}`}
            >
                <BellIcon className="h-4 w-4" />
            </button>
        </div>
    );
};

const TaskItem: React.FC<{ 
    task: Task; 
    onToggle: (id: number) => void; 
    onUpdate: (id: number, data: Partial<Task>) => void; 
}> = ({ task, onToggle, onUpdate }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [text, setText] = useState(task.text);
    const [due, setDue] = useState(task.due || '');

    const handleSave = () => {
        onUpdate(task.id, { text, due });
        setIsEditing(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleSave();
        if (e.key === 'Escape') {
            setText(task.text);
            setDue(task.due || '');
            setIsEditing(false);
        }
    };

    return (
        <div className={`group flex items-center p-3 rounded-lg transition-all duration-200 ${task.completed ? 'bg-slate-800/30' : 'bg-slate-700/40 hover:bg-slate-700/60'}`}>
            <button 
                onClick={() => onToggle(task.id)}
                className={`flex-shrink-0 w-5 h-5 rounded border mr-3 flex items-center justify-center transition-colors ${task.completed ? 'bg-blue-500 border-blue-500' : 'border-slate-500 hover:border-blue-400'}`}
            >
                {task.completed && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>}
            </button>
            
            <div className="flex-grow min-w-0">
                {isEditing ? (
                    <div className="flex flex-col space-y-1">
                        <input 
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            onKeyDown={handleKeyDown}
                            onBlur={handleSave}
                            className="bg-slate-900/80 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 w-full"
                            autoFocus
                        />
                        <div className="flex items-center space-x-2">
                          <input 
                              value={due}
                              onChange={(e) => setDue(e.target.value)}
                              onKeyDown={handleKeyDown}
                              onBlur={handleSave}
                              placeholder="Due date"
                              className="bg-slate-900/80 text-slate-300 text-xs rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 w-32"
                          />
                          <select
                            value={task.category || 'Personal'}
                            onChange={(e) => onUpdate(task.id, { category: e.target.value as TaskCategory })}
                            className="bg-slate-900 text-slate-300 text-xs rounded px-2 py-1 border border-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                          >
                            <option value="Work">Work</option>
                            <option value="Personal">Personal</option>
                            <option value="Errands">Errands</option>
                          </select>
                        </div>
                    </div>
                ) : (
                    <div onDoubleClick={() => setIsEditing(true)}>
                        <div className="flex items-center space-x-2">
                          <p className={`truncate transition-all ${task.completed ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{task.text}</p>
                          <CategoryBadge 
                            category={task.category || 'Personal'} 
                            onChangeCategory={(cat) => onUpdate(task.id, { category: cat })} 
                          />
                        </div>
                        {task.due && <p className="text-xs text-slate-400 mt-0.5">{task.due}</p>}
                    </div>
                )}
            </div>

            <div className="flex items-center space-x-2 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {!isEditing && !task.completed && (
                    <>
                        <button onClick={() => setIsEditing(true)} className="text-slate-400 hover:text-white" title="Edit task">
                            <PencilIcon className="h-4 w-4" />
                        </button>
                        <ReminderControls 
                            reminder={task.reminder || 'none'} 
                            onSetReminder={(r) => onUpdate(task.id, { reminder: r })} 
                        />
                    </>
                )}
            </div>
        </div>
    );
};

export const TasksWidget: React.FC<TasksWidgetProps> = ({ tasks, onToggleTask, onAddTask, onUpdateTask, updateCount, onExpand }) => {
  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [newTaskReminder, setNewTaskReminder] = useState<ReminderType>('none');
  const [newTaskCategory, setNewTaskCategory] = useState<'Auto' | TaskCategory>('Auto');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'All' | TaskCategory>('All');

  const filteredTasks = tasks.filter(t => {
    if (selectedCategoryFilter === 'All') return true;
    return (t.category || 'Personal') === selectedCategoryFilter;
  });

  const activeTasks = filteredTasks.filter(t => !t.completed);
  const completedTasks = filteredTasks.filter(t => t.completed);

  // Counts for filter pills
  const counts = {
    All: tasks.length,
    Work: tasks.filter(t => t.category === 'Work').length,
    Personal: tasks.filter(t => (t.category || 'Personal') === 'Personal').length,
    Errands: tasks.filter(t => t.category === 'Errands').length,
  };

  const handleAddTask = () => {
    if (newTaskText.trim()) {
        onAddTask({ 
          text: newTaskText, 
          due: newTaskDue, 
          reminder: newTaskReminder,
          category: newTaskCategory === 'Auto' ? undefined : newTaskCategory
        });
        setNewTaskText('');
        setNewTaskDue('');
        setNewTaskReminder('none');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') handleAddTask();
  };

  return (
    <Widget title="To-Do List" icon={<CheckListIcon />} updateCount={updateCount} onExpand={onExpand}>
      {/* Category Filter Pills */}
      <div className="flex items-center space-x-1.5 mb-3 overflow-x-auto pb-1 no-scrollbar">
        {(['All', 'Work', 'Personal', 'Errands'] as const).map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategoryFilter(cat)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap flex items-center space-x-1 ${
              selectedCategoryFilter === cat
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-700/80'
            }`}
          >
            <span>{cat}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              selectedCategoryFilter === cat ? 'bg-blue-700 text-white' : 'bg-slate-900 text-slate-400'
            }`}>
              {counts[cat]}
            </span>
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {activeTasks.map(task => (
            <TaskItem key={task.id} task={task} onToggle={onToggleTask} onUpdate={onUpdateTask} />
        ))}
        {activeTasks.length === 0 && completedTasks.length === 0 && (
            <p className="text-center text-slate-500 py-4 text-xs">
              {selectedCategoryFilter === 'All' ? 'No tasks yet. Add one below!' : `No ${selectedCategoryFilter} tasks found.`}
            </p>
        )}
        {activeTasks.length === 0 && completedTasks.length > 0 && (
            <p className="text-center text-slate-500 py-4 text-xs">All caught up in this view! Great job.</p>
        )}
      </div>

      {completedTasks.length > 0 && (
          <div className="mt-6">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Completed</h4>
              <div className="space-y-2 opacity-60">
                  {completedTasks.map(task => (
                      <TaskItem key={task.id} task={task} onToggle={onToggleTask} onUpdate={onUpdateTask} />
                  ))}
              </div>
          </div>
      )}

      <div className="mt-4 pt-4 border-t border-slate-700">
        <div className="flex items-center space-x-2 mb-2">
            <input
                type="text"
                value={newTaskText}
                onChange={(e) => setNewTaskText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Add a new task..."
                className="flex-grow bg-slate-900/70 border border-black/20 shadow-inner text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
                type="button"
                onClick={handleAddTask}
                disabled={!newTaskText.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold p-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <PlusIcon className="h-5 w-5" />
            </button>
        </div>

        <div className="flex items-center justify-between px-1">
            <input 
                type="text"
                value={newTaskDue}
                onChange={(e) => setNewTaskDue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Due (optional)"
                className="bg-transparent text-xs text-slate-400 placeholder-slate-600 focus:outline-none focus:text-white w-28"
            />

            <div className="flex items-center space-x-3">
                {/* Category selector */}
                <div className="flex items-center space-x-1">
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as any)}
                    className="bg-slate-900/80 text-xs text-slate-300 rounded border border-slate-700/80 px-2 py-0.5 focus:outline-none focus:border-blue-500"
                  >
                    <option value="Auto">✨ Auto (AI)</option>
                    <option value="Work">Work</option>
                    <option value="Personal">Personal</option>
                    <option value="Errands">Errands</option>
                  </select>
                </div>

                <div className="flex items-center space-x-1">
                    <span className="text-[10px] text-slate-500 hidden sm:inline">Reminder:</span>
                    <ReminderControls reminder={newTaskReminder} onSetReminder={setNewTaskReminder} />
                </div>
            </div>
        </div>

        {newTaskCategory === 'Auto' && (
          <p className="text-[10px] text-blue-400/80 flex items-center mt-1.5 px-1">
            <SparklesIcon className="h-3 w-3 mr-1 text-blue-400 inline-block animate-pulse" />
            Gemini AI will automatically tag new tasks as Work, Personal, or Errands.
          </p>
        )}
      </div>
    </Widget>
  );
};
