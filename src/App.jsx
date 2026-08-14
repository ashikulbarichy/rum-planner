import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import WeeklyGrid from './components/WeeklyGrid';
import SomedaySection from './components/SomedaySection';
import TimeBlockView from './components/TimeBlockView';
import SettingsView from './components/SettingsView';
import LoginView from './components/LoginView';
import { getStartOfWeek, formatDateKey, getWeekHeader } from './utils/dateUtils';
import { supabase } from './lib/supabase';

// Helper to construct an empty week template
const makeEmptyWeek = (dayIndex) => {
  let majorText = "";
  if (dayIndex === 2) majorText = "Focus block";
  else if (dayIndex === 5) majorText = "Rest & Recharge";
  else if (dayIndex === 6) majorText = "Plan next week";

  return {
    dayIndex,
    majorFocus: { text: majorText, completed: false },
    keyTasks: [
      { text: "", completed: false },
      { text: "", completed: false },
      { text: "", completed: false }
    ],
    minorTasks: [
      { text: "" },
      { text: "" },
      { text: "" },
      { text: "" },
      { text: "" }
    ]
  };
};

function App() {
  const [session, setSession] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState('weekly-planner');

  const [weeksData, setWeeksData] = useState({});
  const [somedayTasks, setSomedayTasks] = useState([]);
  const [dailyBlocks, setDailyBlocks] = useState([]);
  const [profile, setProfile] = useState({ name: "Rum planner", avatarUrl: "", timeZone: "" });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsInitializing(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch data when session changes
  useEffect(() => {
    if (!session?.user) return;

    const fetchData = async () => {
      try {
        // Fetch profile
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        
        if (profileData) {
          setProfile({ 
            name: profileData.full_name || "Rum planner", 
            avatarUrl: profileData.avatar_url || "",
            timeZone: profileData.timezone || localStorage.getItem('planner_timezone') || ""
          });
        }

        // Fetch someday tasks
        const { data: somedayData } = await supabase
          .from('someday_tasks')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: true });
        
        if (somedayData) {
          setSomedayTasks(somedayData);
        }

        // Fetch daily blocks (today's only to emulate old behavior)
        const tz = profileData?.timezone || localStorage.getItem('planner_timezone');
        const todayStr = tz 
          ? new Date().toLocaleDateString('en-CA', { timeZone: tz }) 
          : new Date().toLocaleDateString('en-CA');

        // Automatically wipe database of any records before today in the user's timezone
        await supabase
          .from('daily_blocks')
          .delete()
          .eq('user_id', session.user.id)
          .lt('date', todayStr);

        const { data: dailyData } = await supabase
          .from('daily_blocks')
          .select('*')
          .eq('user_id', session.user.id)
          .eq('date', todayStr);
        
        if (dailyData) {
          // Detect and permanently delete any duplicates caused by previous bugs
          const uniqueBlocks = [];
          const duplicateIds = [];
          
          dailyData.forEach(b => {
             const isDup = uniqueBlocks.find(ub => 
                ub.title === b.title && 
                ub.start_h === b.start_h && 
                ub.start_m === b.start_m && 
                ub.end_h === b.end_h && 
                ub.end_m === b.end_m
             );
             if (isDup) {
               duplicateIds.push(b.id);
             } else {
               uniqueBlocks.push(b);
             }
          });

          if (duplicateIds.length > 0) {
             for (const dupId of duplicateIds) {
               await supabase.from('daily_blocks').delete().eq('id', dupId);
             }
          }

          // Map snake_case to camelCase
          const formattedBlocks = uniqueBlocks.map(b => ({
            id: b.id,
            title: b.title,
            startH: b.start_h,
            startM: b.start_m,
            endH: b.end_h,
            endM: b.end_m,
            completed: b.completed
          }));
          setDailyBlocks(formattedBlocks);
        }

        // Fetch weekly data
        const { data: weeklyData } = await supabase
          .from('weekly_days')
          .select('*')
          .eq('user_id', session.user.id);
        
        if (weeklyData) {
          const newWeeksData = {};
          weeklyData.forEach(row => {
            // Re-create the key from the ISO date
            const rowDate = new Date(row.week_start_date + 'T00:00:00');
            const mondayKey = formatDateKey(rowDate);
            
            if (!newWeeksData[mondayKey]) {
              newWeeksData[mondayKey] = Array.from({ length: 7 }, (_, i) => makeEmptyWeek(i));
            }
            newWeeksData[mondayKey][row.day_index] = {
              dayIndex: row.day_index,
              majorFocus: row.major_focus,
              keyTasks: row.key_tasks,
              minorTasks: row.minor_tasks
            };
          });
          setWeeksData(newWeeksData);
        }

      } catch (e) {
        console.error("Error fetching data:", e);
      }
    };

    fetchData();
  }, [session]);

  const activeMondayDate = getStartOfWeek(currentDate);
  const activeMondayKey = formatDateKey(activeMondayDate);
  // Get YYYY-MM-DD for the DB
  const activeMondayISO = new Date(activeMondayDate.getTime() - activeMondayDate.getTimezoneOffset() * 60000).toISOString().split('T')[0];

  // Get active week's data, initializing if not present
  const getActiveWeekData = () => {
    if (!weeksData[activeMondayKey]) {
      return Array.from({ length: 7 }, (_, i) => makeEmptyWeek(i));
    }
    return weeksData[activeMondayKey];
  };

  const activeWeekData = getActiveWeekData();

  // Navigation handlers
  const handleSetThisWeek = () => {
    setCurrentDate(new Date());
  };

  const handleSetNextWeek = () => {
    const nextD = new Date();
    nextD.setDate(nextD.getDate() + 7);
    setCurrentDate(nextD);
  };
  
  const isThisWeek = getStartOfWeek(currentDate).getTime() === getStartOfWeek(new Date()).getTime();

  // Async save weekly day to supabase
  const saveWeeklyDayToSupabase = async (dayData) => {
    if (!session?.user) return;
    try {
      await supabase.from('weekly_days').upsert({
        user_id: session.user.id,
        week_start_date: activeMondayISO,
        day_index: dayData.dayIndex,
        major_focus: dayData.majorFocus,
        key_tasks: dayData.keyTasks,
        minor_tasks: dayData.minorTasks
      }, { onConflict: 'user_id,week_start_date,day_index' });
    } catch (e) {
      console.error("Failed to save weekly day to Supabase", e);
    }
  };

  // State modification handlers
  const updateDayField = (dayIndex, updater) => {
    setWeeksData(prev => {
      const currentWeek = prev[activeMondayKey] 
        ? [...prev[activeMondayKey]]
        : Array.from({ length: 7 }, (_, i) => makeEmptyWeek(i));
      
      const updatedDay = updater(currentWeek[dayIndex]);
      currentWeek[dayIndex] = updatedDay;
      
      // Async save
      saveWeeklyDayToSupabase(updatedDay);

      return {
        ...prev,
        [activeMondayKey]: currentWeek
      };
    });
  };

  const handleUpdateMajorFocusText = (dayIndex, text) => {
    updateDayField(dayIndex, (day) => ({
      ...day,
      majorFocus: { ...day.majorFocus, text }
    }));
  };

  const handleToggleMajorFocus = (dayIndex) => {
    updateDayField(dayIndex, (day) => ({
      ...day,
      majorFocus: { ...day.majorFocus, completed: !day.majorFocus.completed }
    }));
  };

  const handleUpdateKeyTaskText = (dayIndex, taskIndex, text) => {
    updateDayField(dayIndex, (day) => {
      const keyTasks = [...day.keyTasks];
      keyTasks[taskIndex] = { ...keyTasks[taskIndex], text };
      return { ...day, keyTasks };
    });
  };

  const handleToggleKeyTask = (dayIndex, taskIndex) => {
    updateDayField(dayIndex, (day) => {
      const keyTasks = [...day.keyTasks];
      keyTasks[taskIndex] = { ...keyTasks[taskIndex], completed: !keyTasks[taskIndex].completed };
      return { ...day, keyTasks };
    });
  };

  const handleUpdateMinorTask = (dayIndex, taskIndex, text) => {
    updateDayField(dayIndex, (day) => {
      const minorTasks = [...day.minorTasks];
      minorTasks[taskIndex] = { ...minorTasks[taskIndex], text };
      return { ...day, minorTasks };
    });
  };

  // Someday handlers
  const handleAddSomedayTask = async (text) => {
    if (!text.trim() || !session?.user) return;
    const { data, error } = await supabase.from('someday_tasks').insert({
      user_id: session.user.id,
      text,
      completed: false
    }).select().single();

    if (!error && data) {
      setSomedayTasks(prev => [...prev, data]);
    }
  };

  const handleToggleSomedayTask = async (id) => {
    const task = somedayTasks.find(t => t.id === id);
    if (!task || !session?.user) return;
    
    // Optimistic UI update
    setSomedayTasks(prev => prev.map(t => (t.id === id ? { ...t, completed: !t.completed } : t)));
    
    const { error } = await supabase.from('someday_tasks').update({ completed: !task.completed }).eq('id', id);
    if (error) {
      // Revert on error
      setSomedayTasks(prev => prev.map(t => (t.id === id ? { ...t, completed: task.completed } : t)));
    }
  };

  const handleDeleteSomedayTask = async (id) => {
    if (!session?.user) return;
    
    // Optimistic UI update
    const previousTasks = [...somedayTasks];
    setSomedayTasks(prev => prev.filter(t => t.id !== id));
    
    const { error } = await supabase.from('someday_tasks').delete().eq('id', id);
    if (error) {
      // Revert on error
      setSomedayTasks(previousTasks);
    }
  };
  
  // Daily Blocks Sync
  const handleSetDailyBlocks = async (newBlocksOrUpdater, skipSync = false) => {
    if (!session?.user) return;
    
    const tz = profile.timeZone || localStorage.getItem('planner_timezone');
    const todayStr = tz 
      ? new Date().toLocaleDateString('en-CA', { timeZone: tz }) 
      : new Date().toLocaleDateString('en-CA');
    
    setDailyBlocks(prevBlocks => {
      const newBlocks = typeof newBlocksOrUpdater === 'function' 
        ? newBlocksOrUpdater(prevBlocks) 
        : newBlocksOrUpdater;

      // Async sync
      if (!skipSync) {
        (async () => {
          try {
            // Find deleted blocks
            const newIds = newBlocks.map(b => b.id);
            const deletedBlocks = prevBlocks.filter(b => !newIds.includes(b.id));
            
            for (const block of deletedBlocks) {
              if (typeof block.id === 'string' && block.id.length > 20) {
                 await supabase.from('daily_blocks').delete().eq('id', block.id);
              }
            }

            const payloads = newBlocks.map(block => {
              const payload = {
                user_id: session.user.id,
                date: todayStr,
                title: block.title,
                start_h: block.startH,
                start_m: block.startM,
                end_h: block.endH,
                end_m: block.endM,
                completed: block.completed || false
              };
              
              if (typeof block.id === 'string' && block.id.length > 20) {
                 payload.id = block.id;
              }
              return payload;
            });

            if (payloads.length > 0) {
              await supabase.from('daily_blocks').upsert(payloads, { onConflict: 'id' });
            }
          } catch (e) {
            console.error(e);
          }
        })();
      }

      return newBlocks;
    });
  };

  const handleUpdateProfile = async (newProfile) => {
    if (!session?.user) return;
    setProfile(newProfile);
    localStorage.setItem('planner_timezone', newProfile.timeZone || "");
    await supabase.from('profiles').upsert({
      id: session.user.id,
      full_name: newProfile.name,
      avatar_url: newProfile.avatarUrl,
      timezone: newProfile.timeZone || ""
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  if (isInitializing) {
    return (
      <div className="h-screen w-full bg-surface flex flex-col gap-4 items-center justify-center">
        <span className="w-8 h-8 border-2 border-surface/30 border-t-primary rounded-full animate-spin" />
        <span className="font-body-sm text-on-surface-variant">Connecting to secure planner...</span>
      </div>
    );
  }

  if (!session) {
    return <LoginView />;
  }

  return (
    <div className="h-screen overflow-hidden bg-surface font-body-md text-on-surface flex flex-col">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} profile={profile} onSignOut={handleSignOut} />

      <main key={activeTab} className={`flex-1 pt-16 pb-4 md:pb-0 flex flex-col animate-fade-in ${activeTab === 'time-block' ? 'overflow-hidden' : 'overflow-y-auto'}`}>
        {activeTab === 'weekly-planner' && (
          <>
            {/* Header / Context */}
            <div className="px-container-margin pt-stack-lg pb-stack-md flex flex-col sm:flex-row justify-between items-baseline gap-stack-md">
              <div className="flex flex-col">
                <h1 className="font-headline-lg text-headline-lg text-ink">This Week</h1>
                <p className="font-body-md text-body-md text-on-surface-variant">
                  {getWeekHeader(currentDate)}
                </p>
              </div>
              <div className="flex bg-surface-container-low rounded-lg p-1 border border-border-hairline">
                <button
                  onClick={handleSetThisWeek}
                  className={`px-4 py-1.5 rounded-md text-sm transition-all duration-300 select-none ${
                    isThisWeek
                      ? 'bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-border-hairline/50 font-semibold text-ink'
                      : 'text-on-surface-variant hover:text-ink font-medium'
                  }`}
                >
                  This Week
                </button>
                <button
                  onClick={handleSetNextWeek}
                  className={`px-4 py-1.5 rounded-md text-sm transition-all duration-300 select-none ${
                    !isThisWeek
                      ? 'bg-surface shadow-[0_1px_3px_rgba(0,0,0,0.05)] border border-border-hairline/50 font-semibold text-ink'
                      : 'text-on-surface-variant hover:text-ink font-medium'
                  }`}
                >
                  Next Week
                </button>
              </div>
            </div>

            {/* Weekly Grid */}
            <div key={activeMondayKey} className="animate-fade-in">
              <WeeklyGrid
                currentDate={currentDate}
                weekData={activeWeekData}
                onUpdateMajorFocusText={handleUpdateMajorFocusText}
                onToggleMajorFocus={handleToggleMajorFocus}
                onUpdateKeyTaskText={handleUpdateKeyTaskText}
                onToggleKeyTask={handleToggleKeyTask}
                onUpdateMinorTask={handleUpdateMinorTask}
              />
            </div>

            {/* Someday Section */}
            <SomedaySection
              tasks={somedayTasks}
              onAddTask={handleAddSomedayTask}
              onToggleTask={handleToggleSomedayTask}
              onDeleteTask={handleDeleteSomedayTask}
            />
          </>
        )}

        {activeTab === 'time-block' && (
          <TimeBlockView blocks={dailyBlocks} setBlocks={handleSetDailyBlocks} timeZone={profile.timeZone} />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            profile={profile}
            setProfile={handleUpdateProfile}
            onSignOut={handleSignOut}
            userId={session.user.id}
          />
        )}
      </main>

      <footer className="w-full bg-surface-container py-section-gap border-t border-border-hairline mt-auto">
        <div className="max-w-7xl mx-auto px-container-margin flex flex-col md:flex-row justify-between items-center gap-stack-md">
          <span className="font-headline-sm text-headline-sm text-on-surface-variant">
            <span className="font-extrabold">Rum</span> <span className="font-normal opacity-80">planner</span>
          </span>
          <div className="flex gap-stack-lg text-on-surface-variant font-label-md text-label-md">
            &copy; 2026 Rum planner. Built with Lagom.
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
