import { describe, expect, it } from 'vitest';
import { inverter } from './historico';
import { estadoDemo } from './seed';
import type { AppState } from '@/types';

describe('inverter (Desfazer)', () => {
  const base = estadoDemo();

  it('devolve o que foi apagado, mesmo com outras mudanças no meio', () => {
    const gasto = base.gastos[0];
    const depois: AppState = { ...base, gastos: base.gastos.filter((g) => g !== gasto) };
    // Enquanto isso, chega do outro celular um gasto novo
    const novo = { ...gasto, id: 'g-outro-celular', descricao: 'Padaria' };
    const atual: AppState = { ...depois, gastos: [...depois.gastos, novo] };
    const desfeito = inverter(base, depois, atual);
    expect(desfeito.gastos.map((g) => g.id).sort()).toEqual([...base.gastos.map((g) => g.id), novo.id].sort());
  });

  it('remove o que foi criado e volta o que foi editado', () => {
    const compra = base.compras[0];
    const lanc = base.lancamentos.filter((l) => l.compraId === compra.id);
    const depois: AppState = {
      ...base,
      lancamentos: base.lancamentos.map((l) => (l === lanc[0] ? { ...l, status: 'aberto' as const } : l)),
      acertos: [{ id: 'a1', mes: '2026-10', data: '2026-10-10', de: 'hevellyn', para: 'denilson', valor: 100 }],
      pagamentosRecorrentes: [],
    };
    const desfeito = inverter(base, depois, depois);
    expect(desfeito.acertos).toEqual([]);
    expect(desfeito.lancamentos.find((l) => l.id === lanc[0].id)).toBe(lanc[0]);
    expect(desfeito.pagamentosRecorrentes).toEqual(base.pagamentosRecorrentes);
    // Coleções que a ação não tocou continuam sendo as do estado atual
    expect(desfeito.compras).toBe(depois.compras);
  });
});
