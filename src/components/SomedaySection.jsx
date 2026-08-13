import React, { useState } from 'react';

function SomedaySection({ tasks, onAddTask, onToggleTask, onDeleteTask }) {
  const [isAdding, setIsAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [transitioningId, setTransitioningId] = useState(null);

  const handleAnimatedToggle = (task) => {
    // If we're hiding completed tasks, marking an active task as done should animate its removal
    if (!showAll && !task.completed) {
      setTransitioningId(task.id);
      setTimeout(() => {
        onToggleTask(task.id);
        setTransitioningId(null);
      }, 300);
    } else {
      onToggleTask(task.id);
    }
  };

  const handleAnimatedDelete = (id) => {
    setDeletingId(id);
    setTimeout(() => {
      onDeleteTask(id);
      setDeletingId(null);
    }, 300); // 300ms matches Tailwind's duration-300
  };

  const handleSaveNew = () => {
    if (newText.trim()) {
      onAddTask(newText);
      setNewText("");
    }
    setIsAdding(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSaveNew();
    } else if (e.key === 'Escape') {
      setIsAdding(false);
      setNewText("");
    }
  };

  // Filter tasks: if not showAll, only show active tasks + recently completed (e.g. limit to 8 max or show all)
  const displayedTasks = showAll ? tasks : tasks.filter(t => !t.completed);

  return (
    <div className="px-container-margin pt-stack-md border-t border-border-hairline bg-surface-container-low flex-shrink-0 pb-24 md:pb-stack-lg">
      <div className="flex items-center justify-between mb-stack-sm">
        <h2 className="font-headline-sm text-headline-sm text-ink flex items-center gap-2 select-none">
          <span className="material-symbols-outlined text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 0" }}>
            inbox
          </span>
          Someday / Maybe
        </h2>
        {tasks.length > 0 && (
          <button
            onClick={() => setShowAll(prev => !prev)}
            className="font-label-md text-label-md text-primary hover:text-primary-fixed-dim transition-colors uppercase tracking-widest select-none"
          >
            {showAll ? "Hide Completed" : "View All"}
          </button>
        )}
      </div>

      <div key={showAll} className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-gutter pb-stack-lg animate-fade-in">
        {displayedTasks.map((task) => (
          <div
            key={task.id}
            className={`bg-surface-container-lowest p-unit rounded-lg border border-border-hairline hover:shadow-sm transition-all duration-300 ease-in-out group flex items-start justify-between gap-2 ${
              deletingId === task.id || transitioningId === task.id ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'
            }`}
          >
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <div
                onClick={() => handleAnimatedToggle(task)}
                className={`mt-1.5 w-3.5 h-3.5 flex-shrink-0 rounded border border-border-hairline flex items-center justify-center transition-all cursor-pointer ${
                  task.completed ? 'bg-primary border-primary text-white' : 'bg-transparent hover:bg-surface-container'
                }`}
              >
                {task.completed && (
                  <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <span
                onClick={() => handleAnimatedToggle(task)}
                className={`font-body-sm text-body-sm text-on-surface-variant group-hover:text-ink transition-colors leading-tight line-clamp-2 pt-0.5 cursor-pointer ${
                  task.completed ? 'line-through opacity-50' : ''
                }`}
              >
                {task.text}
              </span>
            </div>
            <button
              onClick={() => handleAnimatedDelete(task.id)}
              className="opacity-0 group-hover:opacity-100 text-on-surface-variant hover:text-error transition-all p-0.5 select-none focus:opacity-100"
              title="Delete task"
            >
              <span className="material-symbols-outlined text-sm">delete</span>
            </button>
          </div>
        ))}

        {/* Inline Adding Card */}
        {isAdding ? (
          <div className="bg-surface-container-lowest p-unit rounded-lg border border-primary/40 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-sm">add</span>
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              onBlur={handleSaveNew}
              onKeyDown={handleKeyDown}
              placeholder="Type idea..."
              autoFocus
              className="font-body-sm text-body-sm text-ink placeholder:text-on-surface-variant/30 bg-transparent border-none p-0 focus:ring-0 flex-1 outline-none h-5"
            />
          </div>
        ) : (
          <div
            onClick={() => setIsAdding(true)}
            className="bg-surface-container-lowest/50 p-unit rounded-lg border border-dashed border-border-hairline hover:border-dusty-blue/50 transition-colors group flex items-center gap-2 cursor-pointer select-none"
          >
            <span className="material-symbols-outlined text-on-surface-variant/50 group-hover:text-dusty-blue/80 text-sm">
              add
            </span>
            <span className="font-body-sm text-body-sm text-on-surface-variant/50 group-hover:text-dusty-blue/80 transition-colors">
              Add new idea...
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default SomedaySection;
