import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Menu, Filter, Smartphone, CheckCircle2, Circle, Trash2, ChevronDown, ChevronUp, CalendarClock, AlertCircle } from 'lucide-react';
import { Task, Priority, FilterType, SubTask } from './types';
import { saveTasks, loadTasks } from './services/storageService';
import TaskModal from './components/TaskModal';
import MobileGuide from './components/MobileGuide';
import { v4 as uuidv4 } from 'uuid';

const App: React.FC = () => {
  // State
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
  const [isMobileGuideOpen, setIsMobileGuideOpen] = useState(false);
  
  // Load tasks on mount
  useEffect(() => {
    const loaded = loadTasks();
    setTasks(loaded);
  }, []);

  // Save tasks on change
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // Derived state
  const filteredTasks = useMemo(() => {
    let result = tasks;

    // Filter by Status
    if (filter === 'active') result = result.filter(t => !t.completed);
    if (filter === 'completed') result = result.filter(t => t.completed);

    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(q) || 
        t.description?.toLowerCase().includes(q) ||
        t.subtasks.some(st => st.title.toLowerCase().includes(q))
      );
    }
    
    // Sort: High priority first, then by creation date (newest first)
    return result.sort((a, b) => {
        const priorityOrder = { [Priority.HIGH]: 3, [Priority.MEDIUM]: 2, [Priority.LOW]: 1 };
        if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
            return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
        return b.createdAt - a.createdAt;
    });
  }, [tasks, filter, searchQuery]);

  // Handlers
  const handleAddTask = (taskData: any) => {
    const newTask: Task = {
      id: uuidv4(),
      createdAt: Date.now(),
      completed: false,
      tags: [],
      subtasks: taskData.subtasks ? taskData.subtasks.map((st: string) => ({
          id: uuidv4(),
          title: st,
          completed: false
      })) : [],
      ...taskData
    };
    setTasks(prev => [newTask, ...prev]);
  };

  const handleUpdateTask = (taskData: any) => {
    if (!editingTask) return;
    
    // Preserve existing subtask states if titles match, roughly
    const mergedSubtasks = (taskData.subtasks || []).map((stTitle: string) => {
        const existing = editingTask.subtasks.find(s => s.title === stTitle);
        return existing || { id: uuidv4(), title: stTitle, completed: false };
    });

    setTasks(prev => prev.map(t => t.id === editingTask.id ? { ...t, ...taskData, subtasks: mergedSubtasks } : t));
    setEditingTask(undefined);
  };

  const toggleTaskCompletion = (taskId: string) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, completed: !t.completed } : t));
  };
  
  const toggleSubtaskCompletion = (taskId: string, subtaskId: string) => {
      setTasks(prev => prev.map(task => {
          if (task.id !== taskId) return task;
          const updatedSubtasks = task.subtasks.map(st => 
              st.id === subtaskId ? { ...st, completed: !st.completed } : st
          );
          // Auto-complete parent if all subtasks are done (optional UX choice, sticking to manual for now)
          return { ...task, subtasks: updatedSubtasks };
      }));
  };

  const deleteTask = (taskId: string) => {
    if (window.confirm("Delete this task?")) {
        setTasks(prev => prev.filter(t => t.id !== taskId));
    }
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  // UI Components helpers
  const getPriorityColor = (p: Priority) => {
    switch(p) {
      case Priority.HIGH: return 'bg-red-100 text-red-700 border-red-200';
      case Priority.MEDIUM: return 'bg-amber-100 text-amber-700 border-amber-200';
      case Priority.LOW: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-slate-50 relative">
      
      {/* App Bar */}
      <header className="bg-indigo-600 text-white px-4 pt-4 pb-16 shadow-lg rounded-b-[2.5rem] relative z-10 shrink-0">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-indigo-500 rounded-xl">
                 <CheckCircle2 className="w-6 h-6 text-white" />
             </div>
             <div>
                 <h1 className="text-2xl font-bold tracking-tight">DroidDo</h1>
                 <p className="text-indigo-200 text-xs">Offline & AI Powered</p>
             </div>
          </div>
          <button 
            onClick={() => setIsMobileGuideOpen(true)}
            className="p-2 bg-indigo-500 rounded-full hover:bg-indigo-400 transition-colors"
            title="Export to App"
          >
            <Smartphone className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar (Floating effect) */}
        <div className="absolute -bottom-6 left-4 right-4 h-12 bg-white rounded-full shadow-xl flex items-center px-4 border border-slate-100">
            <Search className="w-5 h-5 text-slate-400 mr-3" />
            <input 
                type="text" 
                placeholder="Search tasks..." 
                className="flex-1 bg-transparent focus:outline-none text-slate-700 placeholder-slate-400"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="p-1">
                    <Filter className="w-4 h-4 text-slate-400" />
                </button>
            )}
        </div>
      </header>

      {/* Filter Tabs */}
      <div className="mt-10 px-4 flex gap-2 overflow-x-auto no-scrollbar shrink-0 pb-2">
         {(['all', 'active', 'completed'] as FilterType[]).map(f => (
             <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-5 py-2 rounded-full text-sm font-semibold capitalize transition-all whitespace-nowrap ${
                    filter === f 
                    ? 'bg-slate-900 text-white shadow-md' 
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
             >
                 {f}
             </button>
         ))}
      </div>

      {/* Task List */}
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-24 space-y-4 no-scrollbar">
        {filteredTasks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 opacity-70">
                <div className="w-24 h-24 bg-slate-200 rounded-full flex items-center justify-center">
                    <CalendarClock className="w-10 h-10 text-slate-400" />
                </div>
                <p>No tasks found.</p>
            </div>
        ) : (
            filteredTasks.map(task => (
                <TaskCard 
                    key={task.id} 
                    task={task} 
                    onToggle={() => toggleTaskCompletion(task.id)}
                    onDelete={() => deleteTask(task.id)}
                    onEdit={() => openEdit(task)}
                    onToggleSubtask={(stId) => toggleSubtaskCompletion(task.id, stId)}
                    priorityColor={getPriorityColor(task.priority)}
                />
            ))
        )}
      </main>

      {/* Floating Action Button */}
      <button
        onClick={() => {
            setEditingTask(undefined);
            setIsModalOpen(true);
        }}
        className="fixed bottom-6 right-6 w-16 h-16 bg-indigo-600 text-white rounded-2xl shadow-indigo-400/40 shadow-2xl flex items-center justify-center hover:bg-indigo-700 active:scale-90 transition-all z-30"
      >
        <Plus className="w-8 h-8" />
      </button>

      {/* Modals */}
      <TaskModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onSave={editingTask ? handleUpdateTask : handleAddTask}
        initialData={editingTask}
      />
      
      {isMobileGuideOpen && <MobileGuide onClose={() => setIsMobileGuideOpen(false)} />}

    </div>
  );
};

