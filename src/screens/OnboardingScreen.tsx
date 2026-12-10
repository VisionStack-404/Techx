import React, { useRef, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Layers } from 'lucide-react';
import { TechPulseLogo } from '../components/TechPulseLogo';
import { useTechPulse } from '../context/TechPulseContext';

const SLIDES = [
  {
    title: 'Everything happening in technology.',
    description:
      'Discover AI developments, new tools, research, company announcements, and industry trends in one place.',
    principle: 'You don’t follow platforms anymore. You follow knowledge.',
    icon: Compass,
  },
  {
    title: 'Understand, not just read.',
    description:
      'AI-powered explanations transform complicated technology updates into understandable knowledge.',
    principle: 'Every story separates verified primary sources from AI-assisted explanations.',
    icon: Layers,
  },
  {
    title: 'Learn more in less time.',
    description:
      'Spend 10–15 minutes understanding important developments or explore topics in depth.',
    principle: 'Switch effortlessly between Simple, Technical, and Advanced clarity.',
    icon: BookOpen,
  },
];

export const OnboardingScreen: React.FC = () => {
  const [slideIndex, setSlideIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const { signInWithGoogle, updatePreferences, navigateTo, authError } = useTechPulse();

  const slide = SLIDES[slideIndex];
  const Icon = slide.icon;

  const finishAsGuest = async () => {
    await updatePreferences({ onboardingCompleted: true });
    navigateTo('interests');
  };

  const handleSignIn = async () => {
    const ok = await signInWithGoogle();
    if (!ok) return;
    await updatePreferences({ onboardingCompleted: true });
    navigateTo('interests');
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (delta < -40 && slideIndex < SLIDES.length - 1) {
      setSlideIndex((i) => i + 1);
    } else if (delta > 40 && slideIndex > 0) {
      setSlideIndex((i) => i - 1);
    }
    touchStartX.current = null;
  };

  return (
    <div className="min-h-screen bg-tp-bg text-tp-text flex flex-col justify-between px-6 py-8">
      {/* Top X-style Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <TechPulseLogo size={32} showWordmark showTagline />
        <button
          type="button"
          onClick={finishAsGuest}
          className="px-4 py-1.5 rounded-full border border-tp-border text-[14px] font-bold text-tp-text hover:bg-tp-hover-strong transition-colors"
        >
          Skip
        </button>
      </header>

      {/* X Split Welcome / Thread Walkthrough */}
      <main className="max-w-5xl w-full mx-auto my-8 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
        {/* Left: X Hero Headline & High-Contrast Action Pills */}
        <div className="space-y-7">
          <div className="space-y-4">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-tp-text leading-[1.08]">
              Happening in tech right now
            </h1>
            <p className="font-display text-xl sm:text-2xl font-bold text-tp-text">
              Join Tech+ today.
            </p>
          </div>

          {authError && (
            <p className="text-[13px] text-tp-danger" role="alert">
              {authError}
            </p>
          )}

          <div className="max-w-[320px] space-y-3">
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full h-[42px] px-5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[15px] font-bold hover:opacity-90 transition-opacity"
            >
              Sign in with Google
            </button>

            <div className="flex items-center gap-3">
              <span className="h-px flex-1 bg-tp-border" />
              <span className="text-[13px] text-tp-text-secondary">or</span>
              <span className="h-px flex-1 bg-tp-border" />
            </div>

            <button
              type="button"
              onClick={finishAsGuest}
              className="w-full h-[42px] px-5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[15px] font-bold transition-colors"
            >
              Continue as Guest
            </button>
          </div>
        </div>

        {/* Right: Swipeable X Thread Preview Card */}
        <section
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="rounded-2xl bg-tp-bg-secondary border border-tp-border p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-tp-accent/15 text-tp-accent flex items-center justify-center">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-tp-text">Tech+ Walkthrough</p>
                <p className="text-[13px] text-tp-text-secondary tabular-nums">
                  Post 0{slideIndex + 1} of 0{SLIDES.length}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-2xl font-extrabold text-tp-text leading-tight">
              {slide.title}
            </h2>
            <p className="text-[15px] text-tp-text/90 leading-[22px]">{slide.description}</p>
            <p className="text-[14px] text-tp-accent pt-2 border-t border-tp-border">
              {slide.principle}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIndex
                      ? 'w-7 bg-tp-accent'
                      : 'w-2 bg-tp-border hover:bg-tp-text-secondary'
                  }`}
                />
              ))}
            </div>

            {slideIndex < SLIDES.length - 1 ? (
              <button
                type="button"
                onClick={() => setSlideIndex((i) => i + 1)}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[14px] font-bold hover:opacity-90"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishAsGuest}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold"
              >
                <span>Get started</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-[13px] text-tp-text-secondary">
        Tech+ · You follow knowledge, not platforms.
      </footer>
    </div>
  );
};
