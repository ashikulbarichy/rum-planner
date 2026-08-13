import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const LoginView = () => {
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const maxPinLength = 6;

  const handleKeyPress = useCallback((digit) => {
    setPin((prev) => {
      if (prev.length < maxPinLength) return prev + digit;
      return prev;
    });
  }, []);

  const handleBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e?.preventDefault();
    if (email && pin.length === maxPinLength) {
      setIsLoading(true);
      setErrorMsg('');
      
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: pin,
      });

      setIsLoading(false);

      if (error) {
        setErrorMsg(error.message);
      } else {
        window.location.href = '/';
      }
    }
  }, [email, pin]);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      // Ignore key events if the user is typing in the email input
      if (e.target.tagName.toLowerCase() === 'input') {
        if (e.key === 'Enter') handleSubmit(e);
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        handleSubmit(e);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [handleKeyPress, handleBackspace, handleSubmit]);

  // Numpad array layout
  const numpad = [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
    ['blank', 0, 'backspace']
  ];

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-container-margin">
      {/* 
        Strict adherence to DESIGN.md: 
        - bg-surface-alt for layered elevation
        - exact shadow from spec: 0px 4px 12px rgba(28, 28, 26, 0.04)
        - 8px radius (rounded-md) max for non-bubbly look 
      */}
      <div className="w-full max-w-sm bg-surface-container-lowest p-stack-lg rounded-md shadow-[0_4px_12px_rgba(28,28,26,0.04)] flex flex-col items-center">
        
        {/* Header */}
        <div className="text-left w-full mb-stack-lg">
          <h1 className="font-headline-lg text-headline-lg text-ink mb-1">Log in</h1>
          <p className="font-body-md text-ink">Enter your credentials to access your planner.</p>
          {errorMsg && (
            <p className="font-body-sm text-error mt-2 p-2 bg-error/10 rounded">{errorMsg}</p>
          )}
        </div>

        {/* Email Input */}
        <div className="w-full mb-stack-lg">
          {/* Label is label-md as per spec */}
          <label className="block font-label-md text-ink mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            /* Input fields: 1px hairline border, focus is 2px primary, rounded-md (6-8px) */
            className="w-full bg-surface-container-lowest border border-border-hairline rounded-md px-3 py-2.5 font-body-md text-ink focus:outline-none focus:border-2 focus:border-primary transition-all placeholder:text-on-surface-variant/40"
          />
        </div>

        {/* PIN Display */}
        <div className="mb-stack-lg w-full">
          <label className="block font-label-md text-ink mb-2 text-center">
            App Passcode
          </label>
          <div className="flex justify-center gap-3">
            {Array.from({ length: maxPinLength }).map((_, i) => (
              <div 
                key={i} 
                /* Rounded-sm instead of rounded-full to avoid bubbly look */
                className={`w-3.5 h-3.5 rounded-sm transition-all duration-300 ${
                  i < pin.length 
                    ? 'bg-primary' 
                    : 'bg-surface-container border border-border-hairline'
                }`} 
              />
            ))}
          </div>
        </div>

        {/* Numpad */}
        <div className="w-full max-w-[240px] flex flex-col gap-2 mb-stack-lg">
          {numpad.map((row, rowIndex) => (
            <div key={rowIndex} className="flex justify-between gap-2">
              {row.map((btn, btnIndex) => {
                if (btn === 'blank') {
                  return <div key={btnIndex} className="w-16 h-12" />;
                }
                
                if (btn === 'backspace') {
                  return (
                    <button
                      key={btnIndex}
                      onClick={handleBackspace}
                      className="w-16 h-12 flex items-center justify-center rounded-md text-ink hover:bg-surface-container transition-colors active:scale-95"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z" />
                      </svg>
                    </button>
                  );
                }

                return (
                  <button
                    key={btnIndex}
                    onClick={() => handleKeyPress(btn.toString())}
                    /* Rounded-md buttons, text-ink, subtle hover */
                    className="w-16 h-12 flex items-center justify-center rounded-md font-headline-md text-ink bg-transparent hover:bg-surface-container border border-transparent hover:border-border-hairline transition-all active:scale-95"
                  >
                    {btn}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Login Action */}
        <button
          onClick={handleSubmit}
          disabled={!email || pin.length < maxPinLength || isLoading}
          /* Primary Button spec: bg-primary, text-surface, soft 6px corners */
          className={`w-full py-2.5 rounded-md font-label-md tracking-widest transition-all flex items-center justify-center gap-2 ${
            email && pin.length === maxPinLength && !isLoading
              ? 'bg-primary text-surface hover:opacity-90 cursor-pointer'
              : 'bg-surface-container text-ink/30 cursor-not-allowed border border-border-hairline'
          }`}
        >
          {isLoading ? (
            <span className="w-5 h-5 border-2 border-surface/30 border-t-surface rounded-full animate-spin" />
          ) : (
            'LOG IN'
          )}
        </button>
      </div>
    </div>
  );
};

export default LoginView;
