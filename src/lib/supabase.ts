import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type TaskStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Waiting'
  | 'Blocked'
  | 'Pending Review'
  | 'Completed';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export interface Task {
  id: string;
  organization: string;
  category: string;
  task_item: string;
  client_product: string;
  status: string;
  priority: string;
  deadline: string | null;
  progress: number;
  notes: string;
  last_updated: string;
  created_at: string;
}

export interface TaskInput {
  organization: string;
  category: string;
  task_item: string;
  client_product: string;
  status: string;
  priority: string;
  deadline: string | null;
  progress: number;
  notes: string;
}
