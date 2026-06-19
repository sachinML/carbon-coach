import React from 'react';
import { FACTORS } from '../data/emissionFactors';
import { Leaf, Info, Zap, Car, BookOpen } from 'lucide-react';

export const HowItWorks: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Introduction Card */}
      <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
          <BookOpen className="w-5 h-5 text-emerald-600" />
          <span>Calculation Methodology & Sources</span>
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          The emissions in Carbon Coach are calculated deterministically on the client side using a pre-configured database of emission factors localized for India. 
          The AI models are used only for text parsing and coach recommendation, preventing hallucinations in math.
        </p>
      </div>

      {/* Equations Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center space-x-2">
            <Car className="w-4.5 h-4.5 text-emerald-600" />
            <span>Transport & Food Formulas</span>
          </h3>
          <div className="bg-emerald-50/50 p-4 rounded-xl font-mono text-xs text-emerald-800 space-y-2 border border-emerald-100">
            <p>Emissions (kg CO₂e) = Quantity × Emission Factor</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            For transport, we calculate based on passenger-kilometers. For food, we calculate per serving or individual unit.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center space-x-2">
            <Zap className="w-4.5 h-4.5 text-emerald-600" />
            <span>Electricity & Appliance Formulas</span>
          </h3>
          <div className="bg-emerald-50/50 p-4 rounded-xl font-mono text-xs text-emerald-800 space-y-2 border border-emerald-100">
            <p>kWh = (Appliance Wattage ÷ 1000) × Hours</p>
            <p>Emissions (kg CO₂e) = kWh × Grid Emission Factor</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Electricity consumption converts appliance watts and runtime into kilowatt-hours (kWh), which is then multiplied by the carbon intensity of the Indian electricity grid.
          </p>
        </div>
      </div>

      {/* Factor Tables */}
      <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-6">
        <h3 className="font-bold text-slate-900 flex items-center space-x-2">
          <Leaf className="w-4.5 h-4.5 text-emerald-600" />
          <span>India-Specific Carbon Factors Database</span>
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Transport */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-700 border-b pb-2 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
              <span>Transport (per passenger-km)</span>
            </h4>
            <div className="overflow-x-auto text-xs">
              <table className="min-w-full divide-y divide-slate-100">
                <thead>
                  <tr className="text-slate-400">
                    <th className="py-2 text-left font-medium">Mode</th>
                    <th className="py-2 text-right font-medium">kg CO₂e</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {Object.entries(FACTORS.transport).map(([key, val]) => (
                    <tr key={key}>
                      <td className="py-2 capitalize">{key.replace(/_/g, ' ')}</td>
                      <td className="py-2 text-right font-semibold">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Food */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-700 border-b pb-2 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Food (per serving)</span>
            </h4>
            <div className="overflow-x-auto text-xs">
              <table className="min-w-full divide-y divide-slate-100">
                <thead>
                  <tr className="text-slate-400">
                    <th className="py-2 text-left font-medium">Dish/Ingredient</th>
                    <th className="py-2 text-right font-medium">kg CO₂e</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {Object.entries(FACTORS.food).slice(0, 10).map(([key, val]) => (
                    <tr key={key}>
                      <td className="py-2 capitalize">{key.replace(/_/g, ' ')}</td>
                      <td className="py-2 text-right font-semibold">{val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Appliances & Grid */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-700 border-b pb-2 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Electricity & Appliances</span>
            </h4>
            <div className="overflow-x-auto text-xs space-y-4">
              <div>
                <p className="text-slate-500 mb-1">Grid Emissions Intensity:</p>
                <p className="font-bold text-slate-900 text-sm">
                  {FACTORS.electricity.grid_kg_per_kWh} kg CO₂e / kWh
                </p>
              </div>
              <table className="min-w-full divide-y divide-slate-100">
                <thead>
                  <tr className="text-slate-400">
                    <th className="py-2 text-left font-medium">Appliance</th>
                    <th className="py-2 text-right font-medium">Watts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {Object.entries(FACTORS.appliance_watts).map(([key, val]) => (
                    <tr key={key}>
                      <td className="py-2 capitalize">{key.replace(/_/g, ' ')}</td>
                      <td className="py-2 text-right font-semibold">{val} W</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Citations Card */}
      <div className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center space-x-2 text-sm">
          <Info className="w-4 h-4 text-emerald-600" />
          <span>Data Sources & References</span>
        </h3>
        <ul className="list-disc list-inside text-xs text-slate-500 space-y-2 leading-relaxed pl-2">
          <li>
            <strong className="text-slate-700">Central Electricity Authority (CEA)</strong>, Ministry of Power, Government of India: Baseline Carbon Dioxide Emission Database for the Indian Power Sector (Reflects coal-dominated grid avg of ~0.71–0.82 kg CO₂/kWh).
          </li>
          <li>
            <strong className="text-slate-700">UK DEFRA / BEIS Greenhouse Gas Conversion Factors</strong>: Standardized factors for combustion engines, car classifications, and airline passenger-kilometer indices.
          </li>
          <li>
            <strong className="text-slate-700">Our World in Data (Food Footprints)</strong>: Land-use and supply chain emission database (Poore & Nemecek meta-analysis) adapted for regional Indian dish compositions (e.g., Dal, Roti, Paneer).
          </li>
        </ul>
      </div>
    </div>
  );
};
