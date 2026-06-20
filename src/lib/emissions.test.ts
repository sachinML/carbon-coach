import { describe, it, expect } from 'vitest';
import { computeEmissions } from './emissions';

describe('computeEmissions', () => {
  it('should calculate transport emissions correctly (petrol_car)', () => {
    const input = [
      {
        id: '1',
        date: new Date().toISOString(),
        category: 'transport' as const,
        item: 'petrol_car',
        quantity: 10,
        unit: 'km' as const,
      },
    ];

    const result = computeEmissions(input);
    expect(result.rows[0].co2e_kg).toBe(1.8); // 10 * 0.18
    expect(result.total_kg).toBe(1.8);
    expect(result.breakdown.transport).toBe(1.8);
    expect(result.breakdown.food).toBe(0);
  });

  it('should calculate food emissions correctly (chicken_biryani)', () => {
    const input = [
      {
        id: '2',
        date: new Date().toISOString(),
        category: 'food' as const,
        item: 'chicken_biryani',
        quantity: 2,
        unit: 'serving' as const,
      },
    ];

    const result = computeEmissions(input);
    expect(result.rows[0].co2e_kg).toBe(2.6); // 2 * 1.3
    expect(result.total_kg).toBe(2.6);
    expect(result.breakdown.food).toBe(2.6);
  });

  it('should calculate electricity emissions correctly (ac_1_5ton)', () => {
    const input = [
      {
        id: '3',
        date: new Date().toISOString(),
        category: 'electricity' as const,
        item: 'ac_1_5ton',
        quantity: 4, // 4 hours
        unit: 'hour' as const,
      },
    ];

    const result = computeEmissions(input);
    // wattage for ac_1_5ton = 1500W
    // kWh = (1500 / 1000) * 4 = 6 kWh
    // co2 = 6 * 0.71 = 4.26 kg
    expect(result.rows[0].co2e_kg).toBe(4.26);
    expect(result.total_kg).toBe(4.26);
    expect(result.breakdown.electricity).toBe(4.26);
  });

  it('should calculate direct kWh electricity emissions correctly', () => {
    const input = [
      {
        id: '4',
        date: new Date().toISOString(),
        category: 'electricity' as const,
        item: 'grid_electricity',
        quantity: 10, // 10 kWh
        unit: 'kWh' as const,
      },
    ];

    const result = computeEmissions(input);
    // 10 * 0.71 = 7.1 kg
    expect(result.rows[0].co2e_kg).toBe(7.1);
    expect(result.total_kg).toBe(7.1);
    expect(result.breakdown.electricity).toBe(7.1);
  });

  it('should handle other/unknown items by returning 0 emissions', () => {
    const input = [
      {
        id: '5',
        date: new Date().toISOString(),
        category: 'other' as const,
        item: 'unknown_item',
        quantity: 5,
        unit: 'serving' as const,
      },
    ];

    const result = computeEmissions(input);
    expect(result.rows[0].co2e_kg).toBe(0);
    expect(result.total_kg).toBe(0);
    expect(result.breakdown.other).toBe(0);
  });

  it('should compute combined total and breakdown for multiple items', () => {
    const input = [
      {
        id: '1',
        date: new Date().toISOString(),
        category: 'transport' as const,
        item: 'petrol_car',
        quantity: 15, // 15 * 0.18 = 2.7
        unit: 'km' as const,
      },
      {
        id: '2',
        date: new Date().toISOString(),
        category: 'food' as const,
        item: 'chicken_biryani',
        quantity: 1, // 1.3
        unit: 'serving' as const,
      },
      {
        id: '3',
        date: new Date().toISOString(),
        category: 'electricity' as const,
        item: 'fan',
        quantity: 10, // 70W * 10 hrs = 700 Wh = 0.7 kWh. 0.7 * 0.71 = 0.497
        unit: 'hour' as const,
      },
    ];

    const result = computeEmissions(input);
    // Total = 2.7 + 1.3 + 0.497 = 4.497 kg
    expect(result.total_kg).toBe(4.497);
    expect(result.breakdown.transport).toBe(2.7);
    expect(result.breakdown.food).toBe(1.3);
    expect(result.breakdown.electricity).toBe(0.497);
  });
});

