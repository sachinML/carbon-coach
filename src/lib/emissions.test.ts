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
