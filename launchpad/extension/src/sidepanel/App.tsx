import React, { useState } from 'react';
import { useProfile } from './hooks/useStorage';
import ProfileSetup from './pages/ProfileSetup';
import Dashboard from './pages/Dashboard';
import ReviewScreen from './pages/ReviewScreen';
import type { SerializedField } from '../lib/fields';

type View = 'loading' | 'setup' | 'dashboard' | 'review';

export default function App() {
  const { profile, isSetupComplete, loading, saveProfile } = useProfile();
  const [view, setView] = useState<View>('loading');
  const [reviewFields, setReviewFields] = useState<SerializedField[]>([]);

  // Derive view from state
  React.useEffect(() => {
    if (!loading) {
      setView(isSetupComplete && profile ? 'dashboard' : 'setup');
    }
  }, [loading, isSetupComplete, profile]);

  if (view === 'loading') {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (view === 'setup') {
    return (
      <ProfileSetup
        existingProfile={profile}
        onComplete={async (p) => {
          await saveProfile(p);
          setView('dashboard');
        }}
      />
    );
  }

  if (view === 'review') {
    return (
      <ReviewScreen
        fields={reviewFields}
        onBack={() => setView('dashboard')}
      />
    );
  }

  return (
    <Dashboard
      profile={profile!}
      onReview={(fields) => {
        setReviewFields(fields);
        setView('review');
      }}
      onEditProfile={() => setView('setup')}
    />
  );
}
