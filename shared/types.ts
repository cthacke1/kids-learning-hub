export type PublicKid = {
  id: string;
  nickname: string;
  avatar: string;
  ageOrGrade: string;
  hasPin: boolean;
};

export type ProgressSummary = {
  level: number | string | null;
  score: number | null;
  badges: string[];
  lastPlayed: string | null;
};

export type SavedProgress = ProgressSummary & {
  state: Record<string, unknown> | null;
  updatedAt: string | null;
};

export type ParentGameProgress = {
  id: string;
  title: string;
  progress: (ProgressSummary & { state?: Record<string, unknown> | null }) | null;
};

export type ParentKidReport = PublicKid & {
  games: ParentGameProgress[];
};

export type ParentReport = {
  kids: ParentKidReport[];
};

export type SessionBody = {
  parent: { id: string; email: string } | null;
  kid: PublicKid | null;
};

export type KidRecord = {
  id: string;
  nickname: string;
  avatar: string;
  ageOrGrade: string;
  pinHash: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProgressRecord = {
  level: number | string | null;
  score: number | null;
  badges: string[];
  state: Record<string, unknown> | null;
  lastPlayed: string;
  updatedAt: string;
};
