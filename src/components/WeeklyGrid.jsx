import React, { useState, useEffect, useRef } from 'react';
import { getDaysOfWeek, formatDateKey } from '../utils/dateUtils';

// Custom Checkbox
const CustomCheckbox = ({ checked, onChange, size = "md", color = "primary" }) => {
  const isLarge = size === "lg";
  const bgCheckedClass = color === "primary" ? "bg-primary border-primary" : "bg-dusty-blue border-dusty-blue";
  
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`mt-0.5 flex-shrink-0 flex items-center justify-center rounded border border-border-hairline transition-all shadow-sm cursor-pointer select-none ${
        isLarge ? 'w-4 h-4' : 'w-3.5 h-3.5'
      } ${
        checked
          ? `${bgCheckedClass} text-white`
          : 'bg-transparent hover:bg-surface-container'
      }`}
    >
      {checked && (
        <svg
          className={isLarge ? 'w-3 h-3' : 'w-2.5 h-2.5'}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth="3.5"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
    </div>
  );
};

// Inline Editable Text
const EditableTaskText = ({ text, isCompleted, onSave, placeholder = "Empty slot", size = "md" }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(text);

  useEffect(() => {
    setValue(text);
  }, [text]);

  const handleBlur = () => {
    setIsEditing(false);
    onSave(value);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      setIsEditing(false);
      onSave(value);
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setValue(text);
    }
  };

  if (isEditing) {
    return (
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoFocus
        className={`bg-transparent border-b border-dusty-blue/50 focus:outline-none w-full p-0 leading-tight ${
          size === 'lg' ? 'font-headline-sm text-headline-sm text-ink font-semibold' : 'font-body-sm text-body-sm text-on-surface-variant'
        }`}
      />
    );
  }

  const isPlaceholder = !text.trim();
  const textClass = size === 'lg' 
    ? 'font-headline-sm text-headline-sm font-semibold text-ink leading-tight flex-1 line-clamp-2' 
    : 'font-body-sm text-body-sm text-on-surface-variant group-hover/task:text-ink transition-colors leading-tight line-clamp-2';

  return (
    <span
      onClick={() => setIsEditing(true)}
      className={`${textClass} ${isCompleted ? 'line-through opacity-50' : ''} ${
        isPlaceholder ? 'italic opacity-30 hover:opacity-60 cursor-text' : 'cursor-text hover:underline decoration-dashed decoration-on-surface-variant/30'
      }`}
    >
      {text || placeholder}
    </span>
  );
};

