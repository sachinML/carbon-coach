import React, { useState } from 'react';
import { parseActivities } from '../lib/gemini';
import { computeEmissions } from '../lib/emissions';
import { useStore } from '../lib/store';
import type { ActivityRow, Category } from '../types';
import { FACTORS } from '../data/emissionFactors';
import { Sparkles, Save, Plus, Trash2, Check, AlertCircle, RefreshCw } from 'lucide-react';

export const LogActivity: React.FC = () => {
  const { addLog } = useStore();
  
  // Date selector (default today)
  const [logDate, setLogDate] = useState(() => new Date().toISOString().split('T')[0]);
  
  // User plain text input
  const [textInput, setTextInput] = useState('');
  
  // States for parsing flow
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Parsed rows currently being edited/previewed
  const [previewRows, setPreviewRows] = useState<ActivityRow[]>([]);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Quick prompt suggestions
  const SUGGESTIONS = [
    "Drove 15km to office, had chicken biryani, ran AC 4 hours",
    "Had dal rice, veg thali, and walked 2 km",
    "Ran AC for 8 hours, laptop 5 hours, paneer butter masala for dinner",
    "Took metro for 22 km, domestic flight 450 km, beef serving"
  ];

  // Run the parser on text input
  const handleParse = async () => {
    if (!textInput.trim()) return;
    setLoading(true);
    setError(null);
    setSaveSuccess(false);

    try {
      // 1. Get raw parsed rows from Gemini
      const parsed = await parseActivities(textInput);
      
      // 2. Map to ActivityRow structure (adding id and date)
      const mapped: Omit<ActivityRow, 'co2e_kg'>[] = parsed.map((row, idx) => ({
        id: `raw-${idx}-${Date.now()}`,
        date: logDate,
        category: row.category,
        item: row.item,
        quantity: row.quantity,
        unit: row.unit,
        assumed: row.assumed,
        raw: textInput
      }));

      // 3. Deterministically compute emissions
      const result = computeEmissions(mapped);
      setPreviewRows(result.rows);
      } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'An error occurred while parsing your entry.');
      } finally {
      setLoading(false);
    }
  };

  // Handle editing a specific cell
  const handleEditRow = (id: string, field: keyof ActivityRow, value: string | number | boolean) => {
    setPreviewRows(prev => {
      const updated = prev.map(row => {
        if (row.id === id) {
          const updatedRow = { ...row, [field]: value };
          // If editing quantity/item/unit, recalculate co2e_kg
          // We will run computeEmissions on the individual row or update it
          return updatedRow;
        }
        return row;
      });

      // Recalculate all rows
      const result = computeEmissions(updated);
      return result.rows;
    });
  };

  // Add a new blank row manually
  const handleAddManualRow = () => {
    const defaultCategory: Category = 'transport';
    const defaultItem = Object.keys(FACTORS.transport)[0];
    const newRow: ActivityRow = {
      id: `manual-${Date.now()}`,
      date: logDate,
      category: defaultCategory,
      item: defaultItem,
      quantity: 1,
      unit: 'km',
      co2e_kg: 0,
      assumed: false
    };

    // Calculate emissions for the new row and add it
    setPreviewRows(prev => {
      const updated = [...prev, newRow];
      return computeEmissions(updated).rows;
    });
  };

  // Delete a preview row
  const handleDeleteRow = (id: string) => {
    setPreviewRows(prev => {
      const updated = prev.filter(r => r.id !== id);
      return computeEmissions(updated).rows;
    });
  };

  // Save parsed log to store
  const handleSaveLog = () => {
    if (previewRows.length === 0) return;
    
    // Ensure all rows are stamped with the correct date
    const datedRows = previewRows.map(row => ({
      ...row,
      date: logDate
    }));

    addLog(logDate, datedRows);
    
    // Reset state
    setPreviewRows([]);
    setTextInput('');
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 4000);
  };

  // Helper to get allowed items for a category
  const getAllowedItems = (category: Category) => {
    if (category === 'transport') return Object.keys(FACTORS.transport);
    if (category === 'food') return Object.keys(FACTORS.food);
    if (category === 'electricity') return [...Object.keys(FACTORS.appliance_watts), 'grid_electricity'];
    return ['unknown'];
  };

  // Helper to get allowed units for a category
  const getAllowedUnits = (category: Category): Array<'km' | 'serving' | 'hour' | 'kWh'> => {
    if (category === 'transport') return ['km'];
    if (category === 'food') return ['serving'];
    if (category === 'electricity') return ['hour', 'kWh'];
    return ['serving'];
  };

  // Totals for current preview
  const previewTotal = previewRows.reduce((sum, r) => sum + r.co2e_kg, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Log Daily Activities</h2>
          <p className="text-sm text-slate-500 mt-1">
            Describe your travel, meals, or electricity usage, and let Gemini structure them.
          </p>
        </div>

        {/* Date Selector & Suggestions */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-50 pt-4">
          <div className="flex items-center space-x-3">
            <label className="text-sm font-semibold text-slate-700">Date of Activity:</label>
            <input
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="rounded-lg border-slate-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-slate-800 text-sm px-3 py-1.5 border"
            />
          </div>
        </div>

        {/* AI Parse Area */}
        <div className="space-y-3">
          <textarea
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder='Describe your day in natural language... (e.g., "drove 15km to office in car, had paneer butter masala for dinner, AC ran for 3 hours")'
            rows={4}
            className="w-full rounded-xl border-slate-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-slate-800 p-4 border placeholder-slate-400 text-sm resize-y"
            disabled={loading}
          />

          {/* Prompt Suggestions */}
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion, idx) => (
              <button
                key={idx}
                onClick={() => setTextInput(suggestion)}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-full transition text-left"
                disabled={loading}
              >
                "{suggestion}"
              </button>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <button
              onClick={handleParse}
              disabled={loading || !textInput.trim()}
              className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-semibold px-5 py-2.5 rounded-xl shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Parsing with AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Parse Description</span>
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-100 text-rose-700 rounded-xl p-4 flex items-start space-x-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to Parse</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {saveSuccess && (
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl p-4 flex items-start space-x-3 text-sm">
            <Check className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
            <div>
              <p className="font-semibold">Log Saved Successfully</p>
              <p className="mt-0.5">Your entries for {new Date(logDate).toLocaleDateString()} have been saved and calculated.</p>
            </div>
          </div>
        )}
      </div>

      {/* Editor & Preview Area */}
      {previewRows.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-6">
          <div className="flex justify-between items-center border-b border-slate-50 pb-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Review Structured Calculations</h3>
              <p className="text-xs text-slate-500 mt-1">Review, refine, or add elements. Math recalculates dynamically.</p>
            </div>
            <button
              onClick={handleAddManualRow}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 border border-emerald-200 hover:border-emerald-300 rounded-md px-2.5 py-1.5 flex items-center space-x-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>
          </div>

          {/* Table of Rows */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider w-1/5">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider w-1/4">Item</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider w-1/5">Quantity</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase tracking-wider w-1/6">Unit</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-slate-400 uppercase tracking-wider w-1/6">Emissions (kg CO₂)</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase tracking-wider w-12">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((row) => (
                  <tr key={row.id} className={row.assumed ? 'bg-amber-50/20' : ''}>
                    {/* Category Selector */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={row.category}
                        onChange={(e) => {
                          const cat = e.target.value as Category;
                          const allowedItems = getAllowedItems(cat);
                          const allowedUnits = getAllowedUnits(cat);
                          // Reset item and unit to fit new category
                          handleEditRow(row.id, 'category', cat);
                          handleEditRow(row.id, 'item', allowedItems[0]);
                          handleEditRow(row.id, 'unit', allowedUnits[0]);
                        }}
                        className="rounded border-slate-200 text-xs text-slate-700 py-1 focus:border-emerald-500 focus:ring-emerald-500 border bg-transparent"
                      >
                        <option value="transport">Transport</option>
                        <option value="food">Food</option>
                        <option value="electricity">Electricity</option>
                        <option value="other">Other</option>
                      </select>
                    </td>

                    {/* Item Selector */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={row.item}
                        onChange={(e) => handleEditRow(row.id, 'item', e.target.value)}
                        className="rounded border-slate-200 text-xs text-slate-700 py-1 focus:border-emerald-500 focus:ring-emerald-500 max-w-[150px] border bg-transparent"
                      >
                        {getAllowedItems(row.category).map(item => (
                          <option key={item} value={item}>
                            {item.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Quantity Input */}
                    <td className="px-4 py-3 whitespace-nowrap text-right">
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={row.quantity}
                        onChange={(e) => handleEditRow(row.id, 'quantity', parseFloat(e.target.value) || 0)}
                        className="rounded border-slate-200 text-xs text-slate-700 py-1 px-2 focus:border-emerald-500 focus:ring-emerald-500 w-20 text-right border bg-transparent"
                      />
                    </td>

                    {/* Unit Selector */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={row.unit}
                        onChange={(e) => handleEditRow(row.id, 'unit', e.target.value)}
                        className="rounded border-slate-200 text-xs text-slate-700 py-1 focus:border-emerald-500 focus:ring-emerald-500 border bg-transparent"
                      >
                        {getAllowedUnits(row.category).map(unit => (
                          <option key={unit} value={unit}>
                            {unit}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Computed emissions (Read-only) */}
                    <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-slate-900 text-right">
                      {row.co2e_kg.toFixed(3)} kg
                    </td>

                    {/* Row delete */}
                    <td className="px-4 py-3 whitespace-nowrap text-center">
                      <button
                        onClick={() => handleDeleteRow(row.id)}
                        className="text-rose-500 hover:text-rose-700 p-1 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 border-t border-slate-50 pt-4 bg-slate-50 -mx-6 -mb-6 p-6 rounded-b-2xl">
            <div className="text-sm font-semibold text-slate-700">
              Computed Total: <span className="text-lg font-bold text-slate-900">{previewTotal.toFixed(3)} kg CO₂e</span>
            </div>
            <button
              onClick={handleSaveLog}
              className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-sm transition"
            >
              <Save className="w-4 h-4" />
              <span>Save Logs to Journal</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
