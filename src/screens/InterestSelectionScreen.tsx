import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { TechPulseLogo } from '../components/TechPulseLogo';
import { useTechPulse } from '../context/TechPulseContext';
import {
  EXPERIENCE_LEVELS,
  EXPLANATION_STYLES,
  TECH_CATEGORIES,
  type ExperienceLevel,
  type ExplanationStyle,
  type TechCategory,
} from '../types/techpulse';

export const InterestSelectionScreen: React.FC = () => {
  const { preferences, updatePreferences, navigateTo } = useTechPulse();
  const [selectedInterests, setSelectedInterests] = useState<TechCategory[]>(preferences.interests);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(preferences.experienceLevel);
  const [explanationStyle, setExplanationStyle] = useState<ExplanationStyle>(preferences.explanationStyle);

  const toggleInterest = (category: TechCategory) => {
    setSelectedInterests((prev) =>
      prev.includes(category) ? prev.filter((item) => item !== category) : [...prev, category]
    );
  };

  const handleContinue = async () => {
    await updatePreferences({
      interests: selectedInterests,
      experienceLevel,
      explanationStyle,
      onboardingCompleted: true,
      interestsCompleted: true,
    });
    navigateTo('home');
  };

  return (
    <div className="min-h-screen bg-tp-bg text-tp-text flex flex-col">
      {/* X Onboarding Modal Header */}
      <header className="sticky top-0 z-20 bg-tp-bg/85 backdrop-blur-md border-b border-tp-border">
        <div className="max-w-[600px] mx-auto h-[53px] px-4 flex items-center justify-between">
          {preferences.interestsCompleted ? (
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="text-[14px] font-bold text-tp-text hover:underline"
            >
              Back
            </button>
          ) : (
            <span className="w-10" />
          )}
          <TechPulseLogo size={26} showWordmark={false} />
          <span className="text-[13px] text-tp-text-secondary tabular-nums">
            {selectedInterests.length} selected
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[600px] w-full mx-auto border-x border-tp-border px-5 py-6 space-y-7 pb-24">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-[26px] font-extrabold text-tp-text">
            What do you want to see on Tech+?
          </h1>
          <p className="text-[15px] text-tp-text-secondary leading-5">
            Interests prioritize your For you timeline without hiding breakthroughs from other fields.
          </p>
        </div>

        {/* Topics Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between text-[13px]">
            <h2 className="font-bold text-tp-text">Technology Domains</h2>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedInterests([...TECH_CATEGORIES])}
                className="font-bold text-tp-accent hover:underline"
              >
                Select all
              </button>
              <button
                type="button"
                onClick={() => setSelectedInterests([])}
                className="text-tp-text-secondary hover:text-tp-text"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {TECH_CATEGORIES.map((category) => {
              const active = selectedInterests.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => toggleInterest(category)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border text-[14px] transition-colors ${
                    active
                      ? 'bg-tp-accent border-tp-accent text-white font-bold'
                      : 'bg-transparent border-tp-border text-tp-text hover:bg-tp-hover-strong'
                  }`}
                >
                  <span>{category}</span>
                  {active && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Experience Level */}
        <section className="space-y-3 pt-5 border-t border-tp-border">
          <h2 className="text-[15px] font-bold text-tp-text">Experience level</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {EXPERIENCE_LEVELS.map((level) => {
              const active = experienceLevel === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setExperienceLevel(level)}
                  aria-pressed={active}
                  className={`px-4 py-2.5 rounded-2xl border text-[14px] text-left transition-colors ${
                    active
                      ? 'border-tp-accent bg-tp-accent/15 text-tp-text font-bold'
                      : 'border-tp-border text-tp-text-secondary hover:text-tp-text hover:bg-tp-hover'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </section>

        {/* Explanation Style */}
        <section className="space-y-3 pt-5 border-t border-tp-border">
          <h2 className="text-[15px] font-bold text-tp-text">Preferred explanation clarity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {EXPLANATION_STYLES.map((style) => {
              const active = explanationStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => setExplanationStyle(style)}
                  aria-pressed={active}
                  className={`px-3.5 py-2.5 rounded-2xl border text-[14px] text-left transition-colors ${
                    active
                      ? 'border-tp-accent bg-tp-accent/15 text-tp-text font-bold'
                      : 'border-tp-border text-tp-text-secondary hover:text-tp-text hover:bg-tp-hover'
                  }`}
                >
                  {style}
                </button>
              );
            })}
          </div>
        </section>
      </main>

      {/* Sticky X Bottom Action Bar */}
      <footer className="sticky bottom-0 z-20 bg-tp-bg/90 backdrop-blur-md border-t border-tp-border">
        <div className="max-w-[600px] mx-auto px-5 py-3 flex items-center justify-between">
          <span className="text-[13px] text-tp-text-secondary">
            {selectedInterests.length > 0
              ? `${selectedInterests.length} topics chosen`
              : 'Choose 1+ topics or continue'}
          </span>
          <button
            type="button"
            onClick={handleContinue}
            className="px-6 py-2 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[15px] font-bold hover:opacity-90 transition-opacity"
          >
            Next
          </button>
        </div>
      </footer>
    </div>
  );
};
