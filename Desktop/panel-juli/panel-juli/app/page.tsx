'use client';

import { useState } from 'react';
import EconomiaPanel from '@/components/EconomiaPanel';
import TareasPanel from '@/components/TareasPanel';

export default function Home() {
  const [tab, setTab] = useState<'eco' | 'tareas'>('eco');

  return (
    <div className="max-w-xl mx-auto px-4 pt-7 pb-16">
      <header className="mb-5">
        <h1 className="font-serif italic text-3xl tracking-tight">Tu panel</h1>
        <p className="text-inksoft text-sm">Economía y tareas, en un solo lugar</p>
      </header>

      <nav className="flex gap-1.5 bg-surface border border-line rounded-full p-1 mb-5">
        <button
          onClick={() => setTab('eco')}
          className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-colors ${
            tab === 'eco' ? 'bg-ink text-white' : 'text-inksoft'
          }`}
        >
          Economía
        </button>
        <button
          onClick={() => setTab('tareas')}
          className={`flex-1 rounded-full py-2.5 text-sm font-semibold transition-colors ${
            tab === 'tareas' ? 'bg-ink text-white' : 'text-inksoft'
          }`}
        >
          Tareas
        </button>
      </nav>

      {tab === 'eco' ? <EconomiaPanel /> : <TareasPanel />}
    </div>
  );
}
