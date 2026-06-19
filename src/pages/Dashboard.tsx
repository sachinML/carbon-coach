import React, { useState } from 'react';
import { useStore } from '../lib/store';
import type { Category } from '../types';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Flame, Trash2, HelpCircle, ArrowRight, Award, Footprints } from 'lucide-react';

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { state, deleteLog, getWeeklyStats, setGoal, getTrendStats } = useStore();
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(state.goalKgPerDay?.toString() || '5');
  const [trendDays, setTrendDays] = useState<7 | 30>(7);

  const INDIAN_DAILY_AVG = 5;
  const weeklyStats = getWeeklyStats();
  const trendData = getTrendStats(trendDays);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLog = state.logs.find(l => l.date === todayStr);
  const todayTotal = todayLog ? todayLog.total_kg : 0;
  const dailyGoal = state.goalKgPerDay || 5;

  const pctOfGoal = Math.min(Math.round((todayTotal / dailyGoal) * 100), 999);

  // Category Color Map (Calm green palette theme)
  const COLORS: Record<Category, string> = {
    transport: '#059669',   // emerald-600
    food: '#10b981',        // emerald-500
    electricity: '#34d399', // emerald-400
    other: '#a7f3d0',       // emerald-200
  };

  const CATEGORY_LABELS: Record<Category, string> = {
    transport: 'Transport',
    food: 'Food',
    electricity: 'Appliances & Power',
    other: 'Other / Custom',
  };

  const pieData = Object.entries(weeklyStats.breakdown)
    .filter(([_, val]) => val > 0)
    .map(([key, val]) => ({
      name: CATEGORY_LABELS[key as Category],
      value: val,
      color: COLORS[key as Category],
    }));

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const g = parseFloat(goalInput);
    if (!isNaN(g) && g > 0) {
      setGoal(g);
      setEditingGoal(false);
    }
  };

  const hasLogs = state.logs.some(l => l.rows.length > 0);

  return (
    <div className="space-y-6">
      {/* Top Banner / Streak & Goal */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Today's Footprint Card */}
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Today's Footprint</h3>
            <div className="mt-4 flex items-baseline text-slate-900">
              <span className="text-4xl font-extrabold tracking-tight">{todayTotal}</span>
              <span className="ml-1 text-xl font-semibold text-slate-500">kg CO₂e</span>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              {todayTotal === 0 ? "You haven't logged today." : `Currently at ${pctOfGoal}% of your daily goal.`}
            </p>
          </div>
          
          <div className="mt-6">
            <div className="w-full bg-slate-100 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  todayTotal > dailyGoal ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(pctOfGoal, 100)}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center mt-2 text-xs text-slate-400">
              <span>0 kg</span>
              <span>Goal: {dailyGoal} kg</span>
            </div>
          </div>
        </div>

        {/* Streak Card */}
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm flex items-center justify-between">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Active Streak</h3>
            <div className="flex items-center space-x-2">
              <span className="text-4xl font-extrabold text-slate-900">{state.streakDays}</span>
              <span className="text-lg font-medium text-slate-600">days</span>
            </div>
            <p className="text-sm text-slate-500">
              {state.streakDays > 0 
                ? "Keep logging daily to lock in your streak!" 
                : "Log today to start your streak!"}
            </p>
          </div>
          <div className={`p-4 rounded-full ${state.streakDays > 0 ? 'bg-orange-50 text-orange-500 animate-pulse' : 'bg-slate-100 text-slate-400'}`}>
            <Flame className="w-10 h-10 fill-current" />
          </div>
        </div>

        {/* Daily Target Setting Card */}
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Daily Target</h3>
            {editingGoal ? (
              <form onSubmit={handleSaveGoal} className="mt-3 flex items-center space-x-2">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="block w-24 rounded-lg border-slate-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-slate-800 px-3 py-1.5 border"
                  required
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-3 py-1.5 rounded-lg text-sm"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingGoal(false)}
                  className="text-slate-400 hover:text-slate-600 text-sm font-medium px-2"
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="mt-3 flex items-baseline justify-between w-full">
                <div>
                  <span className="text-4xl font-extrabold text-slate-900">{dailyGoal}</span>
                  <span className="ml-1 text-lg font-medium text-slate-500">kg/day</span>
                </div>
                <button
                  onClick={() => {
                    setGoalInput(dailyGoal.toString());
                    setEditingGoal(true);
                  }}
                  className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 border border-emerald-200 hover:border-emerald-300 rounded-md px-2 py-1 transition"
                >
                  Change
                </button>
              </div>
            )}
            <div className="mt-4 flex items-center space-x-2 text-xs text-slate-400">
              <HelpCircle className="w-4 h-4 text-slate-300 shrink-0" />
              <span>Indian national per-capita daily average is ~5 kg.</span>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {!hasLogs ? (
        <div className="bg-gradient-to-br from-emerald-50/50 to-emerald-100/30 border border-emerald-100 rounded-2xl p-8 text-center space-y-6">
          <div className="inline-flex p-4 bg-emerald-100 rounded-full text-emerald-700">
            <Footprints className="w-12 h-12" />
          </div>
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-xl font-bold text-slate-950">Start Tracking Your Carbon Footprint</h2>
            <p className="text-sm text-slate-600">
              Log activities in plain language like "Drove 15km in my car, had veg thali for lunch" and see your impact in real-time.
            </p>
          </div>
          <div>
            <button
              onClick={() => onNavigate('log')}
              className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition"
            >
              <span>Log Your First Activity</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Analytics Grid */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly/Monthly Emissions Line Chart Trend */}
          <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-50 pb-4">
              <div>
                <h3 className="font-bold text-slate-950">Emissions Trend</h3>
                <p className="text-xs text-slate-400 mt-0.5">National avg benchmark at 5 kg</p>
              </div>
              <div className="flex items-center space-x-2">
                <select
                  value={trendDays}
                  onChange={(e) => setTrendDays(parseInt(e.target.value) as 7 | 30)}
                  className="rounded border-slate-200 text-xs text-slate-700 py-1 px-1 focus:border-emerald-500 focus:ring-emerald-500 border bg-transparent"
                >
                  <option value={7}>7 Days</option>
                  <option value={30}>30 Days</option>
                </select>
                <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-2 py-1 rounded">
                  {trendDays === 7 ? `Weekly: ${weeklyStats.total_kg} kg` : '30-Day Trend'}
                </span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 15, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="displayDate" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                  />
                  <ReferenceLine
                    y={INDIAN_DAILY_AVG}
                    stroke="#ef4444"
                    strokeDasharray="3 3"
                    label={{ value: 'India Avg (5 kg)', fill: '#ef4444', fontSize: 9, position: 'top' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total_kg"
                    stroke="#059669"
                    strokeWidth={2}
                    dot={{ fill: '#059669', r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown Donut */}
          <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4">
            <div className="border-b border-slate-50 pb-4">
              <h3 className="font-bold text-slate-950">Weekly Breakdown</h3>
            </div>
            {pieData.length === 0 ? (
              <div className="h-64 flex flex-col justify-center items-center text-slate-400 text-sm space-y-2">
                <Award className="w-8 h-8 text-slate-300" />
                <span>No emissions computed in the last 7 days.</span>
              </div>
            ) : (
              <div className="h-64 flex flex-col sm:flex-row items-center justify-around">
                <div className="w-full sm:w-1/2 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ background: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 w-full sm:w-1/2">
                  {pieData.map((item, index) => (
                    <div key={index} className="flex items-center space-x-2 text-xs">
                      <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                      <span className="font-medium text-slate-700 truncate">{item.name}</span>
                      <span className="text-slate-400">({item.value.toFixed(1)} kg)</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Today's Log List */}
          <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4 lg:col-span-2">
            <div className="flex justify-between items-center border-b border-slate-50 pb-4">
              <h3 className="font-bold text-slate-950">Today's Logs</h3>
              {todayLog && (
                <button
                  onClick={() => deleteLog(todayStr)}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Today</span>
                </button>
              )}
            </div>

            {!todayLog || todayLog.rows.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-sm">
                No activities logged today.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100">
                  <thead>
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Category</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider">Item</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Quantity</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider">Emissions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todayLog.rows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                          <span
                            className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium uppercase tracking-wider"
                            style={{
                              backgroundColor: `${COLORS[row.category]}15`,
                              color: COLORS[row.category],
                            }}
                          >
                            {row.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-slate-800">
                          {row.item.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-slate-500 text-right">
                          {row.quantity} {row.unit}
                          {row.assumed && (
                            <span className="ml-1 text-xs text-amber-500 bg-amber-50 px-1 rounded" title="Estimated value">
                              assumed
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-slate-800 text-right">
                          {row.co2e_kg} kg
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
