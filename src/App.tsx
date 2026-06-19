import React, { useState, useEffect } from 'react';
import { StoreProvider } from './lib/store';
import { Dashboard } from './pages/Dashboard';
import { LogActivity } from './pages/LogActivity';
import { Insights } from './pages/Insights';
import { HowItWorks } from './pages/HowItWorks';
import { getGeminiApiKey } from './lib/gemini';
import {
  LayoutDashboard,
  ClipboardEdit,
  Lightbulb,
  BookOpen,
  Settings,
  Leaf,
  Menu,
  X,
  Key,
  AlertCircle,
  HelpCircle
} from 'lucide-react';

const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);

  // Check if Gemini key is configured
  useEffect(() => {
    const key = getGeminiApiKey();
    setHasKey(!!key);
    setApiKeyInput(key);
  }, []);

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKeyInput.trim()) {
      localStorage.setItem('carbon_coach_gemini_api_key', apiKeyInput.trim());
      setHasKey(true);
      setSettingsOpen(false);
    } else {
      localStorage.removeItem('carbon_coach_gemini_api_key');
      setHasKey(false);
      setSettingsOpen(false);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'log', label: 'Log Activity', icon: ClipboardEdit },
    { id: 'insights', label: 'AI Insights', icon: Lightbulb },
    { id: 'how-it-works', label: 'How It Works', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Mobile Header */}
      <header className="md:hidden bg-emerald-800 text-white px-4 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center space-x-2">
          <Leaf className="w-6 h-6 fill-current text-emerald-400" />
          <span className="font-extrabold text-lg tracking-tight">Carbon Coach</span>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-1 hover:bg-emerald-700 rounded-lg transition"
            title="API Key Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 hover:bg-emerald-700 rounded-lg transition"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-emerald-950 text-emerald-100 flex flex-col justify-between transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:inset-auto ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full justify-between">
          <div>
            {/* Header */}
            <div className="p-6 border-b border-emerald-900/50 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Leaf className="w-7 h-7 fill-current text-emerald-400 shrink-0" />
                <span className="font-black text-xl tracking-tight text-white">Carbon Coach</span>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="md:hidden p-1 hover:bg-emerald-900 rounded text-emerald-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation links */}
            <nav className="p-4 space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCurrentPage(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-emerald-800 text-white shadow-sm'
                        : 'hover:bg-emerald-900/60 text-emerald-200/80 hover:text-emerald-100'
                    }`}
                  >
                    <Icon className={`w-5 h-5 ${active ? 'text-emerald-400' : 'text-emerald-400/60'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Footer Settings & Key Configuration */}
          <div className="p-4 border-t border-emerald-900/50 space-y-2">
            {!hasKey && (
              <div className="bg-amber-950/40 border border-amber-900/40 rounded-xl p-3 flex items-start space-x-2 text-xs text-amber-200">
                <AlertCircle className="w-4.5 h-4.5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Gemini Key Missing</p>
                  <p className="mt-0.5 text-amber-300/80">Parsing/Coaching disabled.</p>
                </div>
              </div>
            )}

            <button
              onClick={() => setSettingsOpen(true)}
              className="w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-emerald-200 hover:text-white hover:bg-emerald-900/60 transition cursor-pointer"
            >
              <Settings className="w-5 h-5 text-emerald-400/60" />
              <span>API Settings</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 max-w-5xl mx-auto w-full overflow-y-auto">
        {/* Missing API Key global banner */}
        {!hasKey && currentPage !== 'how-it-works' && (
          <div className="mb-6 bg-amber-50 border border-amber-100 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 text-sm text-amber-800 shadow-sm">
            <div className="flex items-start sm:items-center space-x-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold">Gemini API Key Required:</span> Enter your key in API Settings to activate natural language logging and personalized coach advice.
              </div>
            </div>
            <button
              onClick={() => setSettingsOpen(true)}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold px-3 py-1.5 rounded-lg text-xs shrink-0 shadow-sm transition"
            >
              Configure Key
            </button>
          </div>
        )}

        {/* Page Routing */}
        <div className="transition-all duration-150">
          {currentPage === 'dashboard' && <Dashboard onNavigate={setCurrentPage} />}
          {currentPage === 'log' && <LogActivity />}
          {currentPage === 'insights' && <Insights />}
          {currentPage === 'how-it-works' && <HowItWorks />}
        </div>
      </main>

      {/* API Key settings modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-emerald-50 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div className="flex items-center space-x-2.5 text-slate-900">
                <Key className="w-5 h-5 text-emerald-600" />
                <h3 className="text-lg font-bold">API Key Settings</h3>
              </div>
              <button
                onClick={() => setSettingsOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveApiKey} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-slate-700 flex items-center space-x-1">
                  <span>Gemini API Key</span>
                  <span className="text-xs text-slate-400 font-normal">(stored locally in browser)</span>
                </label>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Paste your gemini-2.x key here..."
                  className="block w-full rounded-lg border-slate-200 shadow-sm focus:border-emerald-500 focus:ring-emerald-500 text-slate-800 text-sm px-3 py-2 border"
                />
              </div>

              <div className="bg-emerald-50/50 p-3.5 rounded-xl border border-emerald-100 text-xs text-slate-600 leading-relaxed space-y-1.5">
                <div className="flex items-center space-x-1 text-emerald-800 font-bold">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>How to get a key?</span>
                </div>
                <p>
                  Go to the{' '}
                  <a
                    href="https://aistudio.google.com/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-600 font-bold hover:underline"
                  >
                    Google AI Studio
                  </a>{' '}
                  to create a free API key.
                </p>
                <p className="text-slate-400">
                  Your key is sent directly to Google APIs. It is never sent to any other server.
                </p>
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="text-slate-500 hover:bg-slate-50 hover:text-slate-700 font-semibold px-4 py-2 rounded-xl text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-sm transition"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <StoreProvider>
      <AppContent />
    </StoreProvider>
  );
};

export default App;
