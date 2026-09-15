'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Metas, Task } from '@/lib/types';

function getWeekStart(d: Date) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

const DEFAULT_METAS: Metas = { id: 1, anio: '', mes: '', semana: '', hoy: '' };

type MetaRow = { key: keyof Omit<Metas, 'id'>; label: string; color: string; placeholder: string };

const META_ROWS: MetaRow[] = [
  { key: 'anio', label: 'Año', color: 'text-anio', placeholder: '¿Dónde querés estar a fin de año?' },
  { key: 'mes', label: 'Mes', color: 'text-ahorro', placeholder: 'Meta de este mes' },
  { key: 'semana', label: 'Semana', color: 'text-deseo', placeholder: 'Meta de esta semana' },
  { key: 'hoy', label: 'Hoy', color: 'text-necesidad', placeholder: 'Foco de hoy' },
];

export default function TareasPanel() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [metas, setMetas] = useState<Metas>(DEFAULT_METAS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newTask, setNewTask] = useState('');

  async function loadAll() {
    setLoading(true);
    const [{ data: t, error: tErr }, { data: mt, error: mtErr }] = await Promise.all([
      supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      supabase.from('metas').select('*').eq('id', 1).single(),
    ]);
    if (tErr || mtErr) setError('No se pudo conectar con la base de datos.');
    else setError(null);
    setTasks(t ?? []);
    if (mt) setMetas(mt);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function saveMeta(field: keyof Omit<Metas, 'id'>, value: string) {
    setMetas((prev) => ({ ...prev, [field]: value }));
    await supabase.from('metas').update({ [field]: value }).eq('id', 1);
  }

  async function addTask() {
    if (!newTask.trim()) return;
    await supabase.from('tasks').insert({ text: newTask.trim(), done: false });
    setNewTask('');
    loadAll();
  }

  async function toggleTask(t: Task) {
    const done = !t.done;
    const doneDate = done ? new Date().toISOString().slice(0, 10) : null;
    await supabase.from('tasks').update({ done, done_date: doneDate }).eq('id', t.id);
    loadAll();
  }

  async function deleteTask(id: string) {
    await supabase.from('tasks').delete().eq('id', id);
    loadAll();
  }

  if (loading) return <p className="text-inksoft text-sm">Cargando…</p>;

  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const weekStart = getWeekStart(new Date());
  const done = tasks.filter((t) => t.done && t.done_date);
  const hoy = done.filter((t) => t.done_date === todayStr).length;
  const semana = done.filter((t) => new Date(t.done_date + 'T00:00:00') >= weekStart).length;
  const mes = done.filter((t) => {
    const d = new Date(t.done_date + 'T00:00:00');
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const anio = done.filter((t) => new Date(t.done_date + 'T00:00:00').getFullYear() === now.getFullYear()).length;

  const pending = tasks.filter((t) => !t.done).length;
  const doneCount = tasks.filter((t) => t.done).length;

  const stats = [
    { label: 'Año', value: anio, bg: 'bg-aniobg', text: 'text-anio' },
    { label: 'Mes', value: mes, bg: 'bg-ahorrobg', text: 'text-ahorro' },
    { label: 'Semana', value: semana, bg: 'bg-deseobg', text: 'text-deseo' },
    { label: 'Hoy', value: hoy, bg: 'bg-necesidadbg', text: 'text-necesidad' },
  ];

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-gasto/10 border border-gasto/30 text-gasto text-sm rounded-xl p-3">{error}</div>
      )}

      <div className="bg-surface border border-line rounded-2xl p-4">
        <p className="text-xs font-semibold text-inksoft mb-2">Tus metas</p>
        {META_ROWS.map((row) => (
          <div key={row.key} className="flex items-center gap-2.5 py-2.5 border-b border-line last:border-none">
            <span className={`w-16 shrink-0 text-[11.5px] font-semibold ${row.color}`}>{row.label}</span>
            <input
              defaultValue={metas[row.key]}
              placeholder={row.placeholder}
              onBlur={(e) => saveMeta(row.key, e.target.value)}
              className="flex-1 bg-transparent text-sm focus:bg-bg focus:outline focus:outline-2 focus:outline-accent rounded px-1 py-1"
            />
          </div>
        ))}
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4">
        <p className="text-xs font-semibold text-inksoft mb-2">Lo que ya construiste</p>
        <div className="grid grid-cols-2 gap-2.5">
          {stats.map((s) => (
            <div key={s.label} className={`rounded-xl p-3 ${s.bg}`}>
              <span className={`block text-[11.5px] font-semibold ${s.text}`}>{s.label}</span>
              <div className="text-xl font-semibold tabular-nums">{s.value}</div>
              <div className="text-[11px] text-inksoft">tareas cumplidas</div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4">
        <div className="flex gap-2">
          <input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') addTask();
            }}
            placeholder="Nueva tarea de hoy"
            className="flex-1 border border-line rounded-lg px-3 py-2 text-sm bg-bg"
          />
          <button onClick={addTask} className="bg-ink text-white rounded-lg px-4 py-2 text-sm font-semibold">
            Agregar
          </button>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4">
        <p className="text-sm text-inksoft mb-2">
          {pending} pendientes · {doneCount} hechas
        </p>
        {tasks.length === 0 ? (
          <p className="text-center text-sm text-inksoft py-5">No tenés tareas cargadas.</p>
        ) : (
          <ul>
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-2.5 py-3 border-b border-line last:border-none">
                <button
                  onClick={() => toggleTask(t)}
                  className={`w-5 h-5 rounded-md border shrink-0 text-xs flex items-center justify-center ${
                    t.done ? 'bg-necesidad border-necesidad text-white' : 'border-inksoft'
                  }`}
                >
                  {t.done ? '✓' : ''}
                </button>
                <span className={`flex-1 text-sm ${t.done ? 'line-through text-inksoft' : ''}`}>{t.text}</span>
                <button onClick={() => deleteTask(t.id)} className="text-inksoft px-1 text-base">
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
