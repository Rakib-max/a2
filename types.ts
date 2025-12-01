export enum Priority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  createdAt: number;
  dueDate?: string; // ISO Date string
  subtasks: SubTask[];
  tags: string[];
}

export type FilterType = 'all' | 'active' | 'completed';
