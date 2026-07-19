/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Check, Flame, Trophy, Activity, ArrowLeft, Briefcase, User, ChevronDown, ChevronUp, Pencil, X } from 'lucide-react';
import { Task, Goal, AppStats, FrictionLogEntry, UserProfile } from './types';

// Helper for date
const getTodayString = () => new Date().toISOString().split('T')[0];
const getYesterdayString = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
};

const AVATARS = ['👨‍🚀', '👩‍💻', '🧙‍♂️', '🥷'];

const isTaskOverdue = (dueDateString?: string) => {
  if (!dueDateString) return false;
  return new Date(dueDateString).getTime() < Date.now();
};

const formatTimeLeft = (dueDateString?: string) => {
  if (!dueDateString) return null;
  const dueTime = new Date(dueDateString).getTime();
  const now = Date.now();
  const diff = dueTime - now;

  if (diff <= 0) {
    return { text: 'Overdue', className: 'text-red-500 font-bold' };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const totalWeeks = Math.floor(totalDays / 7);

  if (totalHours > 72) {
    let text = '';
    if (totalWeeks > 0) text += `${totalWeeks}w `;
    const remDays = totalDays % 7;
    if (remDays > 0 || totalWeeks === 0) text += `${remDays}d`;
    return { text: text.trim(), className: 'text-white/40' };
  } else if (totalHours >= 48) {
    const remMinutes = totalMinutes % 60;
    return { text: `${totalHours}h ${remMinutes}m`, className: 'text-white/40' };
  } else {
    const remMinutes = totalMinutes % 60;
    const remSeconds = totalSeconds % 60;
    return { text: `${totalHours}h ${remMinutes}m ${remSeconds}s`, className: 'text-orange-400 font-bold' };
  }
};

function getLevelData(totalCompleted: number) {
  let level = 1;
  let requiredForNext = 10;
  let totalNeededForNext = 10;
  
  while (totalCompleted >= totalNeededForNext) {
    level++;
    requiredForNext = Math.ceil(requiredForNext * 1.2);
    totalNeededForNext += requiredForNext;
  }
  
  const xpInCurrentLevel = totalCompleted - (totalNeededForNext - requiredForNext);
  const percentage = Math.round((xpInCurrentLevel / requiredForNext) * 100);
  
  return { level, xpInCurrentLevel, requiredForNext, percentage };
}

export default function App() {
  const [, setTick] = useState(0);

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('currentUser');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const [onboardingEmail, setOnboardingEmail] = useState('');
  const [onboardingUsername, setOnboardingUsername] = useState('');
  const [onboardingAvatar, setOnboardingAvatar] = useState(AVATARS[0]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('currentUser', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('currentUser');
    }
  }, [currentUser]);

  const handleOnboardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardingEmail || !onboardingUsername) return;
    setCurrentUser({
      email: onboardingEmail,
      username: onboardingUsername,
      profilePic: onboardingAvatar,
    });
  };

  const handleSignOut = () => {
    setCurrentUser(null);
  };

  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // Initialize state from local storage
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const savedTasks = localStorage.getItem('tasks');
      if (savedTasks) {
        return JSON.parse(savedTasks);
      }
    } catch (error) {
      console.error('Failed to parse tasks from local storage:', error);
    }
    return [];
  });

  const [frictionLogs, setFrictionLogs] = useState<FrictionLogEntry[]>(() => {
    try {
      const savedLogs = localStorage.getItem('frictionLogs');
      if (savedLogs) return JSON.parse(savedLogs);
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  const [frictionPrompt, setFrictionPrompt] = useState<{
    taskId: string;
    action: 'toggle' | 'edit';
    forceCompletion?: boolean;
    forceStatus?: 'todo' | 'in-progress' | 'in-review' | 'done';
    currentText?: string;
    currentDueDate?: string;
  } | null>(null);
  const [frictionReason, setFrictionReason] = useState('');

  const [goals, setGoals] = useState<Goal[]>(() => {
    try {
      const savedGoals = localStorage.getItem('goals');
      if (savedGoals) {
        return JSON.parse(savedGoals);
      }
    } catch (error) {
      console.error('Failed to parse goals from local storage:', error);
    }
    return [];
  });

  const [appStats, setAppStats] = useState<AppStats>(() => {
    try {
      const savedStats = localStorage.getItem('appStats');
      if (savedStats) {
        const parsed = JSON.parse(savedStats);
        return {
          businessCompleted: parsed.businessCompleted || 0,
          personalCompleted: parsed.personalCompleted || parsed.lifetimeCompleted || 0,
          currentStreak: parsed.currentStreak || 0,
          lastCompletedDate: parsed.lastCompletedDate || null
        };
      }
    } catch (e) {
      console.error(e);
    }
    return { businessCompleted: 0, personalCompleted: 0, currentStreak: 0, lastCompletedDate: null };
  });

  const [newTaskText, setNewTaskText] = useState('');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');
  const [newGoalText, setNewGoalText] = useState('');
  const [microTaskTexts, setMicroTaskTexts] = useState<Record<string, string>>({});
  const [microTaskDueDates, setMicroTaskDueDates] = useState<Record<string, string>>({});
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);

  const [isDeepFocusMode, setIsDeepFocusMode] = useState(false);
  const [pomodoroTimeLeft, setPomodoroTimeLeft] = useState(25 * 60);
  const [isPomodoroRunning, setIsPomodoroRunning] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPomodoroRunning && pomodoroTimeLeft > 0) {
      interval = setInterval(() => {
        setPomodoroTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (pomodoroTimeLeft === 0) {
      setIsPomodoroRunning(false);
    }
    return () => clearInterval(interval);
  }, [isPomodoroRunning, pomodoroTimeLeft]);

  const formatPomodoro = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getMostUrgentTask = () => {
    const pendingWithDates = tasks.filter(t => !t.completed && t.dueDate);
    if (pendingWithDates.length === 0) {
      return tasks.filter(t => !t.completed)[0] || null;
    }
    pendingWithDates.sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime());
    return pendingWithDates[0];
  };

  const [activeFolder, setActiveFolder] = useState<null | 'business' | 'personal'>(null);
  const [businessViewMode, setBusinessViewMode] = useState<'list' | 'kanban'>('list');

  const KANBAN_COLUMNS = [
    { id: 'todo', label: 'To Do' },
    { id: 'in-progress', label: 'In Progress' },
    { id: 'in-review', label: 'In Review' },
    { id: 'done', label: 'Done' }
  ] as const;

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState('');
  const [editingTaskDueDate, setEditingTaskDueDate] = useState('');

  const startEditingTask = (id: string, currentText: string, currentDueDate?: string, bypassFriction: boolean = false) => {
    const task = tasks.find(t => t.id === id);
    if (!bypassFriction && task && !task.completed && isTaskOverdue(task.dueDate)) {
      setFrictionPrompt({ taskId: id, action: 'edit', currentText, currentDueDate });
      return;
    }
    setEditingTaskId(id);
    setEditingTaskText(currentText);
    setEditingTaskDueDate(currentDueDate || '');
  };

  const cancelEditingTask = () => {
    setEditingTaskId(null);
    setEditingTaskText('');
    setEditingTaskDueDate('');
  };

  const saveEditingTask = (id: string) => {
    if (!editingTaskText.trim()) return;
    setTasks(tasks.map(t => t.id === id ? { ...t, text: editingTaskText.trim(), dueDate: editingTaskDueDate || undefined } : t));
    setEditingTaskId(null);
    setEditingTaskText('');
    setEditingTaskDueDate('');
  };

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('appStats', JSON.stringify(appStats));
  }, [appStats]);

  useEffect(() => {
    localStorage.setItem('frictionLogs', JSON.stringify(frictionLogs));
  }, [frictionLogs]);

  // Check and reset streak if missed a day
  useEffect(() => {
    const today = getTodayString();
    const yesterday = getYesterdayString();
    
    if (appStats.lastCompletedDate && appStats.lastCompletedDate !== today && appStats.lastCompletedDate !== yesterday) {
      setAppStats(prev => ({ ...prev, currentStreak: 0 }));
    }
  }, [appStats.lastCompletedDate]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskText.trim() || !activeFolder) return;

    const newTask: Task = {
      id: crypto.randomUUID(),
      text: newTaskText.trim(),
      completed: false,
      createdAt: Date.now(),
      category: activeFolder,
      dueDate: newTaskDueDate || undefined,
    };

    setTasks([...tasks, newTask]);
    setNewTaskText('');
    setNewTaskDueDate('');
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalText.trim() || !activeFolder) return;

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      text: newGoalText.trim(),
      category: activeFolder,
      completed: false,
      createdAt: Date.now(),
    };

    setGoals([...goals, newGoal]);
    setNewGoalText('');
    setExpandedGoalId(newGoal.id); // auto expand
  };

  const handleAddMicroTask = (e: React.FormEvent, goalId: string) => {
    e.preventDefault();
    const text = microTaskTexts[goalId];
    if (!text?.trim() || !activeFolder) return;

    const newTask: Task = {
      id: crypto.randomUUID(),
      text: text.trim(),
      completed: false,
      createdAt: Date.now(),
      category: activeFolder,
      goalId,
      dueDate: microTaskDueDates[goalId] || undefined,
    };

    setTasks(prevTasks => {
      const prevGoalTasks = prevTasks.filter(t => t.goalId === goalId);
      const wasCompleted = prevGoalTasks.length > 0 && prevGoalTasks.every(t => t.completed);
      
      if (wasCompleted) {
         handleTaskUncompletion(activeFolder, 10);
         setGoals(prev => prev.map(g => g.id === goalId ? { ...g, completed: false, completedAt: undefined } : g));
      }
      
      return [...prevTasks, newTask];
    });

    setMicroTaskTexts(prev => ({ ...prev, [goalId]: '' }));
    setMicroTaskDueDates(prev => ({ ...prev, [goalId]: '' }));
  };

  const handleTaskCompletion = (category: 'business' | 'personal', bonus: number = 1) => {
    setAppStats(prev => {
      const today = getTodayString();
      const yesterday = getYesterdayString();
      let newStreak = prev.currentStreak;
      
      if (prev.lastCompletedDate === yesterday) {
        newStreak += 1;
      } else if (prev.lastCompletedDate !== today) {
        newStreak = 1;
      }

      return {
        ...prev,
        businessCompleted: category === 'business' ? prev.businessCompleted + bonus : prev.businessCompleted,
        personalCompleted: category === 'personal' ? prev.personalCompleted + bonus : prev.personalCompleted,
        currentStreak: newStreak,
        lastCompletedDate: today,
      };
    });
  };

  const handleTaskUncompletion = (category: 'business' | 'personal', penalty: number = 1) => {
    setAppStats(prev => ({
      ...prev,
      businessCompleted: category === 'business' ? Math.max(0, prev.businessCompleted - penalty) : prev.businessCompleted,
      personalCompleted: category === 'personal' ? Math.max(0, prev.personalCompleted - penalty) : prev.personalCompleted,
    }));
  };

  const toggleTask = (id: string, forceCompletion?: boolean, forceStatus?: 'todo' | 'in-progress' | 'in-review' | 'done', bypassFriction: boolean = false) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const isCompleting = forceCompletion !== undefined ? forceCompletion : !task.completed;
    
    if (!bypassFriction && isCompleting && !task.completed && isTaskOverdue(task.dueDate)) {
       setFrictionPrompt({ taskId: id, action: 'toggle', forceCompletion, forceStatus });
       return;
    }

    const taskCat = task.category || 'personal';
    const taskGoalId = task.goalId;

    let isFinalMicroTask = false;
    let wasFinalMicroTask = false;

    if (task.completed !== isCompleting) {
      if (taskGoalId) {
        const prevGoalTasks = tasks.filter(t => t.goalId === taskGoalId);
        wasFinalMicroTask = prevGoalTasks.length > 0 && prevGoalTasks.every(t => t.completed);

        const newGoalTasks = prevGoalTasks.map(t => t.id === id ? { ...t, completed: isCompleting } : t);
        isFinalMicroTask = newGoalTasks.length > 0 && newGoalTasks.every(t => t.completed);

        setGoals(prevGoals => prevGoals.map(g => g.id === taskGoalId ? { ...g, completed: isFinalMicroTask, completedAt: isFinalMicroTask ? Date.now() : undefined } : g));
      }

      if (isCompleting) {
        handleTaskCompletion(taskCat, isFinalMicroTask ? 11 : 1);
      } else {
        handleTaskUncompletion(taskCat, wasFinalMicroTask ? 11 : 1);
      }
    }

    setTasks(tasks.map(t => {
      if (t.id === id) {
         let nextStatus = forceStatus;
         if (!nextStatus) {
            nextStatus = isCompleting ? 'done' : 'todo';
         }

         return {
            ...t,
            completed: isCompleting,
            completedAt: isCompleting && !task.completed ? Date.now() : (isCompleting ? t.completedAt : undefined),
            status: nextStatus
         };
      }
      return t;
    }));
  };

  const setTaskStatus = (id: string, newStatus: 'todo' | 'in-progress' | 'in-review' | 'done') => {
     const isCompleting = newStatus === 'done';
     toggleTask(id, isCompleting, newStatus);
  };

  const submitFrictionLog = () => {
    if (!frictionPrompt || !frictionReason) return;
    
    setFrictionLogs([...frictionLogs, {
      taskId: frictionPrompt.taskId,
      reason: frictionReason,
      timestamp: Date.now()
    }]);

    const { taskId, action, forceCompletion, forceStatus, currentText, currentDueDate } = frictionPrompt;
    setFrictionPrompt(null);
    setFrictionReason('');

    if (action === 'toggle') {
      toggleTask(taskId, forceCompletion, forceStatus, true);
    } else if (action === 'edit') {
      startEditingTask(taskId, currentText || '', currentDueDate, true);
    }
  };

  const cancelFrictionLog = () => {
    setFrictionPrompt(null);
    setFrictionReason('');
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((task) => task.id !== id));
  };

  const renderMicroTask = (task: Task) => (
    <div 
       key={task.id} 
       draggable={activeFolder === 'business' && businessViewMode === 'kanban'}
       onDragStart={(e) => e.dataTransfer.setData('taskId', task.id)}
       className={`flex items-center gap-3 bg-white/5 p-3 rounded-xl border transition-all group ${activeFolder === 'business' && businessViewMode === 'kanban' ? 'cursor-grab active:cursor-grabbing' : ''} ${task.completed ? 'border-white/5 opacity-50' : 'border-white/5 hover:border-white/20'}`}
    >
      <div
        onClick={() => toggleTask(task.id)}
        className={`w-5 h-5 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-colors ${task.completed ? 'bg-cyan-400' : 'border-2 border-cyan-400/50 hover:bg-cyan-400/20'}`}
      >
        {task.completed ? <Check className="w-3 h-3 text-[#0f172a]" strokeWidth="3" /> : <div className="w-2 h-2 rounded-full bg-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>}
      </div>
      {editingTaskId === task.id ? (
        <div className="flex-1 min-w-0 flex flex-col sm:flex-row items-center gap-2">
          <input
            type="text"
            value={editingTaskText}
            onChange={(e) => setEditingTaskText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') saveEditingTask(task.id); if (e.key === 'Escape') cancelEditingTask(); }}
            className="w-full bg-black/20 border border-white/20 rounded py-1 px-2 text-xs text-white focus:outline-none focus:border-cyan-400"
            autoFocus
          />
          <input
            type="datetime-local"
            value={editingTaskDueDate}
            onChange={(e) => setEditingTaskDueDate(e.target.value)}
            className="w-full sm:w-auto bg-black/20 border border-white/20 rounded py-1 px-2 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
          <div className="flex gap-1 self-end sm:self-auto">
            <button onClick={() => saveEditingTask(task.id)} className="p-1 text-green-400 hover:bg-white/10 rounded transition-colors">
              <Check className="w-3.5 h-3.5" />
            </button>
            <button onClick={cancelEditingTask} className="p-1 text-red-400 hover:bg-white/10 rounded transition-colors">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-w-0">
          <p className={`text-white text-xs font-medium truncate ${task.completed ? 'line-through' : ''}`}>
            {task.text}
          </p>
          {task.dueDate && !task.completed && (
            <p className={`text-[10px] mt-0.5 ${formatTimeLeft(task.dueDate)?.className}`}>
              {formatTimeLeft(task.dueDate)?.text}
            </p>
          )}
        </div>
      )}
      {editingTaskId !== task.id && (
        <button
          onClick={() => startEditingTask(task.id, task.text, task.dueDate)}
          className={`shrink-0 p-1.5 text-white/20 hover:text-cyan-400 transition-all ${task.completed ? 'hidden' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'}`}
        >
          <Pencil className="h-4 w-4" />
        </button>
      )}
      <button
        onClick={() => deleteTask(task.id)}
        className={`shrink-0 p-1.5 text-white/20 hover:text-red-400 transition-all ${task.completed ? '' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'}`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed === b.completed) {
      return b.createdAt - a.createdAt;
    }
    return a.completed ? 1 : -1;
  });

  // Calculate stats
  const businessData = getLevelData(appStats.businessCompleted);
  const personalData = getLevelData(appStats.personalCompleted);

  // Weekly analytics
  const getStartOfWeek = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return d.getTime();
  };
  
  const startOfWeek = getStartOfWeek();
  const weeklyCreated = tasks.filter(t => t.createdAt >= startOfWeek).length;
  const weeklyCompleted = tasks.filter(t => t.completedAt && t.completedAt >= startOfWeek).length;
  const weeklyRate = weeklyCreated === 0 ? 0 : Math.round((weeklyCompleted / weeklyCreated) * 100);

  const activeBusinessTasks = tasks.filter(t => t.category === 'business' && !t.completed).length;
  const activePersonalTasks = tasks.filter(t => t.category === 'personal' && !t.completed).length;

  const folderTasks = activeFolder ? sortedTasks.filter(t => t.category === activeFolder) : [];

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white/5 border border-white/10 p-8 rounded-3xl shadow-2xl backdrop-blur-xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Welcome</h1>
            <p className="text-white/50 text-sm">Create your profile to get started.</p>
          </div>
          
          <form onSubmit={handleOnboardSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-white/70 text-xs font-semibold uppercase tracking-wider">Email</label>
              <input
                type="email"
                required
                value={onboardingEmail}
                onChange={(e) => setOnboardingEmail(e.target.value)}
                className="w-full bg-black/20 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-cyan-400 transition-all"
                placeholder="you@example.com"
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-white/70 text-xs font-semibold uppercase tracking-wider">Username</label>
              <input
                type="text"
                required
                value={onboardingUsername}
                onChange={(e) => setOnboardingUsername(e.target.value)}
                className="w-full bg-black/20 border border-white/10 rounded-xl py-3 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-1 focus:ring-cyan-400 focus:border-cyan-400 transition-all"
                placeholder="Choose a username"
              />
            </div>

            <div className="space-y-3">
              <label className="text-white/70 text-xs font-semibold uppercase tracking-wider">Avatar</label>
              <div className="flex gap-4 justify-center">
                {AVATARS.map((avatar) => (
                  <button
                    key={avatar}
                    type="button"
                    onClick={() => setOnboardingAvatar(avatar)}
                    className={`w-14 h-14 rounded-full text-2xl flex items-center justify-center transition-all ${
                      onboardingAvatar === avatar 
                        ? 'bg-cyan-500/20 border-2 border-cyan-400 scale-110 shadow-[0_0_15px_rgba(6,182,212,0.3)]' 
                        : 'bg-white/5 border border-white/10 hover:bg-white/10 opacity-60 hover:opacity-100'
                    }`}
                  >
                    {avatar}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-cyan-500 text-[#050505] font-bold text-lg py-4 rounded-xl hover:bg-cyan-400 transition-all mt-4 shadow-[0_0_20px_rgba(6,182,212,0.2)]"
            >
              Get Started
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (isDeepFocusMode) {
    const urgentTask = getMostUrgentTask();
    
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
        <button 
           onClick={() => {
             setIsDeepFocusMode(false);
             setIsPomodoroRunning(false);
           }}
           className="absolute top-8 left-8 text-white/30 hover:text-white flex items-center gap-2 transition-colors"
        >
           <ArrowLeft className="w-5 h-5" /> Exit Focus
        </button>

        <div className="max-w-2xl w-full text-center space-y-12 z-10">
           {urgentTask ? (
             <div className="space-y-4">
               <h2 className="text-sm font-semibold text-white/30 tracking-widest uppercase mb-6">Most Urgent Task</h2>
               <p className="text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight">
                 {urgentTask.text}
               </p>
               {urgentTask.dueDate && (
                 <div className={`inline-block mt-4 px-4 py-2 rounded-full border border-white/10 bg-white/5 ${formatTimeLeft(urgentTask.dueDate)?.className}`}>
                   {formatTimeLeft(urgentTask.dueDate)?.text}
                 </div>
               )}
             </div>
           ) : (
             <p className="text-2xl font-medium text-white/50">No pending tasks. You're all caught up.</p>
           )}

           <div className="pt-16 pb-8">
             <div className="text-[120px] md:text-[180px] font-mono font-light text-white tracking-tighter leading-none mb-12 drop-shadow-[0_0_40px_rgba(255,255,255,0.1)]">
               {formatPomodoro(pomodoroTimeLeft)}
             </div>
             
             <div className="flex items-center justify-center gap-6">
               <button 
                 onClick={() => setIsPomodoroRunning(!isPomodoroRunning)}
                 className={`w-40 h-14 rounded-full text-lg font-bold transition-all flex items-center justify-center ${isPomodoroRunning ? 'bg-white/10 text-white hover:bg-white/20 border border-white/20' : 'bg-cyan-500 text-[#050505] hover:bg-cyan-400 shadow-[0_0_40px_rgba(6,182,212,0.3)]'}`}
               >
                 {isPomodoroRunning ? 'Pause' : pomodoroTimeLeft < 25 * 60 ? 'Resume' : 'Start Focus'}
               </button>
               <button 
                 onClick={() => {
                   setIsPomodoroRunning(false);
                   setPomodoroTimeLeft(25 * 60);
                 }}
                 className="h-14 px-8 rounded-full text-lg font-medium text-white/40 hover:text-white hover:bg-white/10 transition-all flex items-center justify-center"
               >
                 Reset
               </button>
             </div>
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] relative flex items-center justify-center font-sans overflow-hidden">
      {/* Mesh Background Gradients */}
      <div className="absolute top-[-100px] left-[-100px] w-[500px] h-[500px] bg-blue-600/30 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-100px] right-[-100px] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[140px]"></div>
      <div className="absolute top-[20%] right-[10%] w-[300px] h-[300px] bg-cyan-400/20 rounded-full blur-[100px]"></div>

      {/* Main App Container */}
      <div className="relative w-full max-w-[600px] h-[100dvh] md:h-[720px] md:mx-4 bg-white/10 backdrop-blur-2xl md:border border-white/20 md:rounded-[40px] shadow-2xl flex flex-col overflow-hidden">
        
        {activeFolder === null ? (
          // --- Home Dashboard View ---
          <div className="flex-1 flex flex-col p-6 md:p-10 h-full overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20">
            <div className="flex items-center justify-between bg-white/5 border border-white/10 p-4 rounded-2xl mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-black/20 rounded-full flex items-center justify-center text-xl shadow-inner border border-white/5">
                  {currentUser.profilePic}
                </div>
                <h1 className="text-white font-bold tracking-tight">Welcome, {currentUser.username}!</h1>
              </div>
              <button 
                onClick={handleSignOut}
                className="text-xs text-white/40 hover:text-white/80 transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
              >
                Sign Out
              </button>
            </div>

            <div className="space-y-6 mb-10">
              {/* Personal Progress */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-widest flex items-center gap-2">
                    <Trophy className="w-3 h-3 text-pink-400" /> Personal Lvl {personalData.level}
                  </p>
                  <span className="text-white/60 text-xs font-mono">
                    {personalData.xpInCurrentLevel}/{personalData.requiredForNext} tasks completed
                  </span>
                </div>
                <div className="h-3 bg-white/10 rounded-full overflow-hidden shadow-inner">
                  <div className="h-full bg-gradient-to-r from-pink-400 to-rose-500 transition-all duration-500 ease-in-out" style={{ width: `${personalData.percentage}%` }}></div>
                </div>
              </div>

              {/* Business Progress */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-widest flex items-center gap-2">
                    <Trophy className="w-3 h-3 text-blue-400" /> Business Lvl {businessData.level}
                  </p>
                  <span className="text-white/60 text-xs font-mono">
                    {businessData.xpInCurrentLevel}/{businessData.requiredForNext} tasks completed
                  </span>
                </div>
                <div className="h-3 bg-white/10 rounded-full overflow-hidden shadow-inner">
                  <div className="h-full bg-gradient-to-r from-blue-400 to-cyan-500 transition-all duration-500 ease-in-out" style={{ width: `${businessData.percentage}%` }}></div>
                </div>
              </div>
            </div>

            <h2 className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-4">Folders</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={() => setActiveFolder('personal')}
                className="group flex flex-col items-start p-6 bg-white/5 border border-white/10 rounded-3xl hover:bg-white/10 hover:border-pink-400/50 transition-all text-left"
              >
                <div className="w-12 h-12 rounded-full bg-pink-400/20 text-pink-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <User className="w-6 h-6" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-1">Personal</h3>
                <p className="text-white/40 text-sm">{activePersonalTasks} active tasks</p>
              </button>
              <button 
                onClick={() => setActiveFolder('business')}
                className="group flex flex-col items-start p-6 bg-white/5 border border-white/10 rounded-3xl hover:bg-white/10 hover:border-blue-400/50 transition-all text-left"
              >
                <div className="w-12 h-12 rounded-full bg-blue-400/20 text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Briefcase className="w-6 h-6" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-1">Business</h3>
                <p className="text-white/40 text-sm">{activeBusinessTasks} active tasks</p>
              </button>
            </div>
            
            <button
               onClick={() => setIsDeepFocusMode(true)}
               className="mt-4 w-full group flex items-center justify-between p-6 bg-cyan-950/30 border border-cyan-500/20 rounded-3xl hover:bg-cyan-900/40 hover:border-cyan-400/50 transition-all text-left"
            >
               <div className="flex items-center gap-4">
                 <div className="w-12 h-12 rounded-full bg-cyan-400/20 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-[0_0_15px_rgba(6,182,212,0.3)]">
                   <Activity className="w-6 h-6" />
                 </div>
                 <div>
                   <h3 className="text-white font-semibold text-lg mb-1">Deep Focus</h3>
                   <p className="text-white/40 text-sm">Pomodoro timer & urgent task focus</p>
                 </div>
               </div>
            </button>

            <div className="grid grid-cols-2 gap-4 mt-auto pt-8">
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex flex-col items-center justify-center text-center">
                <Flame className={`w-6 h-6 mb-2 ${appStats.currentStreak > 0 ? 'text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.5)]' : 'text-white/20'}`} />
                <span className="text-2xl font-bold text-white">{appStats.currentStreak}</span>
                <span className="text-white/50 text-[10px] uppercase tracking-widest mt-1">Day Streak</span>
              </div>
              
              <div className="bg-white/5 p-4 rounded-2xl border border-white/10 flex flex-col items-center justify-center text-center">
                <Activity className="w-6 h-6 mb-2 text-cyan-400" />
                <span className="text-2xl font-bold text-white">{weeklyRate}%</span>
                <span className="text-white/50 text-[10px] uppercase tracking-widest mt-1">Weekly Rate</span>
                <span className="text-white/30 text-[9px] mt-0.5">{weeklyCompleted}/{weeklyCreated} tasks</span>
              </div>
            </div>
          </div>
        ) : (
          // --- Folder Detail View ---
          <div className="flex-1 flex flex-col p-6 md:p-10 h-full min-h-0">
            <div className="flex items-center mb-6 shrink-0">
              <button 
                onClick={() => setActiveFolder(null)}
                className="flex items-center gap-2 text-white/40 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="text-sm font-medium">Back to Home</span>
              </button>
            </div>

            <div className="mb-8 shrink-0 flex items-center gap-4">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${activeFolder === 'business' ? 'bg-gradient-to-br from-blue-400 to-cyan-600 shadow-blue-500/20' : 'bg-gradient-to-br from-pink-400 to-rose-600 shadow-pink-500/20'}`}>
                {activeFolder === 'business' ? <Briefcase className="w-6 h-6 text-white" /> : <User className="w-6 h-6 text-white" />}
              </div>
              <h1 className="text-3xl font-bold text-white tracking-tight">
                {activeFolder === 'business' ? 'Business Tasks' : 'Personal Tasks'}
              </h1>
              {activeFolder === 'business' && (
                <div className="ml-auto flex items-center bg-white/5 rounded-xl p-1 border border-white/10">
                   <button 
                      onClick={() => setBusinessViewMode('list')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${businessViewMode === 'list' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/80'}`}
                   >
                     List
                   </button>
                   <button 
                      onClick={() => setBusinessViewMode('kanban')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${businessViewMode === 'kanban' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/80'}`}
                   >
                     Kanban
                   </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto pr-2 pb-6 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/20">
              
              {/* Add Goal Form */}
              <div className="mb-6 shrink-0">
                <form onSubmit={handleAddGoal} className="relative group">
                  <input
                    type="text"
                    value={newGoalText}
                    onChange={(e) => setNewGoalText(e.target.value)}
                    placeholder={`Create a new ${activeFolder} Goal...`}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-12 text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-purple-400/50 transition-all"
                  />
                  <Trophy className="absolute left-4 top-4.5 w-5 h-5 text-white/30 group-focus-within:text-purple-400 transition-colors pointer-events-none" />
                  <button
                    type="submit"
                    disabled={!newGoalText.trim()}
                    className="absolute right-3 top-3.5 p-1 text-white/30 hover:text-purple-400 disabled:opacity-50 disabled:hover:text-white/30 transition-colors"
                  >
                    <div className="w-7 h-7 flex items-center justify-center bg-white/10 rounded-lg">
                      <Plus className="w-4 h-4" />
                    </div>
                  </button>
                </form>
              </div>

              {/* Goals Accordion */}
              <div className="space-y-3 mb-8">
                {goals
                  .filter((g) => g.category === activeFolder)
                  .sort((a, b) => (a.completed === b.completed ? b.createdAt - a.createdAt : a.completed ? 1 : -1))
                  .map((goal) => {
                    const goalTasks = tasks.filter(t => t.goalId === goal.id);
                    const totalMicroTasks = goalTasks.length;
                    const completedMicroTasks = goalTasks.filter(t => t.completed).length;
                    const percentage = totalMicroTasks === 0 ? 0 : Math.round((completedMicroTasks / totalMicroTasks) * 100);

                    return (
                    <div key={goal.id} className={`bg-white/5 border rounded-2xl overflow-hidden transition-all ${goal.completed ? 'border-white/5 opacity-60' : 'border-white/10 hover:border-white/20'}`}>
                      <button 
                        onClick={() => setExpandedGoalId(expandedGoalId === goal.id ? null : goal.id)}
                        className="w-full flex items-center justify-between p-4 transition-colors"
                      >
                         <div className="flex items-center gap-3 flex-1 min-w-0">
                            <div className={`w-8 h-8 rounded-xl flex shrink-0 items-center justify-center ${goal.completed ? 'bg-yellow-400/20 text-yellow-400' : 'bg-purple-400/20 text-purple-400'}`}>
                              <Trophy className="w-4 h-4" />
                            </div>
                            <div className="flex items-center gap-2 truncate">
                              <span className={`text-sm font-medium truncate ${goal.completed ? 'text-white/50 line-through' : 'text-white'}`}>{goal.text}</span>
                              <span className={`text-[10px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded shrink-0 ${percentage === 100 ? 'text-green-400 bg-green-400/10' : 'text-white/40 bg-white/5'}`}>
                                {percentage}%
                              </span>
                              {!goal.completed && (
                                <span className="text-[9px] font-bold uppercase tracking-widest text-yellow-400 bg-yellow-400/10 px-1.5 py-0.5 rounded shrink-0">
                                  +10 Bonus
                                </span>
                              )}
                            </div>
                         </div>
                         {expandedGoalId === goal.id ? <ChevronUp className="w-5 h-5 text-white/40" /> : <ChevronDown className="w-5 h-5 text-white/40" />}
                      </button>
                      
                      {expandedGoalId === goal.id && (
                         <div className="p-4 pt-0 border-t border-white/5 bg-black/20">
                            {activeFolder === 'business' && businessViewMode === 'kanban' ? (
                               <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4 pb-2">
                                  {KANBAN_COLUMNS.map(col => {
                                      const colTasks = tasks.filter(t => t.goalId === goal.id && (t.status || (t.completed ? 'done' : 'todo')) === col.id).sort((a, b) => (a.completed === b.completed ? b.createdAt - a.createdAt : a.completed ? 1 : -1));
                                      return (
                                          <div 
                                             key={col.id} 
                                             className="bg-white/5 border border-white/10 rounded-xl p-3 min-h-[200px] flex flex-col gap-2"
                                             onDragOver={(e) => e.preventDefault()}
                                             onDrop={(e) => {
                                                 e.preventDefault();
                                                 const taskId = e.dataTransfer.getData('taskId');
                                                 setTaskStatus(taskId, col.id);
                                             }}
                                          >
                                             <h4 className="text-[10px] font-bold text-white/50 uppercase tracking-widest mb-1">{col.label}</h4>
                                             {colTasks.map(renderMicroTask)}
                                          </div>
                                      )
                                  })}
                               </div>
                            ) : (
                               <div className="space-y-2 mt-3 mb-3">
                                  {tasks.filter(t => t.goalId === goal.id).sort((a, b) => (a.completed === b.completed ? b.createdAt - a.createdAt : a.completed ? 1 : -1)).map(renderMicroTask)}
                               </div>
                            )}
                            
                            <form onSubmit={(e) => handleAddMicroTask(e, goal.id)} className={`relative group flex gap-2 ${activeFolder === 'business' && businessViewMode === 'kanban' ? 'mt-4' : ''}`}>
                               <div className="relative flex-1">
                                 <input
                                   type="text"
                                   value={microTaskTexts[goal.id] || ''}
                                   onChange={(e) => setMicroTaskTexts(p => ({ ...p, [goal.id]: e.target.value }))}
                                   placeholder="Add a micro-task..."
                                   className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-xs text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition-all"
                                 />
                                 <Plus className="absolute left-3 top-3 w-4 h-4 text-white/30 group-focus-within:text-cyan-400" />
                               </div>
                               <input
                                 type="datetime-local"
                                 value={microTaskDueDates[goal.id] || ''}
                                 onChange={(e) => setMicroTaskDueDates(p => ({ ...p, [goal.id]: e.target.value }))}
                                 className="bg-white/5 border border-white/10 rounded-xl py-3 px-3 text-xs text-white focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition-all"
                               />
                               <button type="submit" className="hidden" />
                            </form>
                         </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Loose Tasks Divider */}
              <div className="flex items-center gap-3 mb-4">
                 <div className="h-px bg-white/10 flex-1"></div>
                 <span className="text-[10px] text-white/30 uppercase tracking-widest">Other Tasks</span>
                 <div className="h-px bg-white/10 flex-1"></div>
              </div>

              {/* Add Loose Task Form */}
              <div className="mb-4 shrink-0">
                <form onSubmit={handleAddTask} className="relative group flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={newTaskText}
                      onChange={(e) => setNewTaskText(e.target.value)}
                      placeholder={`Add a loose task...`}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition-all"
                    />
                    <Plus className="absolute left-3 top-3.5 w-4 h-4 text-white/30 group-focus-within:text-cyan-400 transition-colors pointer-events-none" />
                  </div>
                  <input
                    type="datetime-local"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-2xl py-3 px-4 text-sm text-white focus:outline-none focus:ring-1 focus:ring-cyan-400/50 transition-all"
                  />
                  <button type="submit" className="hidden" />
                </form>
              </div>

              <div className="space-y-3">
                {folderTasks.filter(t => !t.goalId).length === 0 ? (
                  <div className="text-center py-6">
                    <p className="text-white/30 text-xs">No loose tasks.</p>
                  </div>
                ) : (
                  folderTasks.filter(t => !t.goalId).map((task) => (
                    <div
                      key={task.id}
                      className={`flex items-center gap-4 bg-white/5 p-4 rounded-2xl border transition-all group ${
                        task.completed ? 'border-white/5 opacity-50' : 'border-white/5 hover:border-white/20'
                      }`}
                    >
                      <div
                        onClick={() => toggleTask(task.id)}
                        className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                          task.completed ? 'bg-cyan-400' : 'border-2 border-cyan-400/50 hover:bg-cyan-400/20'
                        }`}
                      >
                        {task.completed ? (
                          <Check className="w-4 h-4 text-[#0f172a]" strokeWidth="3" />
                        ) : (
                          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        )}
                      </div>
                      {editingTaskId === task.id ? (
                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <input
                            type="text"
                            value={editingTaskText}
                            onChange={(e) => setEditingTaskText(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') saveEditingTask(task.id); if (e.key === 'Escape') cancelEditingTask(); }}
                            className="w-full bg-black/20 border border-white/20 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                            autoFocus
                          />
                          <input
                            type="datetime-local"
                            value={editingTaskDueDate}
                            onChange={(e) => setEditingTaskDueDate(e.target.value)}
                            className="bg-black/20 border border-white/20 rounded-lg py-2 px-3 text-sm text-white focus:outline-none focus:border-cyan-400"
                          />
                          <button onClick={() => saveEditingTask(task.id)} className="p-2 text-green-400 hover:bg-white/10 rounded-lg transition-colors">
                            <Check className="w-5 h-5" />
                          </button>
                          <button onClick={cancelEditingTask} className="p-2 text-red-400 hover:bg-white/10 rounded-lg transition-colors">
                            <X className="w-5 h-5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex-1 min-w-0">
                          <p
                            className={`text-white text-sm font-medium truncate ${
                              task.completed ? 'line-through' : ''
                            }`}
                          >
                            {task.text}
                          </p>
                          <div className="flex items-center gap-3 mt-0.5">
                            <p className="text-white/30 text-[11px]">
                              {task.completed
                                ? 'Completed'
                                : `Added ${new Date(task.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                            </p>
                            {task.dueDate && !task.completed && (
                              <p className={`text-[11px] ${formatTimeLeft(task.dueDate)?.className}`}>
                                {formatTimeLeft(task.dueDate)?.text}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                      {editingTaskId !== task.id && (
                        <button
                          onClick={() => startEditingTask(task.id, task.text, task.dueDate)}
                          className={`shrink-0 p-2 text-white/20 hover:text-cyan-400 transition-all ${
                            task.completed ? 'hidden' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                          }`}
                          aria-label="Edit task"
                        >
                          <Pencil className="h-5 w-5" />
                        </button>
                      )}
                      <button
                        onClick={() => deleteTask(task.id)}
                        className={`shrink-0 p-2 text-white/20 hover:text-red-400 transition-all ${
                          task.completed ? '' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                        aria-label="Delete task"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {frictionPrompt && (
          <div className="fixed inset-0 bg-[#050505]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-[#0f172a] border border-white/10 rounded-3xl p-6 w-full max-w-sm shadow-2xl">
              <h3 className="text-xl font-bold text-white mb-2">Task Overdue</h3>
              <p className="text-sm text-white/50 mb-6">Before proceeding, please log a reason why this task missed its deadline.</p>
              
              <div className="space-y-4">
                <select 
                  value={frictionReason}
                  onChange={(e) => setFrictionReason(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white text-sm focus:outline-none focus:ring-1 focus:ring-cyan-400"
                >
                  <option value="" disabled className="bg-[#0f172a]">Select a reason...</option>
                  <option value="Underestimated time" className="bg-[#0f172a]">Underestimated time</option>
                  <option value="Blocked by dependency" className="bg-[#0f172a]">Blocked by dependency</option>
                  <option value="Forgot" className="bg-[#0f172a]">Forgot</option>
                  <option value="Changed priority" className="bg-[#0f172a]">Changed priority</option>
                  <option value="Other" className="bg-[#0f172a]">Other</option>
                </select>

                <div className="flex items-center gap-3 pt-2">
                  <button 
                    onClick={cancelFrictionLog}
                    className="flex-1 py-3 px-4 rounded-xl text-white/50 hover:text-white hover:bg-white/5 transition-colors text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={submitFrictionLog}
                    disabled={!frictionReason}
                    className="flex-1 py-3 px-4 rounded-xl bg-cyan-500 text-[#050505] hover:bg-cyan-400 transition-colors text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Proceed
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
