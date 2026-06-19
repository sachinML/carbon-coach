# Carbon Coach

**Carbon Coach** is a personal carbon footprint tracker and coaching web application designed to help individuals track, understand, and reduce their carbon footprint through localized Indian emission factors and plain-language logging.

---

## Key Features

1. **Natural Language Logging**: Log activities in plain text (e.g., *"drove 15km to office, had chicken biryani, ran AC 4 hours"*). Powered by `gemini-2.5-flash`.
2. **Deterministic Emissions Engine**: Mathematical calculations are run client-side using deterministic formulas rather than relying on LLM arithmetic to prevent hallucinations.
3. **India-Localized Factors**: Emits localized values reflecting the coal-heavy Indian power grid, local transportation modes (auto-rickshaws, metro, CNG), and composite Indian dishes (veg thali, biryani, paneer masala).
4. **Interactive Review**: Review and adjust parsed quantities and items. Calculations update instantly in real-time.
5. **AI Coach Recommendations**: Analyzes weekly footprint breakdown and returns 3 highest-impact, realistic actions with carbon and monetary (Rupees ₹) savings, difficulty ratings, and reasons tied directly to user data.
6. **Habit Streaks & Goals**: Set custom daily footprint targets and track logging streaks.
7. **Offline-first Persistence**: User logs, settings, and streaks are persisted in `localStorage`.

---

## Architecture: The "Grounding Split"

To ensure absolute credibility, the system implements a strict separation of concerns between artificial intelligence and math:

```
User free-text  ─▶  [Gemini: PARSER]  ─▶  structured rows {category,item,quantity,unit}
                                                │
                                                ▼
                              [Deterministic ENGINE: factor table × quantity]
                                                │  ← all CO₂ math happens HERE
                                                ▼
                         computed rows + totals + category breakdown (stored)
                                                │
                                                ▼
                              [Gemini: COACH]  ─▶  ranked actions w/ kg + ₹
                              (reasons OVER the numbers, never recomputes them)
```

- **Natural Language Parsing**: Done by Gemini, which maps messy input and synonyms to canonical keys.
- **Carbon Accounting**: Done by a deterministic client-side TypeScript module using standard equations.

---

## Emission Factors & Citations

- **Grid Electricity**: Localized at `0.71 kg CO₂e / kWh` based on the **Central Electricity Authority (CEA)** Grid Emission database for India.
- **Transportation**: Localized modes (metro, domestic flight, auto CNG, diesel/petrol cars, scooters) compiled from the **UK DEFRA / BEIS** Greenhouse Gas conversion factors.
- **Food Products**: Localized food items and composite Indian dishes mapped from **Our World in Data** (Poore & Nemecek meta-analysis).

Full calculations and references can be found in the **"How It Works"** page in the application.

---

## Getting Started

### 1. Prerequisites
- **Node.js**: Version 20.x or higher (LTS recommended)
- **NPM**: Version 10.x or higher

### 2. Installation
Clone the repository and install the dependencies:
```bash
cd carbon-coach
npm install
```

### 3. API Key Setup
The app uses Gemini API for parsing and coaching.
1. Create a free API key at [Google AI Studio](https://aistudio.google.com/).
2. You can configure this key inside the application's UI under **API Settings** (persisted in your browser's local storage).
3. Alternatively, create a `.env` file in the project root:
   ```env
   VITE_GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

### 4. Running Locally
Start the local development server:
```bash
npm run dev
```
Open your browser and navigate to the printed local URL (usually `http://localhost:5173`).

### 5. Running Tests
Run the unit test suite for the emissions engine:
```bash
npm run test
```

---

## Deployment (Vercel)

Build the production assets:
```bash
npm run build
```

To deploy using Vercel:
1. Install the Vercel CLI: `npm i -g vercel`
2. Run: `vercel` in the project directory.
3. Configure `VITE_GEMINI_API_KEY` in Vercel's environment variables.
# carbon-coach
