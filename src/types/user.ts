// User types for the application

export interface User {
  id: string;
  email: string;
  name: string;
  username?: string;
  picture?: string;
  /** The photo the person or an evaluation manager uploaded; never the Auth0 picture. */
  photo_url?: string | null;
  bio?: string;
  location?: string;
  website?: string;
  joinedDate: string;
  /** When the account was created on this site, from the server. */
  created_at?: string;
  lastLoginDate?: string;
  isActive: boolean;
  emailVerified: boolean;
  role: "user" | "admin" | "moderator";
  /** Whether the models in this user's comparisons may search the web first (Settings; on by default). */
  web_search?: boolean;
  preferences: UserPreferences;
  stats: UserStats;
}

export interface UserPreferences {
  theme: "light" | "dark" | "system";
  notifications: {
    email: boolean;
    push: boolean;
    challengeUpdates: boolean;
    submissionResults: boolean;
    leaderboardChanges: boolean;
  };
  privacy: {
    profileVisible: boolean;
    showEmail: boolean;
    showStats: boolean;
  };
}

export interface UserStats {
  totalSubmissions: number;
  activeChallenges: number;
  completedChallenges: number;
  bestRanking: number | null;
  averageRanking: number | null;
  totalPoints: number;
  achievements: Achievement[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedDate: string;
  category: "submission" | "ranking" | "challenge" | "special";
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  username?: string;
  picture?: string;
  bio?: string;
  location?: string;
  website?: string;
  joinedDate: string;
  stats: UserStats;
  recentSubmissions: UserSubmission[];
  achievements: Achievement[];
}

export interface UserSubmission {
  id: string;
  challengeId: string;
  challengeTitle: string;
  modelName: string;
  teamName: string;
  rank: number | null;
  score: number;
  submissionDate: string;
  status: "processing" | "evaluated" | "failed";
}

export interface UserUpdateRequest {
  name?: string;
  username?: string;
  bio?: string;
  location?: string;
  website?: string;
  picture?: string;
  web_search?: boolean;
}

export interface UserPreferencesUpdateRequest {
  theme?: "light" | "dark" | "system";
  notifications?: {
    email?: boolean;
    push?: boolean;
    challengeUpdates?: boolean;
    submissionResults?: boolean;
    leaderboardChanges?: boolean;
  };
  privacy?: {
    profileVisible?: boolean;
    showEmail?: boolean;
    showStats?: boolean;
  };
}

export interface UserSearchFilters {
  search?: string;
  role?: "user" | "admin" | "moderator";
  isActive?: boolean;
  sortBy?: "name" | "joinedDate" | "totalSubmissions" | "bestRanking";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface UserListItem {
  id: string;
  name: string;
  username?: string;
  picture?: string;
  totalSubmissions: number;
  bestRanking: number | null;
  joinedDate: string;
  isActive: boolean;
}

export interface UserNotification {
  id: string;
  userId: string;
  type:
    | "challenge_update"
    | "submission_result"
    | "leaderboard_change"
    | "achievement"
    | "general";
  title: string;
  message: string;
  isRead: boolean;
  createdDate: string;
  actionUrl?: string;
}

/** Counts of the signed-in user's own activity, for their profile. */
export interface UserActivity {
  votes: number;
  challenges_voted_in: number;
  /** Their questions accepted into other people's evaluations. */
  questions_accepted: number;
  evaluations_created: number;
}
