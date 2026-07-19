export interface Goal {
  id: string;
  text: string;
  category: 'business' | 'personal';
  createdAt: number;
  completed: boolean;
  completedAt?: number;
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
  createdAt: number;
  completedAt?: number;
  category: 'business' | 'personal';
  goalId?: string;
  dueDate?: string;
  status?: 'todo' | 'in-progress' | 'in-review' | 'done';
}

export interface FrictionLogEntry {
  taskId: string;
  reason: string;
  timestamp: number;
}

export interface UserProfile {
  email: string;
  username: string;
  profilePic: string;
}

export interface AppStats {
  lifetimeCompleted?: number; // legacy
  businessCompleted: number;
  personalCompleted: number;
  currentStreak: number;
  lastCompletedDate: string | null;
}