// Sub-component for individual Task Item to keep App.tsx cleaner
const TaskCard: React.FC<{
    task: Task;
    onToggle: () => void;
    onDelete: () => void;
    onEdit: () => void;
    onToggleSubtask: (id: string) => void;
    priorityColor: string;
}> = ({ task, onToggle, onDelete, onEdit, onToggleSubtask, priorityColor }) => {
    const [expanded, setExpanded] = useState(false);
    const completedSubtasks = task.subtasks.filter(s => s.completed).length;
    const totalSubtasks = task.subtasks.length;
    const progress = totalSubtasks > 0 ? (completedSubtasks / totalSubtasks) * 100 : 0;

    return (
        <div className={`bg-white rounded-2xl p-4 shadow-sm border border-slate-100 transition-all ${task.completed ? 'opacity-60 bg-slate-50' : ''}`}>
            <div className="flex items-start gap-3">
                <button onClick={onToggle} className="mt-1 shrink-0">
                    {task.completed ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-500 fill-emerald-50" />
                    ) : (
                        <Circle className="w-6 h-6 text-slate-300 hover:text-indigo-500 transition-colors" />
                    )}
                </button>
                
                <div className="flex-1 min-w-0" onClick={onEdit}>
                    <div className="flex justify-between items-start mb-1">
                         <h3 className={`font-semibold text-lg leading-tight truncate pr-2 ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {task.title}
                        </h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide shrink-0 ${priorityColor}`}>
                            {task.priority}
                        </span>
                    </div>
                    
                    {task.description && (
                        <p className="text-slate-500 text-sm line-clamp-2 mb-2">{task.description}</p>
                    )}

                    <div className="flex items-center gap-3 mt-2">
                        {task.dueDate && (
                            <div className="flex items-center text-xs text-slate-400">
                                <CalendarClock className="w-3 h-3 mr-1" />
                                {task.dueDate}
                            </div>
                        )}
                        {totalSubtasks > 0 && (
                            <div className="flex items-center gap-2 flex-1">
                                <div className="h-1.5 flex-1 bg-slate-100 rounded-full overflow-hidden max-w-[100px]">
                                    <div 
                                        className="h-full bg-indigo-500 transition-all duration-500" 
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                                <span className="text-[10px] text-slate-400 font-medium">{completedSubtasks}/{totalSubtasks}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Actions Footer */}
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-50">
                 {totalSubtasks > 0 ? (
                    <button 
                        onClick={() => setExpanded(!expanded)}
                        className="text-xs font-semibold text-indigo-600 flex items-center gap-1 hover:bg-indigo-50 px-2 py-1 rounded-lg transition-colors"
                    >
                        {expanded ? 'Hide Steps' : 'Show Steps'}
                        {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                 ) : <div />}

                 <button onClick={(e) => { e.stopPropagation(); onDelete(); }} className="text-slate-400 hover:text-red-500 p-1">
                     <Trash2 className="w-4 h-4" />
                 </button>
            </div>

            {/* Subtasks Expansion */}
            {expanded && totalSubtasks > 0 && (
                <div className="mt-3 bg-slate-50 rounded-xl p-2 space-y-1 animate-in fade-in zoom-in-95 duration-200">
                    {task.subtasks.map(st => (
                        <div 
                            key={st.id} 
                            onClick={() => onToggleSubtask(st.id)}
                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-white cursor-pointer transition-colors"
                        >
                            <div className={`w-4 h-4 rounded border flex items-center justify-center ${st.completed ? 'bg-indigo-500 border-indigo-500' : 'border-slate-300 bg-white'}`}>
                                {st.completed && <CheckCircle2 className="w-3 h-3 text-white" />}
                            </div>
                            <span className={`text-sm ${st.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                                {st.title}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default App;