import React from 'react';

function Header({ activeTab, setActiveTab, profile, onSignOut }) {
  const navItems = [
    { id: 'weekly-planner', label: 'Planner', icon: 'calendar_view_week' },
    { id: 'time-block', label: 'Time Block', icon: 'schedule' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];

  return (
    <>
      {/* Top Header (Desktop & Mobile) */}
      <header className="fixed top-0 w-full z-50 bg-surface/90 backdrop-blur-md border-b border-border-hairline shadow-[0_1px_8px_rgba(28,28,26,0.04)]">
        <div className="h-16 max-w-7xl mx-auto px-container-margin flex items-center justify-between">
          <div className="flex items-center gap-12">
            <span 
              onClick={() => setActiveTab('weekly-planner')}
              className="font-headline-md text-headline-md tracking-tight text-ink cursor-pointer select-none group flex items-baseline"
            >
              <span className="font-extrabold relative inline-block">
                Rum
                <span className="absolute bottom-0 left-0 w-full h-[3px] bg-ink transform scale-x-0 origin-left transition-transform duration-300 ease-out group-hover:scale-x-100 rounded-full"></span>
              </span> 
              <span className="font-normal opacity-80 ml-1.5">planner</span>
            </span>
            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-2">
              {navItems.filter(i => i.id !== 'settings').map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`relative px-3 py-1.5 rounded-md transition-all duration-300 text-body-sm font-body-sm select-none ${
                      isActive
                        ? 'text-on-surface font-semibold bg-surface-alt'
                        : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="hidden md:flex items-center gap-stack-md">
            <button
              onClick={onSignOut}
              className="flex items-center justify-center p-2 rounded-full transition-all duration-300 text-on-surface-variant hover:text-error hover:bg-error-container/20 select-none"
              title="Log out"
            >
              <span className="material-symbols-outlined text-xl">logout</span>
            </button>
            <img
              onClick={() => setActiveTab('settings')}
              alt="Profile Settings"
              title="Settings"
              className={`w-8 h-8 rounded-full object-cover ring-1 cursor-pointer select-none transition-all ${
                activeTab === 'settings' ? 'ring-primary opacity-100' : 'ring-border-hairline hover:ring-dusty-blue/80 hover:opacity-90'
              }`}
              src={profile?.avatarUrl || `https://ui-avatars.com/api/?name=${profile?.name || 'User'}&background=random`}
            />
          </div>
          {/* Mobile top-right avatar */}
          <div className="flex md:hidden">
            <img
              onClick={() => setActiveTab('settings')}
              alt="Profile"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-border-hairline"
              src={profile?.avatarUrl || `https://ui-avatars.com/api/?name=${profile?.name || 'User'}&background=random`}
            />
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 bg-surface-container-lowest border-t border-border-hairline pb-[env(safe-area-inset-bottom)]">
        <div className="flex justify-around items-center h-16 px-2">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors ${
                  isActive ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                <span className={`material-symbols-outlined text-2xl ${isActive ? 'filled' : ''}`} style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}>
                  {item.icon}
                </span>
                <span className={`text-[10px] font-label-sm ${isActive ? 'font-bold' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default Header;
