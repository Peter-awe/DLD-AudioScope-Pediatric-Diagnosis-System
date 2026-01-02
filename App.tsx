import React from 'react';
import { HashRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import { Microscope } from 'lucide-react';

const Header = () => (
  <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
    <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="bg-teal-600 p-2 rounded-lg shadow-lg shadow-teal-900/20">
          <Microscope className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white tracking-tight">DLD-AudioScope</h1>
          <p className="text-[10px] text-teal-400 uppercase tracking-widest font-semibold">Pediatric Diagnosis System</p>
        </div>
      </div>
      <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
        <span className="text-white">Dashboard</span>
        <span className="hover:text-white cursor-pointer transition-colors">Data Archive</span>
        <span className="hover:text-white cursor-pointer transition-colors">Model Config</span>
        <div className="w-px h-4 bg-slate-700"></div>
        <div className="flex items-center gap-2 text-xs bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
           <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
           System Ready
        </div>
      </div>
    </div>
  </header>
);

const App: React.FC = () => {
  return (
    <Router>
      <div className="min-h-screen bg-slate-900 text-slate-200 selection:bg-teal-500/30">
        <Header />
        <main className="py-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
          </Routes>
        </main>
        
        <footer className="border-t border-slate-800 mt-12 py-8 bg-slate-900">
          <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center text-slate-500 text-sm">
            <p>© 2024 DLD Audio Sample Project. Research Use Only.</p>
            <p className="flex items-center gap-2 mt-4 md:mt-0">
               <span>Powered by ResNet-50 & Gemini 2.5</span>
            </p>
          </div>
        </footer>
      </div>
    </Router>
  );
};

export default App;