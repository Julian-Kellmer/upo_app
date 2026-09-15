export type Account = {
  id: string;
  name: string;
  balance: number;
  created_at: string;
};

export type MovementType = 'ingreso' | 'gasto';
export type Category = 'necesidad' | 'deseo' | 'ahorro';

export type Movement = {
  id: string;
  account_id: string;
  description: string;
  amount: number;
  type: MovementType;
  category: Category | null;
  occurred_at: string;
};

export type Task = {
  id: string;
  text: string;
  done: boolean;
  done_date: string | null;
  created_at: string;
};

export type Metas = {
  id: number;
  anio: string;
  mes: string;
  semana: string;
  hoy: string;
};
