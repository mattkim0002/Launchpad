export interface WorkExperience {
  id: string;
  company: string;
  title: string;
  startDate: string; // "2022-01"
  endDate: string; // "2024-03" or "present"
  description: string;
}

export interface Education {
  id: string;
  school: string;
  degree: string;
  field: string;
  graduationDate: string;
  gpa?: string;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    zip: string;
    country: string;
  };
  linkedinUrl?: string;
  portfolioUrl?: string;
  resumeText: string;
  workExperience: WorkExperience[];
  education: Education[];
  skills: string[];
  visaSponsorship: boolean;
  authorizedToWork: boolean;
  willingToRelocate: boolean;
  expectedSalary?: string;
  gender?: string;
  ethnicity?: string;
  veteranStatus?: string;
  disabilityStatus?: string;
}

export interface AppState {
  profile: UserProfile | null;
  isSetupComplete: boolean;
  userId: string;
  dailyAICount: number;
  dailyAICountDate: string; // "2026-03-21"
}

const AI_DAILY_LIMIT = 10;

function today(): string {
  return new Date().toISOString().split('T')[0];
}

export const storage = {
  async get<K extends keyof AppState>(key: K): Promise<AppState[K] | undefined> {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key] as AppState[K] | undefined);
      });
    });
  },

  async set<K extends keyof AppState>(key: K, value: AppState[K]): Promise<void> {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, resolve);
    });
  },

  async getAll(): Promise<Partial<AppState>> {
    return new Promise((resolve) => {
      chrome.storage.local.get(null, (result) => {
        resolve(result as Partial<AppState>);
      });
    });
  },

  async saveProfile(profile: UserProfile): Promise<void> {
    await Promise.all([
      this.set('profile', profile),
      this.set('isSetupComplete', true),
    ]);
  },

  async ensureUserId(): Promise<string> {
    const existing = await this.get('userId');
    if (existing) return existing;
    const id = crypto.randomUUID();
    await this.set('userId', id);
    return id;
  },

  async canUseAI(): Promise<{ allowed: boolean; remaining: number }> {
    const [count, date] = await Promise.all([
      this.get('dailyAICount'),
      this.get('dailyAICountDate'),
    ]);

    const todayStr = today();
    const currentCount = date === todayStr ? (count ?? 0) : 0;
    const remaining = AI_DAILY_LIMIT - currentCount;

    return { allowed: remaining > 0, remaining };
  },

  async incrementAICount(): Promise<void> {
    const [count, date] = await Promise.all([
      this.get('dailyAICount'),
      this.get('dailyAICountDate'),
    ]);

    const todayStr = today();
    const currentCount = date === todayStr ? (count ?? 0) : 0;

    await Promise.all([
      this.set('dailyAICount', currentCount + 1),
      this.set('dailyAICountDate', todayStr),
    ]);
  },
};
