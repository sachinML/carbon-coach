export type Category = 'transport' | 'food' | 'electricity' | 'other';

export interface ActivityRow {
  id: string;
  date: string;            // ISO
  category: Category;
  item: string;            // canonical key from the factor table
  quantity: number;
  unit: 'km' | 'serving' | 'hour' | 'kWh';
  co2e_kg: number;         // computed by the engine — NOT by the model
  assumed?: boolean;       // true if the parser had to guess quantity
  raw?: string;            // original text, for transparency
}

export interface DailyLog {
  date: string;
  rows: ActivityRow[];
  total_kg: number;
}

export interface UserState {
  logs: DailyLog[];
  goalKgPerDay?: number;
  streakDays: number;
}
