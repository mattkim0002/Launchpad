import { useState, useEffect, useCallback } from 'react';
import { storage, type UserProfile, type AppState } from '../../lib/storage';

export function useProfile() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isSetupComplete, setIsSetupComplete] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    storage.getAll().then((state) => {
      setProfile(state.profile ?? null);
      setIsSetupComplete(state.isSetupComplete ?? false);
      setLoading(false);
    });
  }, []);

  const saveProfile = useCallback(async (p: UserProfile) => {
    await storage.saveProfile(p);
    setProfile(p);
    setIsSetupComplete(true);
  }, []);

  return { profile, isSetupComplete, loading, saveProfile };
}

export function useAIUsage() {
  const [remaining, setRemaining] = useState<number>(10);

  const refresh = useCallback(() => {
    storage.canUseAI().then(({ remaining: r }) => setRemaining(r));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return { remaining, refresh };
}
