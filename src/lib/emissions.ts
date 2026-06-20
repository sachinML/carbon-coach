import type { ActivityRow, Category } from '../types';
import { FACTORS } from '../data/emissionFactors';

/**
 * Computes carbon emissions for a list of activity rows.
 * Takes rows missing co2e_kg, resolves they using standard emission factors,
 * and handles electricity conversions (watts * hours -> kWh -> co2e).
 */
export function computeEmissions(
  rows: Array<Omit<ActivityRow, 'co2e_kg'> & { co2e_kg?: number }>
): {
  rows: ActivityRow[];
  total_kg: number;
  breakdown: Record<Category, number>;
} {
  const computedRows: ActivityRow[] = [];
  let total_kg = 0;
  const breakdown: Record<Category, number> = {
    transport: 0,
    food: 0,
    electricity: 0,
    other: 0,
  };

  for (const row of rows) {
    let co2e_kg: number;

    if (row.category === 'transport') {
      const itemKey = row.item as keyof typeof FACTORS.transport;
      const factor = FACTORS.transport[itemKey] ?? 0;
      co2e_kg = row.quantity * factor;
    } else if (row.category === 'food') {
      const itemKey = row.item as keyof typeof FACTORS.food;
      const factor = FACTORS.food[itemKey] ?? 0;
      co2e_kg = row.quantity * factor;
    } else if (row.category === 'electricity') {
      if (row.unit === 'kWh') {
        co2e_kg = row.quantity * FACTORS.electricity.grid_kg_per_kWh;
      } else {
        const itemKey = row.item as keyof typeof FACTORS.appliance_watts;
        const watts = FACTORS.appliance_watts[itemKey] ?? 0;
        const kWh = (watts / 1000) * row.quantity;
        co2e_kg = kWh * FACTORS.electricity.grid_kg_per_kWh;
      }
    } else {
      // 'other' or unknown category/items
      co2e_kg = 0;
    }

    // Round to 3 decimal places for precision/clean display
    co2e_kg = Math.round(co2e_kg * 1000) / 1000;

    const completedRow: ActivityRow = {
      ...row,
      co2e_kg,
    } as ActivityRow;

    computedRows.push(completedRow);
    total_kg += co2e_kg;
    
    const cat = row.category as Category;
    breakdown[cat] = (breakdown[cat] || 0) + co2e_kg;
  }

  // Round total and breakdown to 3 decimal places
  total_kg = Math.round(total_kg * 1000) / 1000;
  for (const key of Object.keys(breakdown) as Category[]) {
    breakdown[key] = Math.round(breakdown[key] * 1000) / 1000;
  }

  return {
    rows: computedRows,
    total_kg,
    breakdown,
  };
}
