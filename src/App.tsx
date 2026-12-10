/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TechPulseProvider, useTechPulse } from './context/TechPulseContext';
import { CommunityScreen } from './screens/CommunityScreen';
import { DailyBriefingScreen } from './screens/DailyBriefingScreen';
import { DeepDiveScreen } from './screens/DeepDiveScreen';
import { ExploreScreen } from './screens/ExploreScreen';
import { HomeFeedScreen } from './screens/HomeFeedScreen';
import { InterestSelectionScreen } from './screens/InterestSelectionScreen';
import { NewsDetailScreen } from './screens/NewsDetailScreen';
import { NewToolsScreen } from './screens/NewToolsScreen';
import { NotificationsScreen } from './screens/NotificationsScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { SavedKnowledgeScreen } from './screens/SavedKnowledgeScreen';
import { SearchScreen } from './screens/SearchScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SocialFollowScreen } from './screens/SocialFollowScreen';
import { SourceVerificationScreen } from './screens/SourceVerificationScreen';
import { SplashScreen } from './screens/SplashScreen';
import { TrendingScreen } from './screens/TrendingScreen';
import { UserProfileScreen } from './screens/UserProfileScreen';

function ScreenRouter() {
  const { screen } = useTechPulse();

  if (screen === 'splash') return <SplashScreen />;
  if (screen === 'onboarding') return <OnboardingScreen />;
  if (screen === 'interests') return <InterestSelectionScreen />;

  const renderAppView = () => {
    switch (screen) {
      case 'home':
        return <HomeFeedScreen />;
      case 'detail':
        return <NewsDetailScreen />;
      case 'explore':
        return <ExploreScreen />;
      case 'briefing':
        return <DailyBriefingScreen />;
      case 'deep_dive':
        return <DeepDiveScreen />;
      case 'trending':
        return <TrendingScreen />;
      case 'tools':
        return <NewToolsScreen />;
      case 'verification':
        return <SourceVerificationScreen />;
      case 'search':
        return <SearchScreen />;
      case 'saved':
        return <SavedKnowledgeScreen />;
      case 'community':
        return <CommunityScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'profile':
        return <ProfileScreen />;
      case 'followers':
        return <SocialFollowScreen />;
      case 'user_profile':
        return <UserProfileScreen />;
      case 'settings':
        return <SettingsScreen />;
      default:
        return <HomeFeedScreen />;
    }
  };

  return <AppShell>{renderAppView()}</AppShell>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <TechPulseProvider>
        <ScreenRouter />
        <OfflineIndicator />
      </TechPulseProvider>
    </ErrorBoundary>
  );
}
