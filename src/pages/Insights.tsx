import React, { useState, useEffect } from 'react';
import { useStore } from '../lib/store';
import { getCoachActions } from '../lib/gemini';
import type { CoachAction } from '../lib/gemini';
import { Sparkles, DollarSign, Leaf, Trophy, RefreshCw, AlertCircle } from 'lucide-react';

export const Insights: React.FC = () => {
  const { state, getWeeklyStats } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actions, setActions] = useState<CoachAction[]>([]);

  // Load cached plan on mount
  useEffect(() => {
    const cached = localStorage.getItem('carbon_coach_last_insights_plan');
    if (cached) {
      try {
        setActions(JSON.parse(cached));
      } catch (e) {
        console.error('Error parsing cached insights plan', e);
      }
    }
  }, []);

  const handleGetPlan = async () => {
    setLoading(true);
    setError(null);

    // Prepare user's data for the coach
    const weeklyStats = getWeeklyStats();
    
    // Get logs for the last 7 days
    const today = new Date();
    const recentLogs = state.logs.filter(log => {
      const logDate = new Date(log.date);
      const diffTime = Math.abs(today.getTime() - logDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    });

    const payload = {
      weekly_total_co2e_kg: weeklyStats.total_kg,
      breakdown_by_category: weeklyStats.breakdown,
      detailed_logged_activities: recentLogs.flatMap(log => 
        log.rows.map(row => ({
          date: log.date,
          category: row.category,
          item: row.item,
          quantity: row.quantity,
          unit: row.unit,
          co2e_kg: row.co2e_kg
        }))
      )
    };

    try {
      const result = await getCoachActions(JSON.stringify(payload, null, 2));
      setActions(result);
      localStorage.setItem('carbon_coach_last_insights_plan', JSON.stringify(result));
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'An error occurred while generating insights.');
    } finally {
      setLoading(false);
    }
  };

  const difficultyColors = {
    easy: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    medium: 'bg-amber-50 text-amber-700 border-amber-100',
    hard: 'bg-rose-50 text-rose-700 border-rose-100'
  };

  const hasLogs = state.logs.some(l => l.rows.length > 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Personal Carbon Reduction Coach</h2>
            <p className="text-sm text-slate-500 mt-1">
              AI-driven savings recommendations tailored directly to your logged activities.
            </p>
          </div>
          
          <button
            onClick={handleGetPlan}
            disabled={loading || !hasLogs}
            className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition shrink-0 cursor-pointer disabled:cursor-not-allowed text-sm"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Cooking recommendations...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{actions.length > 0 ? 'Refresh Action Plan' : 'Generate Action Plan'}</span>
              </>
            )}
          </button>
        </div>

        {!hasLogs && (
          <div className="bg-amber-50 border border-amber-100 text-amber-800 rounded-xl p-4 flex items-start space-x-3 text-xs">
            <AlertCircle className="w-4.5 h-4.5 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <p className="font-semibold">Log activity first</p>
              <p className="mt-0.5">The AI Coach needs at least one logged activity in the last 7 days to run footprint calculations and build a custom plan.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-100 text-rose-700 rounded-xl p-4 flex items-start space-x-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Coach Action Failed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Recommendations Cards Grid */}
      {actions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {actions.map((act, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl border border-emerald-100 shadow-sm p-6 flex flex-col justify-between hover:border-emerald-300 transition duration-350 hover:shadow-md"
            >
              <div className="space-y-4">
                {/* Header Rank Badge & Difficulty */}
                <div className="flex justify-between items-center">
                  <span className="inline-flex items-center justify-center bg-emerald-600 text-white font-extrabold w-7 h-7 rounded-full text-sm">
                    {index + 1}
                  </span>
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase border tracking-wider ${
                      difficultyColors[act.difficulty]
                    }`}
                  >
                    {act.difficulty}
                  </span>
                </div>

                {/* Main Action Text */}
                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">{act.action}</h3>

                {/* Rationale / Why sentence */}
                <p className="text-sm text-slate-600 leading-relaxed italic">"{act.why}"</p>
              </div>

              {/* Savings Details Section */}
              <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-2 gap-4">
                <div className="bg-emerald-50/50 rounded-xl p-3 flex flex-col justify-between">
                  <div className="flex items-center text-emerald-700 text-xs font-bold space-x-1 uppercase tracking-wider mb-1">
                    <Leaf className="w-3.5 h-3.5" />
                    <span>CO₂ Saved</span>
                  </div>
                  <div className="text-xl font-black text-slate-900">
                    {act.co2_saved_kg_per_week} <span className="text-xs font-medium text-slate-500">kg/wk</span>
                  </div>
                </div>

                <div className="bg-emerald-50/50 rounded-xl p-3 flex flex-col justify-between">
                  <div className="flex items-center text-emerald-700 text-xs font-bold space-x-1 uppercase tracking-wider mb-1">
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>Rupees Saved</span>
                  </div>
                  <div className="text-xl font-black text-slate-900">
                    ₹{act.rupees_saved_per_month} <span className="text-xs font-medium text-slate-500">/mo</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        hasLogs && !loading && (
          <div className="bg-white border border-emerald-100 rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4">
            <Trophy className="w-12 h-12 text-emerald-600 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-lg">Action Plan Ready</h3>
              <p className="text-sm text-slate-500">
                You have logged footprints. Click "Generate Action Plan" to request Gemini Coach analysis.
              </p>
            </div>
          </div>
        )
      )}
    </div>
  );
};