function WeeklyGrid({
  currentDate,
  weekData,
  onUpdateMajorFocusText,
  onToggleMajorFocus,
  onUpdateKeyTaskText,
  onToggleKeyTask,
  onUpdateMinorTask
}) {
  const days = getDaysOfWeek(currentDate);
  const scrollContainerRef = useRef(null);
  const activeDayRef = useRef(null);

  // Check if a specific date is today
  const isToday = (dayDate) => {
    const today = new Date();
    return dayDate.getDate() === today.getDate() &&
           dayDate.getMonth() === today.getMonth() &&
           dayDate.getFullYear() === today.getFullYear();
  };

  useEffect(() => {
    if (activeDayRef.current && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const activeEl = activeDayRef.current;
      const scrollLeft = activeEl.offsetLeft - (container.clientWidth / 2) + (activeEl.clientWidth / 2);
      
      // Delay slightly to ensure layout is calculated
      setTimeout(() => {
        container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
      }, 300); // Increased delay slightly to allow for full paint on mobile
    }
  }, [currentDate, weekData]);

  return (
    <div ref={scrollContainerRef} className="flex-1 overflow-x-auto px-container-margin pb-stack-lg snap-x snap-mandatory no-scrollbar">
      {/* Main Grid Wrapper */}
      <div className="flex min-w-max md:min-w-0 md:grid md:grid-cols-7 gap-px bg-surface-dim rounded-xl overflow-hidden ring-1 ring-border-hairline">
        {days.map((dayDate, dayIndex) => {
          const dayName = dayDate.toLocaleString('en-US', { weekday: 'short' });
          const dayNum = dayDate.getDate();
          const dayData = weekData[dayIndex] || {
            majorFocus: { text: "", completed: false },
            keyTasks: [{ text: "", completed: false }, { text: "", completed: false }, { text: "", completed: false }],
            minorTasks: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }, { text: "" }]
          };

          const activeDay = isToday(dayDate);

          return (
            <div
              key={dayIndex}
              ref={activeDay ? activeDayRef : null}
              className={`w-[85vw] md:w-auto flex-shrink-0 snap-center flex flex-col h-full group transition-all duration-300 ${
                activeDay ? 'bg-surface-container-lowest border-t-2 border-t-primary shadow-[0_4px_12px_rgba(28,28,26,0.06)] relative z-10' : 'bg-surface-container/60 border-t border-t-transparent opacity-80 hover:opacity-100'
              }`}
            >
              {/* Day Header */}
              <div className={`p-unit pb-2 border-b border-border-hairline bg-transparent flex justify-between items-center relative`}>
                <span className={`font-label-md text-label-md uppercase tracking-widest ${
                  activeDay ? 'text-primary font-bold opacity-100' : 'text-on-surface-variant opacity-70'
                }`}>
                  {dayName}
                </span>
                <span className={`font-body-sm ${
                  activeDay ? 'text-primary font-bold text-lg' : 'text-on-surface-variant'
                }`}>
                  {dayNum}
                </span>

              </div>

              {/* Day Tasks Container */}
              <div className="flex flex-col flex-1">
                
                {/* Major Focus */}
                <div className={`p-unit border-b border-border-hairline ${activeDay ? 'bg-primary/10' : 'bg-primary/5'}`}>
                  <div className="font-label-sm text-label-sm text-on-surface-variant/70 mb-1 pl-1 select-none">
                    Major Focus
                  </div>
                  <div className="flex items-start gap-2 group/task p-1 rounded hover:bg-surface transition-colors">
                    <CustomCheckbox
                      checked={dayData.majorFocus.completed}
                      onChange={() => onToggleMajorFocus(dayIndex)}
                      size="lg"
                      color="primary"
                    />
                    <EditableTaskText
                      text={dayData.majorFocus.text}
                      isCompleted={dayData.majorFocus.completed}
                      onSave={(text) => onUpdateMajorFocusText(dayIndex, text)}
                      placeholder={dayIndex === 2 ? "Focus block" : dayIndex === 5 ? "Rest & Recharge" : dayIndex === 6 ? "Plan next week" : "Add major focus..."}
                      size="lg"
                    />
                  </div>
                </div>

                {/* Key Tasks */}
                <div className="p-unit border-b border-border-hairline flex-1">
                  <div className="font-label-sm text-label-sm text-on-surface-variant/70 mb-1 pl-1 select-none">
                    Key Tasks
                  </div>
                  <div className="flex flex-col gap-1">
                    {dayData.keyTasks.map((task, taskIndex) => (
                      <div
                        key={taskIndex}
                        className={`flex items-start gap-2 group/task p-1 rounded hover:bg-surface transition-colors ${
                          !task.text.trim() ? 'opacity-50' : ''
                        }`}
                      >
                        <CustomCheckbox
                          checked={task.completed}
                          onChange={() => onToggleKeyTask(dayIndex, taskIndex)}
                          size="md"
                          color="dusty-blue"
                        />
                        <EditableTaskText
                          text={task.text}
                          isCompleted={task.completed}
                          onSave={(text) => onUpdateKeyTaskText(dayIndex, taskIndex, text)}
                          placeholder="Empty slot"
                          size="md"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Minor Tasks */}
                <div className="p-unit flex-1 bg-surface-bright/40">
                  <div className="font-label-sm text-label-sm text-on-surface-variant/70 mb-1 pl-1 select-none">
                    Minor Tasks
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {dayData.minorTasks.map((task, taskIndex) => (
                      <label
                        key={taskIndex}
                        className="flex items-center gap-2 group/task cursor-pointer p-1 rounded hover:bg-surface-container transition-colors"
                      >
                        <div className="w-1 h-1 rounded-full bg-border-hairline group-hover/task:bg-dusty-blue/50 transition-colors flex-shrink-0" />
                        <input
                          type="text"
                          value={task.text}
                          onChange={(e) => onUpdateMinorTask(dayIndex, taskIndex, e.target.value)}
                          placeholder="Add minor task..."
                          className="font-body-sm text-body-sm text-on-surface-variant placeholder:text-on-surface-variant/30 bg-transparent border-none p-0 focus:ring-0 flex-1 h-5 outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WeeklyGrid;
