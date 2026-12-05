/**
 * Base do "Desfazer". Em vez de voltar a uma foto antiga do estado (o que
 * apagaria alterações feitas depois, como as vindas do outro celular), aplica
 * ao estado atual o inverso exato do que uma ação mudou: o que ela apagou
 * volta, o que ela criou sai e o que ela editou retorna ao valor anterior.
 */
import type { AppState, PagamentoRecorrente } from '@/types';

type Colecao = keyof Omit<AppState, 'versao'>;

const COLECOES: Colecao[] = ['pessoas', 'cartoes', 'compras', 'lancamentos', 'gastos', 'recorrentes', 'pagamentosRecorrentes', 'categorias', 'acertos'];

function chave(colecao: Colecao, x: unknown): string {
  if (colecao === 'categorias') return x as string;
  if (colecao === 'pagamentosRecorrentes') {
    const p = x as PagamentoRecorrente;
    return `${p.contaId}|${p.mes}`;
  }
  return (x as { id: string }).id;
}

function inverterLista<T>(colecao: Colecao, antes: T[], depois: T[], atual: T[]): T[] {
  const mapa = (xs: T[]) => new Map(xs.map((x) => [chave(colecao, x), x]));
  const a = mapa(antes);
  const d = mapa(depois);
  let res = [...atual];
  for (const k of new Set([...a.keys(), ...d.keys()])) {
    const va = a.get(k);
    const vd = d.get(k);
    if (va === vd) continue;
    const i = res.findIndex((x) => chave(colecao, x) === k);
    if (va === undefined) {
      // A ação criou: remove
      if (i >= 0) res = res.filter((_, j) => j !== i);
    } else if (i >= 0) {
      // A ação editou (ou o item continua lá): volta ao valor anterior
      res[i] = va;
    } else {
      // A ação apagou: devolve
      res.push(va);
    }
  }
  return res;
}

export function inverter(antes: AppState, depois: AppState, atual: AppState): AppState {
  const res = { ...atual };
  for (const c of COLECOES) {
    if (antes[c] === depois[c]) continue;
    (res[c] as unknown[]) = inverterLista(c, antes[c] as unknown[], depois[c] as unknown[], atual[c] as unknown[]);
  }
  return res;
}
