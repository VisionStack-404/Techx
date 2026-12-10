import React from 'react';
import { Bell, CheckCheck, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import { StickyXHeader } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { formatRelativeTime } from '../utils/intelligence';

export const NotificationsScreen: React.FC = () => {
  const {
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    preferences,
    updatePreferences,
    navigateTo,
  } = useTechPulse();

  return (
    <div className="w-full">
      <StickyXHeader
        title="Notifications"
        subtitle={`${unreadNotificationCount} unread`}
        onBack={() => navigateTo('home')}
        rightSlot={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              aria-label="Mark all notifications as read"
              className="p-2 rounded-full text-tp-text-secondary hover:text-tp-accent hover:bg-tp-hover-strong"
            >
              <CheckCheck className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={clearNotifications}
              aria-label="Clear all notifications"
              className="p-2 rounded-full text-tp-text-secondary hover:text-tp-danger hover:bg-tp-hover-strong"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        }
      >
        {/* Cadence / Frequency Tab Bar */}
        <div className="grid grid-cols-3 h-[44px] border-t border-tp-border/40">
          {(
            [
              { id: 'daily', label: 'Daily + Alerts' },
              { id: 'important_only', label: 'AI & Security' },
              { id: 'paused', label: 'Paused' },
            ] as const
          ).map((opt) => {
            const active = preferences.notificationFrequency === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void updatePreferences({ notificationFrequency: opt.id })}
                className="relative flex items-center justify-center hover:bg-tp-hover whitespace-nowrap"
              >
                <span
                  className={`text-[13px] ${
                    active ? 'font-bold text-tp-text' : 'font-medium text-tp-text-secondary'
                  }`}
                >
                  {opt.label}
                </span>
                {active && <span className="absolute bottom-0 w-14 h-1 rounded-full bg-tp-accent" />}
              </button>
            );
          })}
        </div>
      </StickyXHeader>

      {notifications.length === 0 ? (
        <div className="px-6 py-14 text-center space-y-2 border-b border-tp-border">
          <Bell className="w-7 h-7 text-tp-accent mx-auto" aria-hidden="true" />
          <p className="font-display text-xl font-extrabold text-tp-text">All caught up</p>
          <p className="text-[14px] text-tp-text-secondary max-w-sm mx-auto">
            Tech+ only notifies you for your daily briefing, major AI releases, and critical security advisories.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-tp-border">
          {notifications.map((n) => {
            const isSecurity = n.category.toLowerCase().includes('security');
            return (
              <article
                key={n.id}
                className={`px-4 py-3.5 flex gap-3 hover:bg-tp-hover transition-colors ${
                  !n.read ? 'bg-tp-accent/[0.04]' : ''
                }`}
              >
                <div className="w-10 flex justify-end pt-0.5 shrink-0">
                  {isSecurity ? (
                    <ShieldAlert className="w-6 h-6 text-tp-danger" aria-hidden="true" />
                  ) : (
                    <Sparkles className="w-6 h-6 text-tp-accent" aria-hidden="true" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[13px] text-tp-text-secondary">
                    <span>
                      <strong className="text-tp-accent">{n.category}</strong> ·{' '}
                      {formatRelativeTime(n.createdAt)}
                    </span>
                    {!n.read && (
                      <span className="text-[12px] font-bold text-tp-accent">New</span>
                    )}
                  </div>
                  <h2 className="text-[15px] font-bold text-tp-text">{n.title}</h2>
                  <p className="text-[14px] text-tp-text-secondary leading-[20px]">{n.body}</p>

                  <div className="pt-1 flex items-center gap-3">
                    {n.targetScreen && (
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          navigateTo(n.targetScreen!, n.targetId ? { storyId: n.targetId } : undefined);
                        }}
                        className="px-3.5 py-1 rounded-full bg-tp-accent text-white text-[13px] font-bold hover:bg-tp-accent-hover"
                      >
                        Open
                      </button>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="text-[13px] font-medium text-tp-text-secondary hover:text-tp-text"
                      >
                        Mark read
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
