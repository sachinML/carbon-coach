import React, { createContext, useContext, useState, useEffect } from 'react';
import type { UserState, DailyLog, ActivityRow, Category } from '../types';
import { computeEmissions } from './emissions';

interface StoreContextType {
  state: UserState;
  addLog: (date: string, rows: Omit<ActivityRow, 'co2e_kg'>[]) => void;
  deleteLog: (date: string) => void;
  setGoal: (goal: number) => void;
  clearAllData: () => void;
  getWeeklyStats: () => {
    total_kg: number;
    breakdown: Record<Category, number>;
    dailyTotals: { date: string; displayDate: string; total_kg: number }[];
  };
  getTrendStats: (days: number) => { date: string; displayDate: string; total_kg: number }[];
}

const DEFAULT_STATE: UserState = {
  logs: [],
  goalKgPerDay: 5,
  streakDays: 0,
};

const StoreContext = createContext<StoreContextType | undefined>(undefined);

function calculateStreak(logs: DailyLog[]): number {
  if (logs.length === 0) return 0;

  // Filter logs with actual entries and sort descending (latest first)
  const loggedDates = Array.from(new Set(
    logs
      .filter(l => l.rows.length > 0)
      .map(l => l.date)
  )).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  if (loggedDates.length === 0) return 0;

  const todayStr = new Date().toISOString().split('T')[0];
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];

  const latestLogDateStr = loggedDates[0];

  // If latest log is neither today nor yesterday, streak is broken
  if (latestLogDateStr !== todayStr && latestLogDateStr !== yesterdayStr) {
    return 0;
  }

  let streak = 1;
  let currentDate = new Date(latestLogDateStr);

  for (let i = 1; i < loggedDates.length; i++) {
    const prevDateStr = loggedDates[i];
    const prevDate = new Date(prevDateStr);

    const diffTime = Math.abs(currentDate.getTime() - prevDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak++;
      currentDate = prevDate;
    } else if (diffDays > 1) {
      break;
    }
  }

  return streak;
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<UserState>(() => {
    const saved = localStorage.getItem('carbon_coach_user_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Ensure structure is correct
        return {
          logs: parsed.logs || [],
          goalKgPerDay: parsed.goalKgPerDay !== undefined ? parsed.goalKgPerDay : 5,
          streakDays: parsed.streakDays || 0,
        };
      } catch (e) {
        console.error('Error parsing saved UserState, falling back to default', e);
        return DEFAULT_STATE;
      }
    }
    return DEFAULT_STATE;
  });

  // Save state whenever it changes
  useEffect(() => {
    localStorage.setItem('carbon_coach_user_state', JSON.stringify(state));
  }, [state]);

  const addLog = (date: string, inputRows: Omit<ActivityRow, 'co2e_kg'>[]) => {
    setState(prevState => {
      // Compute emissions for these rows
      const { rows: newRows } = computeEmissions(inputRows);

      // Check if we already have a log for this date
      const existingLogIndex = prevState.logs.findIndex(l => l.date === date);
      const updatedLogs = [...prevState.logs];

      if (existingLogIndex >= 0) {
        // Merge or replace rows? For ease, let's append these rows to the existing ones
        const mergedRows = [...updatedLogs[existingLogIndex].rows, ...newRows];
        // Recalculate totals for the day
        const { rows: recalculatedRows, total_kg: newDayTotal } = computeEmissions(mergedRows);
        
        updatedLogs[existingLogIndex] = {
          date,
          rows: recalculatedRows,
          total_kg: newDayTotal,
        };
      } else {
        // Create new daily log
        const { rows: recalculatedRows, total_kg: newDayTotal } = computeEmissions(newRows);
        updatedLogs.push({
          date,
          rows: recalculatedRows,
          total_kg: newDayTotal,
        });
      }

      const streakDays = calculateStreak(updatedLogs);

      return {
        ...prevState,
        logs: updatedLogs,
        streakDays,
      };
    });
  };

  const deleteLog = (date: string) => {
    setState(prevState => {
      const updatedLogs = prevState.logs.filter(l => l.date !== date);
      const streakDays = calculateStreak(updatedLogs);
      return {
        ...prevState,
        logs: updatedLogs,
        streakDays,
      };
    });
  };

  const setGoal = (goalKgPerDay: number) => {
    setState(prevState => ({
      ...prevState,
      goalKgPerDay,
    }));
  };

  const clearAllData = () => {
    setState(DEFAULT_STATE);
  };

  const getWeeklyStats = () => {
    const today = new Date();
    // Retrieve past 7 days chronologically
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(today.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    let total_kg = 0;
    const breakdown: Record<Category, number> = {
      transport: 0,
      food: 0,
      electricity: 0,
      other: 0,
    };

    const dailyTotals = last7Days.map(dateStr => {
      const log = state.logs.find(l => l.date === dateStr);
      const dayTotal = log ? log.total_kg : 0;
      total_kg += dayTotal;

      if (log) {
        log.rows.forEach(row => {
          const cat = row.category as Category;
          breakdown[cat] = (breakdown[cat] || 0) + row.co2e_kg;
        });
      }

      // Format date label for charts e.g., "Jun 20"
      const dateObj = new Date(dateStr);
      const displayDate = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      return {
        date: dateStr,
        displayDate,
        total_kg: dayTotal,
      };
    });

    // Round breakdown values
    total_kg = Math.round(total_kg * 1000) / 1000;
    Object.keys(breakdown).forEach(key => {
      const cat = key as Category;
      breakdown[cat] = Math.round(breakdown[cat] * 1000) / 1000;
    });

    return {
      total_kg,
      breakdown,
      dailyTotals,
    };
  };
  const getTrendStats = (days: number) => {
    const today = new Date();
    const lastNDays = Array.from({ length: days }).map((_, i) => {
      const d = new Date();
      d.setDate(today.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return lastNDays.map(dateStr => {
      const log = state.logs.find(l => l.date === dateStr);
      const dayTotal = log ? log.total_kg : 0;

      const dateObj = new Date(dateStr);
      const displayDate = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      return {
        date: dateStr,
        displayDate,
        total_kg: dayTotal,
      };
    });
  };

  return (
    <StoreContext.Provider
      value={{
        state,
        addLog,
        deleteLog,
        setGoal,
        clearAllData,
        getWeeklyStats,
        getTrendStats,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useStore = () => {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
