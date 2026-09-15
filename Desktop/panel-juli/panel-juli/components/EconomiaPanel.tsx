'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { Account, Category, Movement, MovementType } from '@/lib/types';

const CATEGORY_LABELS: Record<Category, string> = {
  necesidad: 'Necesidades',
  deseo: 'Deseos',
  ahorro: 'Ahorros',
};

const CATEGORY_TARGET: Record<Category, number> = {
  necesidad: 50,
  deseo: 30,
  ahorro: 20,
};

function fmt(n: number) {
  return (n < 0 ? '-' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('es-AR');
}

export default function EconomiaPanel() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [accName, setAccName] = useState('');
  const [accBalance, setAccBalance] = useState('');

  const [moveType, setMoveType] = useState<MovementType>('gasto');
  const [moveDesc, setMoveDesc] = useState('');
  const [moveAmount, setMoveAmount] = useState('');
  const [moveAccountId, setMoveAccountId] = useState('');
  const [moveCategory, setMoveCategory] = useState<Category>('necesidad');

  async function loadAll() {
    setLoading(true);
    const [{ data: accs, error: accErr }, { data: movs, error: movErr }] = await Promise.all([
      supabase.from('accounts').select('*').order('created_at'),
      supabase.from('movements').select('*').order('occurred_at', { ascending: false }),
    ]);
    if (accErr || movErr) {
      setError('No se pudo conectar con la base de datos.');
    } else {
      setError(null);
    }
    setAccounts(accs ?? []);
    setMovements(movs ?? []);
    if (accs && accs.length && !moveAccountId) setMoveAccountId(accs[0].id);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function addAccount() {
    if (!accName.trim()) return;
    const balance = accBalance === '' ? 0 : parseFloat(accBalance);
    await supabase.from('accounts').insert({ name: accName.trim(), balance: isNaN(balance) ? 0 : balance });
    setAccName('');
    setAccBalance('');
    loadAll();
  }

  async function editAccountBalance(id: string, value: string) {
    const n = parseFloat(value);
    await supabase
      .from('accounts')
      .update({ balance: isNaN(n) ? 0 : n })
      .eq('id', id);
    loadAll();
  }

  async function deleteAccount(id: string) {
    await supabase.from('accounts').delete().eq('id', id);
    loadAll();
  }

  async function addMovement() {
    const amount = parseFloat(moveAmount);
    if (!moveDesc.trim() || isNaN(amount) || amount <= 0 || !moveAccountId) return;

    await supabase.from('movements').insert({
      description: moveDesc.trim(),
      amount,
      type: moveType,
      category: moveType === 'gasto' ? moveCategory : null,
      account_id: moveAccountId,
    });

    const acc = accounts.find((a) => a.id === moveAccountId);
    if (acc) {
      const newBalance = Number(acc.balance) + (moveType === 'ingreso' ? amount : -amount);
      await supabase.from('accounts').update({ balance: newBalance }).eq('id', moveAccountId);
    }

    setMoveDesc('');
    setMoveAmount('');
    loadAll();
  }

  async function deleteMovement(m: Movement) {
    await supabase.from('movements').delete().eq('id', m.id);
    const acc = accounts.find((a) => a.id === m.account_id);
    if (acc) {
      const newBalance = Number(acc.balance) - (m.type === 'ingreso' ? Number(m.amount) : -Number(m.amount));
      await supabase.from('accounts').update({ balance: newBalance }).eq('id', acc.id);
    }
    loadAll();
  }

  const totalBalance = accounts.reduce((s, a) => s + Number(a.balance), 0);
  const totals: Record<Category, number> = { necesidad: 0, deseo: 0, ahorro: 0 };
  let ingresos = 0;
  movements.forEach((m) => {
    if (m.type === 'ingreso') ingresos += Number(m.amount);
    else if (m.category) totals[m.category] += Number(m.amount);
  });
  const base = ingresos > 0 ? ingresos : totals.necesidad + totals.deseo + totals.ahorro || 1;

  if (loading) return <p className="text-inksoft text-sm">Cargando…</p>;

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-gasto/10 border border-gasto/30 text-gasto text-sm rounded-xl p-3">{error}</div>
      )}

      <div className="bg-surface border border-line rounded-2xl p-4">
        <p className="text-xs font-semibold text-inksoft mb-2">Cuentas</p>
        <ul>
          {accounts.map((a) => (
            <li
              key={a.id}
              className="flex items-center justify-between py-2.5 border-b border-line last:border-none gap-2.5"
            >
              <span className="text-sm font-medium">{a.name}</span>
              <span className="flex items-center gap-2">
                <input
                  type="number"
                  defaultValue={a.balance}
                  onBlur={(e) => editAccountBalance(a.id, e.target.value)}
                  className="w-28 text-right text-sm font-semibold tabular-nums bg-transparent focus:bg-bg focus:outline focus:outline-2 focus:outline-accent rounded px-1 py-1"
                />
                <button onClick={() => deleteAccount(a.id)} className="text-inksoft px-1 text-base">
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 mt-3">
          <input
            value={accName}
            onChange={(e) => setAccName(e.target.value)}
            placeholder="Nombre del banco"
            className="flex-1 border border-line rounded-lg px-3 py-2 text-sm bg-bg"
          />
          <input
            value={accBalance}
            onChange={(e) => setAccBalance(e.target.value)}
            placeholder="Saldo"
            inputMode="decimal"
            className="w-24 border border-line rounded-lg px-3 py-2 text-sm bg-bg"
          />
          <button
            onClick={addAccount}
            className="bg-ink text-white rounded-lg px-3 py-2 text-sm font-semibold whitespace-nowrap"
          >
            Agregar
          </button>
        </div>
        <div className="flex justify-between items-baseline pt-3 mt-1 border-t border-line">
          <span className="text-sm text-inksoft">Total en cuentas</span>
          <span className="font-serif text-2xl tabular-nums">{fmt(totalBalance)}</span>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4">
        <div className="grid grid-cols-3 gap-2.5">
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((cat) => (
            <div
              key={cat}
              className={`rounded-xl p-3 ${
                cat === 'necesidad' ? 'bg-necesidadbg' : cat === 'deseo' ? 'bg-deseobg' : 'bg-ahorrobg'
              }`}
            >
              <span
                className={`block text-[11px] font-semibold ${
                  cat === 'necesidad' ? 'text-necesidad' : cat === 'deseo' ? 'text-deseo' : 'text-ahorro'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </span>
              <div className="font-semibold text-sm tabular-nums mt-1">{fmt(totals[cat])}</div>
              <div className="text-[11px] text-inksoft">meta {CATEGORY_TARGET[cat]}%</div>
              <div className="h-1 bg-black/10 rounded mt-2 overflow-hidden">
                <div
                  className={`h-full ${
                    cat === 'necesidad' ? 'bg-necesidad' : cat === 'deseo' ? 'bg-deseo' : 'bg-ahorro'
                  }`}
                  style={{ width: `${Math.min(100, (totals[cat] / base) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4">
        <p className="text-xs font-semibold text-inksoft mb-2">Nuevo movimiento</p>
        <div className="flex gap-1.5 mb-2.5">
          <button
            onClick={() => setMoveType('ingreso')}
            className={`flex-1 rounded-lg border border-line py-2 text-sm font-semibold ${
              moveType === 'ingreso' ? 'bg-ingreso text-white border-ingreso' : 'bg-bg text-inksoft'
            }`}
          >
            Ingreso
          </button>
          <button
            onClick={() => setMoveType('gasto')}
            className={`flex-1 rounded-lg border border-line py-2 text-sm font-semibold ${
              moveType === 'gasto' ? 'bg-gasto text-white border-gasto' : 'bg-bg text-inksoft'
            }`}
          >
            Gasto
          </button>
        </div>
        <select
          value={moveAccountId}
          onChange={(e) => setMoveAccountId(e.target.value)}
          className="w-full border border-line rounded-lg px-3 py-2 text-sm bg-bg mb-2.5"
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        {moveType === 'gasto' && (
          <select
            value={moveCategory}
            onChange={(e) => setMoveCategory(e.target.value as Category)}
            className="w-full border border-line rounded-lg px-3 py-2 text-sm bg-bg mb-2.5"
          >
            <option value="necesidad">Necesidades</option>
            <option value="deseo">Deseos</option>
            <option value="ahorro">Ahorros</option>
          </select>
        )}
        <input
          value={moveDesc}
          onChange={(e) => setMoveDesc(e.target.value)}
          placeholder="Descripción"
          className="w-full border border-line rounded-lg px-3 py-2 text-sm bg-bg mb-2.5"
        />
        <input
          value={moveAmount}
          onChange={(e) => setMoveAmount(e.target.value)}
          placeholder="Monto"
          inputMode="decimal"
          className="w-full border border-line rounded-lg px-3 py-2 text-sm bg-bg mb-2.5"
        />
        <button onClick={addMovement} className="w-full bg-ink text-white rounded-lg py-3 text-sm font-semibold">
          Agregar movimiento
        </button>
      </div>

      <div className="bg-surface border border-line rounded-2xl p-4">
        <p className="text-xs font-semibold text-inksoft mb-2">Movimientos recientes</p>
        {movements.length === 0 ? (
          <p className="text-center text-sm text-inksoft py-5">Todavía no cargaste movimientos.</p>
        ) : (
          <ul>
            {movements.map((m) => {
              const acc = accounts.find((a) => a.id === m.account_id);
              const dateStr = new Date(m.occurred_at).toLocaleDateString('es-AR', {
                day: 'numeric',
                month: 'short',
              });
              const meta =
                m.type === 'ingreso'
                  ? `${acc?.name ?? ''} · ${dateStr}`
                  : `${m.category ? CATEGORY_LABELS[m.category] : ''} · ${acc?.name ?? ''} · ${dateStr}`;
              return (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-2.5 py-2.5 border-b border-line last:border-none"
                >
                  <div>
                    <div className="text-sm font-medium">{m.description}</div>
                    <div className="text-xs text-inksoft mt-0.5">{meta}</div>
                  </div>
                  <div
                    className={`text-sm font-semibold tabular-nums whitespace-nowrap ${
                      m.type === 'ingreso' ? 'text-ingreso' : 'text-gasto'
                    }`}
                  >
                    {m.type === 'ingreso' ? '+' : '-'}
                    {fmt(Number(m.amount))}
                  </div>
                  <button onClick={() => deleteMovement(m)} className="text-inksoft px-1 text-base">
                    ✕
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
