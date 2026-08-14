import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

const generateUUID = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const TimeBlockView = ({ blocks = [], setBlocks, timeZone }) => {
  // 06:00 to 23:00 -> 17 hours
  const startHour = 6;
  const endHour = 23;
  const hourHeight = 160; // px
  const totalHours = endHour - startHour;

  const hours = Array.from({ length: totalHours + 1 }, (_, i) => startHour + i);

  // Live system time based on timezone
  const getZonedTime = (tz) => {
    const d = new Date();
    if (!tz) return { h: d.getHours(), m: d.getMinutes() };
    try {
      const timeStr = d.toLocaleTimeString('en-US', { timeZone: tz, hour12: false, hour: '2-digit', minute: '2-digit' });
      const [hStr, mStr] = timeStr.split(':');
      let h = parseInt(hStr, 10);
      const m = parseInt(mStr, 10);
      if (h === 24) h = 0;
      return { h, m };
    } catch (e) {
      return { h: d.getHours(), m: d.getMinutes() };
    }
  };

  const [currentTime, setCurrentTime] = useState(getZonedTime(timeZone));

  useEffect(() => {
    setCurrentTime(getZonedTime(timeZone));
    const timer = setInterval(() => {
      setCurrentTime(getZonedTime(timeZone));
    }, 60000); // update every minute
    return () => clearInterval(timer);
  }, [timeZone]);

  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const lastTapRef = useRef({});
  const scrollRef = useRef(null);
  const isInlineClosingRef = useRef(false);
  const isSavingRef = useRef(false);

  useEffect(() => {
    // Auto-center scroll on current time when component mounts
    if (scrollRef.current) {
      const { h, m } = getZonedTime(timeZone);

      // Only auto-scroll if current time is within our grid boundaries (roughly)
      const adjustedH = Math.max(startHour, Math.min(h, endHour));
      const topPos = ((adjustedH - startHour) + m / 60) * hourHeight;
      const clientHeight = scrollRef.current.clientHeight;

      scrollRef.current.scrollTop = Math.max(0, topPos - clientHeight / 2);
    }
  }, []);

  const [isAdding, setIsAdding] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState(null);
  const [newTask, setNewTask] = useState({ title: '', startH: 8, startM: 0, endH: 9, endM: 0 });
  const [inlineAdding, setInlineAdding] = useState({ active: false, isClosing: false, startH: 6, startM: 0, title: '' });

  // Drag & Resize State
  const [dragState, setDragState] = useState({
    active: false,
    blockId: null,
    startY: 0,
    initialStartH: 0,
    initialStartM: 0,
    initialEndH: 0,
    initialEndM: 0,
    hasMoved: false
  });

  const [resizeState, setResizeState] = useState({
    active: false,
    blockId: null,
    startY: 0,
    initialEndH: 0,
    initialEndM: 0
  });

  useEffect(() => {
    const handlePointerMove = (e) => {
      if (dragState.active) {
        const deltaY = e.clientY - dragState.startY;

        // Threshold for drag vs click
        if (!dragState.hasMoved && Math.abs(deltaY) < 3) return;
        if (!dragState.hasMoved) setDragState(prev => ({ ...prev, hasMoved: true }));

        const deltaHours = deltaY / hourHeight;
        const deltaMinutes = Math.round((deltaHours * 60) / 15) * 15;

        let newStartM = dragState.initialStartM + deltaMinutes;
        let newStartH = dragState.initialStartH + Math.floor(newStartM / 60);
        newStartM = ((newStartM % 60) + 60) % 60;

        // Clamp top
        if (newStartH < startHour) {
          newStartH = startHour;
          newStartM = 0;
        }

        const durationH = dragState.initialEndH - dragState.initialStartH;
        const durationM = dragState.initialEndM - dragState.initialStartM;

        let newEndM = newStartM + durationM;
        let newEndH = newStartH + durationH + Math.floor(newEndM / 60);
        newEndM = ((newEndM % 60) + 60) % 60;

        // Clamp bottom
        if (newEndH > endHour || (newEndH === endHour && newEndM > 0)) {
          newEndH = endHour;
          newEndM = 0;
          // Re-calculate start to preserve duration
          let startM = newEndM - durationM;
          let startH = newEndH - durationH + Math.floor(startM / 60);
          startM = ((startM % 60) + 60) % 60;
          newStartH = startH;
          newStartM = startM;
        }

        setBlocks(prev => prev.map(b => b.id === dragState.blockId ? {
          ...b, startH: newStartH, startM: newStartM, endH: newEndH, endM: newEndM
        } : b), true);

      } else if (resizeState.active) {
        const deltaY = e.clientY - resizeState.startY;
        const deltaHours = deltaY / hourHeight;
        const deltaMinutes = Math.round((deltaHours * 60) / 15) * 15;

        let newEndM = resizeState.initialEndM + deltaMinutes;
        let newEndH = resizeState.initialEndH + Math.floor(newEndM / 60);
        newEndM = ((newEndM % 60) + 60) % 60;

        const block = blocks.find(b => b.id === resizeState.blockId);
        if (!block) return;

        // Enforce minimum 15 minute duration
        const startTotal = block.startH * 60 + block.startM;
        const endTotal = newEndH * 60 + newEndM;

        if (endTotal - startTotal < 15) {
          newEndH = block.startH;
          newEndM = block.startM + 15;
          if (newEndM >= 60) {
            newEndH += 1;
            newEndM -= 60;
          }
        }

        // Clamp bottom
        if (newEndH > endHour || (newEndH === endHour && newEndM > 0)) {
          newEndH = endHour;
          newEndM = 0;
        }

        setBlocks(prev => prev.map(b => b.id === resizeState.blockId ? {
          ...b, endH: newEndH, endM: newEndM
        } : b), true);
      }
    };

    const handlePointerUp = (e) => {
      if (dragState.active) {
        if (!dragState.hasMoved) {
          const block = blocks.find(b => b.id === dragState.blockId);
          if (block) handleOpenEdit(block);
        } else {
          setBlocks(prev => [...prev], false);
        }
        setDragState(prev => ({ ...prev, active: false, blockId: null }));
      }
      if (resizeState.active) {
        setBlocks(prev => [...prev], false);
        setResizeState(prev => ({ ...prev, active: false, blockId: null }));
      }
    };

    if (dragState.active || resizeState.active) {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, resizeState, blocks, setBlocks]);


  const handleGridClick = (e) => {
    e.preventDefault();
    if (isMobile) return;
    if (dragState.active || resizeState.active) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;

    const totalHoursClicked = offsetY / hourHeight;
    const clickedH = startHour + Math.floor(totalHoursClicked);
    const clickedM = (totalHoursClicked % 1) >= 0.5 ? 30 : 0;

    setInlineAdding({ active: true, isClosing: false, startH: clickedH, startM: clickedM, title: '' });
  };

  const handleInlineCancel = () => {
    if (isInlineClosingRef.current) return;
    isInlineClosingRef.current = true;
    setInlineAdding(prev => ({ ...prev, isClosing: true }));
    setTimeout(() => {
      setInlineAdding({ active: false, isClosing: false, startH: 6, startM: 0, title: '' });
      isInlineClosingRef.current = false;
    }, 200);
  };

  const handleInlineSave = () => {
    if (isInlineClosingRef.current) return;
    if (inlineAdding.title.trim()) {
      let endH = inlineAdding.startH + 1;
      let endM = inlineAdding.startM;
      if (endH > endHour || (endH === endHour && endM > 0)) { endH = endHour; endM = 0; }

      setBlocks(prev => [...prev, {
        id: generateUUID(),
        title: inlineAdding.title,
        startH: inlineAdding.startH,
        startM: inlineAdding.startM,
        endH, endM,
        completed: false
      }]);
    }
    handleInlineCancel();
  };

  const handleInlineKeyDown = (e) => {
    if (e.key === 'Enter') handleInlineSave();
    if (e.key === 'Escape') handleInlineCancel();
  };

  const handleSave = () => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    if (newTask.title.trim()) {
      if (editingBlockId) {
        setBlocks(prev => prev.map(b => b.id === editingBlockId ? { ...b, ...newTask } : b));
      } else {
        setBlocks(prev => [...prev, { ...newTask, id: generateUUID(), completed: false }]);
      }
    }
    setIsAdding(false);
    setEditingBlockId(null);
    setNewTask({ title: '', startH: 8, startM: 0, endH: 9, endM: 0 });
    setTimeout(() => { isSavingRef.current = false; }, 300);
  };

  const handleDelete = () => {
    if (editingBlockId) {
      const idToRemove = editingBlockId;
      setBlocks(prev => prev.map(b => b.id === idToRemove ? { ...b, isDeleting: true } : b), true);
      setTimeout(() => {
        setBlocks(prev => prev.filter(b => b.id !== idToRemove), false);
      }, 200);
    }
    setIsAdding(false);
    setEditingBlockId(null);
    setNewTask({ title: '', startH: 8, startM: 0, endH: 9, endM: 0 });
  };

  const handleInlineDelete = (id, e) => {
    e.stopPropagation();
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, isDeleting: true } : b), true);
    setTimeout(() => {
      setBlocks(prev => prev.filter(b => b.id !== id), false);
    }, 200);
  };

  const handleOpenAdd = () => {
    setEditingBlockId(null);
    setNewTask({ title: '', startH: 8, startM: 0, endH: 9, endM: 0 });
    setIsAdding(true);
  };

  const handleOpenEdit = (block) => {
    setEditingBlockId(block.id);
    setNewTask({
      title: block.title,
      startH: block.startH,
      startM: block.startM,
      endH: block.endH,
      endM: block.endM
    });
    setIsAdding(true);
  };

  const handleToggleBlock = (id, e) => {
    if (e) e.stopPropagation();
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, completed: !b.completed } : b));
  };

  const handleBlockPointerDown = (e, block) => {
    if (e.button !== 0) return;

    e.stopPropagation(); // Prevent grid click (which creates a new task)

    if (e.target.closest('.no-drag')) return;

    // Custom Double Tap Detection for instant mobile response
    const now = Date.now();
    const lastTap = lastTapRef.current[block.id] || 0;

    if (now - lastTap < 350) {
      handleOpenEdit(block);
      lastTapRef.current[block.id] = 0; // reset
      return;
    } else {
      lastTapRef.current[block.id] = now;
    }

    if (isMobile) {
      return; // On mobile, we only want double tap to open, no dragging
    }

    e.preventDefault();

    setDragState({
      active: true,
      blockId: block.id,
      startY: e.clientY,
      initialStartH: block.startH,
      initialStartM: block.startM,
      initialEndH: block.endH,
      initialEndM: block.endM,
      hasMoved: false
    });
  };

  const handleResizePointerDown = (e, block) => {
    if (isMobile) return;
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    setResizeState({
      active: true,
      blockId: block.id,
      startY: e.clientY,
      initialEndH: block.endH,
      initialEndM: block.endM
    });
  };

  const calculateTop = (h, m) => {
    const adjustedH = Math.max(startHour, Math.min(h, endHour));
    return ((adjustedH - startHour) + m / 60) * hourHeight;
  };

  const calculateHeight = (startH, startM, endH, endM) => {
    const start = startH + startM / 60;
    const end = endH + endM / 60;
    const duration = Math.max(0, end - start);
    return duration * hourHeight;
  };

  const todayString = timeZone 
    ? new Date().toLocaleDateString('en-GB', { timeZone, weekday: 'long', day: 'numeric', month: 'long' })
    : new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="flex-1 min-h-0 flex flex-col pt-stack-lg px-container-margin pb-4 md:pb-stack-lg max-w-5xl mx-auto w-full relative">

      {/* Header Area */}
      <div className="flex justify-between items-end mb-stack-lg">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-ink">Time as Material</h1>
          <p className="font-body-md text-on-surface-variant mt-2">{todayString}. Shape the day.</p>
        </div>
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-2">
            <span className="text-4xl text-primary font-bold tracking-wider leading-none text-right">
              {currentTime.h.toString().padStart(2, '0')}:{currentTime.m.toString().padStart(2, '0')}
            </span>
          </div>
          <span className="font-label-sm text-primary/70 uppercase tracking-widest mt-1 text-right whitespace-nowrap">Current Time</span>
        </div>
      </div>

      {/* Calendar Card */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 bg-surface-container-lowest rounded-md shadow-[0_4px_12px_rgba(28,28,26,0.04)] border border-border-hairline p-stack-lg relative overflow-y-auto"
      >

        {/* Background Grid & Labels */}
        <div className="relative" style={{ height: `${totalHours * hourHeight}px` }}>
          {hours.map((hour) => (
            <div
              key={hour}
              className="absolute w-full flex items-start group"
              style={{ top: `${(hour - startHour) * hourHeight}px`, height: hourHeight }}
            >
              {/* Time Label */}
              <div className="w-20 flex-shrink-0 relative -top-2.5 pr-4 flex flex-col items-end select-none">
                <span className="font-body-sm text-body-sm text-ink/70">
                  {hour.toString().padStart(2, '0')}:00
                </span>
              </div>

              {/* Horizontal Hairline */}
              <div className="flex-1 border-t border-dashed border-border-hairline" />
            </div>
          ))}

          {/* Time Blocks Container (offset by time label width) */}
          <div className="absolute top-0 bottom-0 left-20 right-0" onPointerDown={handleGridClick}>
            {blocks.map(block => {
              const top = calculateTop(block.startH, block.startM);
              const height = calculateHeight(block.startH, block.startM, block.endH, block.endM);

              const isBeingDragged = dragState.active && dragState.blockId === block.id && dragState.hasMoved;
              const isBeingResized = resizeState.active && resizeState.blockId === block.id;

              return (
                <div
                  key={block.id}
                  onPointerDown={(e) => handleBlockPointerDown(e, block)}
                  className={`absolute group w-full bg-surface-alt px-4 py-1.5 flex flex-col justify-start rounded-[6px] border border-border-hairline transition-all overflow-hidden cursor-pointer ${block.isDeleting ? 'animate-block-exit pointer-events-none' : (!isBeingDragged && !isBeingResized ? 'animate-block-enter' : '')
                    } ${block.completed ? 'opacity-60 bg-surface/50' : ''
                    } ${isBeingDragged || isBeingResized ? 'z-30 shadow-md ring-2 ring-primary/20 cursor-grabbing' : 'hover:brightness-95 z-10'
                    }`}
                  style={{ top: `${top}px`, height: `${height}px`, transition: isBeingDragged || isBeingResized ? 'none' : 'top 0.2s, height 0.2s' }}
                >
                  <div className="flex items-start gap-2 w-full h-full">
                    <div
                      onClick={(e) => handleToggleBlock(block.id, e)}
                      className={`no-drag mt-[3px] flex-shrink-0 w-4 h-4 rounded-[4px] border flex items-center justify-center transition-all cursor-pointer ${block.completed ? 'bg-primary border-primary text-white' : 'bg-surface border-border-hairline hover:border-primary/50'
                        }`}
                    >
                      {block.completed && (
                        <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <input
                      type="text"
                      readOnly={isMobile}
                      className={`no-drag flex-1 font-body-md text-ink truncate text-left leading-tight bg-transparent border-b border-transparent hover:border-border-hairline focus:border-primary focus:outline-none transition-colors ${block.completed ? 'line-through opacity-50' : ''} ${isMobile ? 'pointer-events-none' : ''}`}
                      value={block.title}
                      onChange={(e) => {
                        setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, title: e.target.value } : b));
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                    />
                    <button
                      onClick={(e) => handleInlineDelete(block.id, e)}
                      className="no-drag opacity-0 group-hover:opacity-100 flex-shrink-0 w-6 h-6 flex items-center justify-center text-error hover:bg-error/10 rounded transition-all ml-2"
                      title="Delete Block"
                    >
                      <span className="material-symbols-outlined text-[16px] leading-none">delete</span>
                    </button>
                  </div>

                  {/* Resize Handle */}
                  <div
                    onPointerDown={(e) => handleResizePointerDown(e, block)}
                    className="no-drag absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-primary/20 z-40 transition-colors"
                  />
                </div>
              );
            })}

            {/* Current Time Indicator */}
            {currentTime.h >= startHour && currentTime.h <= endHour && (
              <div
                className="absolute w-full flex items-center z-10 transition-all duration-1000"
                style={{ top: `${calculateTop(currentTime.h, currentTime.m)}px`, transform: 'translateY(-50%)' }}
              >
                {/* Extended label for the indicator */}
                <div className="absolute -left-20 w-20 flex items-center justify-end pr-2 select-none pointer-events-none">
                  <div className="w-1.5 h-1.5 rounded-full bg-error" />
                </div>
                <div className="w-full border-t border-error opacity-70 pointer-events-none" />
              </div>
            )}

            {/* Inline Adding Block */}
            {inlineAdding.active && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute w-full bg-surface-alt px-4 py-1.5 flex items-start gap-2 justify-start rounded-[6px] shadow-sm z-20 overflow-hidden ${inlineAdding.isClosing ? 'animate-block-exit' : 'animate-block-enter'
                  }`}
                style={{ top: `${calculateTop(inlineAdding.startH, inlineAdding.startM)}px`, height: `${hourHeight}px` }}
              >
                <div className="mt-[3px] flex-shrink-0 w-4 h-4 rounded-[4px] border border-border-hairline bg-surface" />
                <input
                  type="text"
                  autoFocus
                  value={inlineAdding.title}
                  onChange={(e) => setInlineAdding(prev => ({ ...prev, title: e.target.value }))}
                  onKeyDown={handleInlineKeyDown}
                  onBlur={handleInlineSave}
                  className="w-full bg-transparent border-none outline-none font-body-md text-ink leading-tight placeholder:text-on-surface-variant/50 h-5 p-0"
                  placeholder="Task name..."
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Task Modal */}
      {isAdding && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/30 md:backdrop-blur-md p-4 transition-all">
          <div className="bg-surface-container-lowest p-stack-lg rounded-[8px] shadow-[0_8px_30px_rgba(28,28,26,0.12)] max-w-sm w-full">
            <h2 className="font-headline-sm text-headline-sm text-ink mb-stack-md">
              {editingBlockId ? "Edit Time Block" : "Add Time Block"}
            </h2>

            <div className="flex flex-col gap-unit mb-stack-md">
              <label className="font-label-md text-ink">Task Title</label>
              <input
                type="text"
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                autoFocus={!isMobile}
                placeholder="e.g., Deep Work"
                className="w-full border border-border-hairline rounded-[6px] px-3 py-2 bg-transparent font-body-md text-ink placeholder:text-ink/40 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
              />
            </div>

            <div className="flex gap-4 mb-stack-lg">
              <div className="flex flex-col gap-unit flex-1">
                <label className="font-label-md text-ink">Start Time</label>
                <div className="flex gap-2">
                  <input
                    type="number" min="6" max="23"
                    value={newTask.startH}
                    onChange={(e) => setNewTask({ ...newTask, startH: parseInt(e.target.value) || 6 })}
                    className="w-full border border-border-hairline rounded-[6px] px-2 py-2 bg-transparent font-body-md text-center focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                  <span className="self-center text-ink/70">:</span>
                  <input
                    type="number" min="0" max="59" step="5"
                    value={newTask.startM}
                    onChange={(e) => setNewTask({ ...newTask, startM: parseInt(e.target.value) || 0 })}
                    className="w-full border border-border-hairline rounded-[6px] px-2 py-2 bg-transparent font-body-md text-center focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-unit flex-1">
                <label className="font-label-md text-ink">End Time</label>
                <div className="flex gap-2">
                  <input
                    type="number" min="6" max="23"
                    value={newTask.endH}
                    onChange={(e) => setNewTask({ ...newTask, endH: parseInt(e.target.value) || 7 })}
                    className="w-full border border-border-hairline rounded-[6px] px-2 py-2 bg-transparent font-body-md text-center focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                  <span className="self-center text-ink/70">:</span>
                  <input
                    type="number" min="0" max="59" step="5"
                    value={newTask.endM}
                    onChange={(e) => setNewTask({ ...newTask, endM: parseInt(e.target.value) || 0 })}
                    className="w-full border border-border-hairline rounded-[6px] px-2 py-2 bg-transparent font-body-md text-center focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-between gap-2 mt-stack-md pt-2">
              {editingBlockId ? (
                <button
                  onClick={handleDelete}
                  className="px-4 py-2 rounded-[6px] font-label-md text-error bg-transparent hover:bg-error/10 transition-colors"
                >
                  DELETE
                </button>
              ) : (
                <div />
              )}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setIsAdding(false);
                    setEditingBlockId(null);
                  }}
                  className="px-4 py-2 rounded-[6px] font-label-md text-ink bg-transparent border border-border-hairline hover:bg-surface-alt transition-colors"
                >
                  CANCEL
                </button>
                <button
                  onClick={handleSave}
                  disabled={!newTask.title.trim()}
                  className="px-4 py-2 rounded-[6px] font-label-md text-surface bg-primary hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  SAVE BLOCK
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Mobile Add FAB */}
      {isMobile && !isAdding && (
        <button
          onClick={handleOpenAdd}
          className="md:hidden absolute bottom-0 right-4 w-14 h-14 bg-primary text-surface rounded-xl shadow-lg flex items-center justify-center z-50 hover:bg-primary/90 transition-all active:scale-95"
        >
          <span className="material-symbols-outlined text-3xl">add</span>
        </button>
      )}
    </div>
  );
};

export default TimeBlockView;
