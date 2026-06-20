import { GoogleGenerativeAI } from '@google/generative-ai';
import { FACTORS } from '../data/emissionFactors';
import type { ActivityRow } from '../types';

export interface CoachAction {
  action: string;
  co2_saved_kg_per_week: number;
  rupees_saved_per_month: number;
  difficulty: 'easy' | 'medium' | 'hard';
  why: string;
}

/**
 * Gets the Gemini API Key from localStorage or environment variables.
 */
export function getGeminiApiKey(): string {
  const localKey = localStorage.getItem('carbon_coach_gemini_api_key');
  if (localKey) return localKey;
  return (import.meta.env.VITE_GEMINI_API_KEY as string) || '';
}

/**
 * Parses user's free text description into structured activity rows.
 */
export async function parseActivities(
  text: string,
  apiKey?: string
): Promise<Omit<ActivityRow, 'id' | 'date' | 'co2e_kg'>[]> {
  const key = apiKey || getGeminiApiKey();
  if (!key) {
    throw new Error('Gemini API Key is not configured. Please add your key in the settings.');
  }

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  const allowedKeys = [
    ...Object.keys(FACTORS.transport),
    ...Object.keys(FACTORS.food),
    ...Object.keys(FACTORS.appliance_watts),
    'grid_electricity',
  ].join(', ');

  const systemPrompt = `You convert a user's natural-language description of their day into structured activity rows.
Output ONLY a JSON array. No prose, no markdown fences.

Each row: { "category": "transport"|"food"|"electricity"|"other",
            "item": <canonical key from the ALLOWED KEYS list>,
            "quantity": <number>, 
            "unit": "km"|"serving"|"hour"|"kWh",
            "assumed": <true if you had to guess the quantity> }

Rules:
- Map synonyms and dish names to the closest ALLOWED KEY (e.g. "bike"->scooter_bike, "biryani"->chicken_biryani, "dal and rice"->dal_rice, "car"->petrol_car, "ac"->ac_1_5ton).
- NEVER output CO2 or emission numbers. Only the activity. Emissions are computed downstream.
- If a quantity is missing, choose a sensible default and set "assumed": true (e.g. 1 serving, 1 hour, 10 km for commute).
- If something doesn't map to any key, use category "other" with item "unknown".

ALLOWED KEYS:
${allowedKeys}

Example:
User: "drove 12 km to office, had a chicken biryani for lunch, AC ran about 5 hours"
Output: [
 {"category":"transport","item":"petrol_car","quantity":12,"unit":"km","assumed":false},
 {"category":"food","item":"chicken_biryani","quantity":1,"unit":"serving","assumed":false},
 {"category":"electricity","item":"ac_1_5ton","quantity":5,"unit":"hour","assumed":false}
]`;

  const response = await model.generateContent([
    { text: systemPrompt },
    { text: `User input to parse: "${text}"` },
  ]);

  const responseText = response.response.text();
  
  // Clean up any markdown code fences if Gemini returned them despite config
  const cleanJsonText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
  
  try {
    return JSON.parse(cleanJsonText);
  } catch (error) {
    console.error('Failed to parse Gemini JSON response:', responseText, error);
    throw new Error('The AI parser returned an invalid response format. Please try again.', { cause: error });
  }
}

/**
 * Gets personalized coaching actions from Gemini based on user's activity history.
 */
export async function getCoachActions(
  recentLogsJson: string,
  apiKey?: string
): Promise<CoachAction[]> {
  const key = apiKey || getGeminiApiKey();
  if (!key) {
    throw new Error('Gemini API Key is not configured. Please add your key in the settings.');
  }

  const genAI = new GoogleGenerativeAI(key);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  const systemPrompt = `You are a personal carbon-reduction coach for a user in India.
INPUT (JSON): the user's recent activity rows WITH already-computed co2e_kg, plus their
weekly total and a breakdown by category and item.

Produce the 3 highest-impact, realistic, specific actions for THIS user, targeting their
biggest contributors. Output ONLY JSON:
[ { "action": <short imperative>,
    "co2_saved_kg_per_week": <number>,
    "rupees_saved_per_month": <number or 0>,
    "difficulty": "easy"|"medium"|"hard",
    "why": <one sentence tied to their actual data> } ]

Rules:
- Do NOT invent or recompute emission factors. Derive savings ONLY by arithmetic on the
  co2e_kg values provided (e.g. "replacing 2 of 5 car commutes with metro saves X kg").
- Be concrete and India-aware (metro/local train/auto, cooking vs delivery, AC setpoint, etc.).
- Rank by impact. No generic tips that ignore their data.`;

  const response = await model.generateContent([
    { text: systemPrompt },
    { text: `Here is the user's carbon footprint data:\n${recentLogsJson}` },
  ]);

  const responseText = response.response.text();
  const cleanJsonText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(cleanJsonText);
  } catch (error) {
    console.error('Failed to parse Gemini Coach response:', responseText, error);
    throw new Error('The AI Coach returned an invalid response format. Please try again.', { cause: error });
  }
}