const makeRow = (
  category: 'transport' | 'food' | 'electricity' | 'other',
  item: string,
  quantity: number,
  unit: 'km' | 'serving' | 'hour' | 'kWh',
) => ({ id: 'test-id', date: '2026-01-01', category, item, quantity, unit });

describe('computeEmissions — transport', () => {
  it('computes petrol car emissions (factor × km)', () => {
    const { rows } = computeEmissions([makeRow('transport', 'petrol_car', 10, 'km')]);
    expect(rows[0].co2e_kg).toBeCloseTo(1.8, 3); // 10 × 0.18
  });

  it('scales linearly with quantity', () => {
    const { rows } = computeEmissions([makeRow('transport', 'petrol_car', 20, 'km')]);
    expect(rows[0].co2e_kg).toBeCloseTo(3.6, 3); // 20 × 0.18
  });

  it('treats walking/cycling as zero', () => {
    const { rows } = computeEmissions([makeRow('transport', 'walk_cycle', 5, 'km')]);
    expect(rows[0].co2e_kg).toBe(0);
  });

  it('uses the lower factor for metro', () => {
    const { rows } = computeEmissions([makeRow('transport', 'metro', 20, 'km')]);
    expect(rows[0].co2e_kg).toBeCloseTo(0.6, 3); // 20 × 0.03
  });
});

describe('computeEmissions — food', () => {
  it('computes a composite dish from a fixed factor', () => {
    const { rows } = computeEmissions([makeRow('food', 'chicken_biryani', 1, 'serving')]);
    expect(rows[0].co2e_kg).toBeCloseTo(1.3, 3);
  });

  it('computes multiple servings', () => {
    const { rows } = computeEmissions([makeRow('food', 'dal_serving', 2, 'serving')]);
    expect(rows[0].co2e_kg).toBeCloseTo(0.5, 3); // 2 × 0.25
  });
});

describe('computeEmissions — electricity (unit conversion)', () => {
  it('converts appliance hours to kWh and applies the grid factor', () => {
    const { rows } = computeEmissions([makeRow('electricity', 'ac_1_5ton', 5, 'hour')]);
    // 1500 W → 1.5 kW × 5 h = 7.5 kWh × 0.71 = 5.325
    expect(rows[0].co2e_kg).toBeCloseTo(5.325, 3);
  });

  it('handles a low-wattage appliance', () => {
    const { rows } = computeEmissions([makeRow('electricity', 'fan', 10, 'hour')]);
    // 70 W → 0.07 kW × 10 h = 0.7 kWh × 0.71 = 0.497
    expect(rows[0].co2e_kg).toBeCloseTo(0.497, 3);
  });
});

describe('computeEmissions — totals and breakdown', () => {
  const input = [
    makeRow('transport', 'petrol_car', 10, 'km'),     // 1.8
    makeRow('food', 'chicken_biryani', 1, 'serving'), // 1.3
    makeRow('electricity', 'ac_1_5ton', 5, 'hour'),   // 5.325
  ];

  it('sums all rows into the total', () => {
    const { total_kg } = computeEmissions(input);
    expect(total_kg).toBeCloseTo(8.425, 3); // 1.8 + 1.3 + 5.325
  });

  it('groups emissions by category', () => {
    const { breakdown } = computeEmissions(input);
    expect(breakdown.transport).toBeCloseTo(1.8, 3);
    expect(breakdown.food).toBeCloseTo(1.3, 3);
    expect(breakdown.electricity).toBeCloseTo(5.325, 3);
  });

  it('sums multiple rows within the same category', () => {
    const { breakdown } = computeEmissions([
      makeRow('transport', 'petrol_car', 10, 'km'), // 1.8
      makeRow('transport', 'metro', 20, 'km'),      // 0.6
    ]);
    expect(breakdown.transport).toBeCloseTo(2.4, 3);
  });
});

describe('computeEmissions — edge cases', () => {
  it('returns a zero total for empty input', () => {
    const { total_kg, rows } = computeEmissions([]);
    expect(total_kg).toBe(0);
    expect(rows).toHaveLength(0);
  });

  it('does not throw on an unknown item', () => {
    expect(() =>
      computeEmissions([makeRow('other', 'unknown', 1, 'serving')]),
    ).not.toThrow();
  });

  it('treats an unknown item as zero emissions', () => {
    const { rows } = computeEmissions([makeRow('other', 'unknown', 1, 'serving')]);
    expect(rows[0].co2e_kg).toBe(0);
  });
});
