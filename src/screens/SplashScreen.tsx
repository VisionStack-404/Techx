import React, { useEffect } from 'react';
import { TechPulseLogo } from '../components/TechPulseLogo';
import { useTechPulse } from '../context/TechPulseContext';

export const SplashScreen: React.FC = () => {
  const { authReady, preferences, user, navigateTo } = useTechPulse();

  useEffect(() => {
    if (!authReady) return;
    const timer = setTimeout(() => {
      if (user || preferences.onboardingCompleted) {
        navigateTo(preferences.interestsCompleted ? 'home' : 'interests');
      } else {
        navigateTo('onboarding');
      }
    }, 950);
    return () => clearTimeout(timer);
  }, [authReady, user, preferences.onboardingCompleted, preferences.interestsCompleted, navigateTo]);

  return (
    <div className="min-h-screen bg-tp-bg text-tp-text flex flex-col items-center justify-center px-6">
      <div className="flex flex-col items-center text-center space-y-6 max-w-xs">
        <TechPulseLogo size={64} showWordmark={false} />

        <div className="space-y-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-tp-text">
            Tech<span className="text-tp-accent">+</span>
          </h1>
          <p className="text-[14px] text-tp-text-secondary">Technology, understood.</p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo(preferences.onboardingCompleted ? 'home' : 'onboarding')}
          className="text-[13px] font-medium text-tp-accent hover:underline"
        >
          Continue as Guest
        </button>
      </div>
    </div>
  );
};
