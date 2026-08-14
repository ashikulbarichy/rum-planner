import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

function SettingsView({ profile, setProfile, onSignOut, userId }) {
  const [name, setName] = useState(profile?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatarUrl || '');
  const [timeZone, setTimeZone] = useState(profile?.timeZone || '');
  const [showSavedMsg, setShowSavedMsg] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const defaultTimezones = [
    { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
    { value: 'America/Denver', label: 'Mountain Time (MT)' },
    { value: 'America/Chicago', label: 'Central Time (CT)' },
    { value: 'America/New_York', label: 'Eastern Time (ET)' },
    { value: 'Europe/London', label: 'London (GMT/BST)' },
    { value: 'Europe/Paris', label: 'Central Europe (CET/CEST)' },
    { value: 'Asia/Dubai', label: 'Dubai (GST)' },
    { value: 'Asia/Kolkata', label: 'India (IST)' },
    { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
    { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
    { value: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' }
  ];

  const timezones = [
    { value: '', label: 'Local Device Time (Default)' },
    ...(typeof Intl !== 'undefined' && Intl.supportedValuesOf 
      ? Intl.supportedValuesOf('timeZone').map(tz => ({ value: tz, label: tz.replace(/_/g, ' ') })) 
      : defaultTimezones)
  ];

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setProfile({ name, avatarUrl, timeZone });
    setShowSavedMsg(true);
    setTimeout(() => setShowSavedMsg(false), 3000);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !userId) return;

    setIsUploading(true);
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    try {
      // Upload to 'avatars' bucket
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      setAvatarUrl(publicUrl);
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Make sure you ran the SQL storage setup script!');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full px-container-margin py-stack-lg flex flex-col gap-stack-lg pb-24 md:pb-stack-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-ink">Settings</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">
          Personalize your planner or manage your database.
        </p>
      </div>

      {/* Profile Form Card */}
      <div className="bg-surface-container-lowest border border-border-hairline rounded-xl p-stack-md">
        <h2 className="font-headline-sm text-headline-sm text-ink mb-stack-sm select-none">
          Planner Profile
        </h2>
        <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Full name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="px-3 py-2 bg-surface-bright border border-border-hairline rounded-md focus:outline-none focus:border-dusty-blue/80 focus:ring-1 focus:ring-dusty-blue/80 font-body-sm text-body-sm text-ink transition-all"
              placeholder="e.g. Full Name"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Avatar Image
            </label>
            <div className="flex items-center gap-4 mt-1">
              <div className="relative w-12 h-12 rounded-full overflow-hidden ring-1 ring-border-hairline shrink-0">
                <img 
                  src={avatarUrl || `https://ui-avatars.com/api/?name=${name || 'User'}&background=random`} 
                  alt="Preview" 
                  className="w-full h-full object-cover"
                />
                {isUploading && (
                  <div className="absolute inset-0 bg-surface/50 flex items-center justify-center">
                    <span className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></span>
                  </div>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={isUploading}
                className="font-body-sm text-body-sm text-on-surface-variant file:cursor-pointer file:mr-4 file:py-1.5 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-label-md file:bg-surface-alt file:text-ink hover:file:bg-surface-container transition-all cursor-pointer disabled:opacity-50"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="font-label-md text-label-md text-on-surface-variant">
              Fixed Web Timezone
            </label>
            <select
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="px-3 py-2 bg-surface-bright border border-border-hairline rounded-md focus:outline-none focus:border-dusty-blue/80 focus:ring-1 focus:ring-dusty-blue/80 font-body-sm text-body-sm text-ink transition-all cursor-pointer"
            >
              {timezones.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-on-surface-variant mt-1">Select a fixed timezone for the time blocker, or leave as default to use the device's local time.</p>
          </div>

          <div className="flex items-center gap-stack-md mt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-dusty-blue text-surface rounded hover:bg-primary-container transition-colors shadow-sm font-label-md text-label-md uppercase tracking-wider"
            >
              Save Profile
            </button>
            {showSavedMsg && (
              <span className="font-body-sm text-body-sm text-sage-muted animate-pulse">
                ✓ Saved successfully
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Account Actions Card */}
      <div className="bg-surface-container-lowest border border-border-hairline rounded-xl p-stack-md">
        <h2 className="font-headline-sm text-headline-sm text-ink mb-stack-sm select-none">
          Account Actions
        </h2>
        <div className="flex flex-col gap-4">
          <p className="font-body-sm text-on-surface-variant">
            Securely sign out of your planner session.
          </p>
          <div>
            <button
              onClick={onSignOut}
              className="px-4 py-2 border border-error text-error rounded hover:bg-error/10 transition-colors font-label-md text-label-md uppercase tracking-wider select-none flex items-center gap-2 w-fit"
            >
              <span className="material-symbols-outlined text-xl">logout</span>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsView;
