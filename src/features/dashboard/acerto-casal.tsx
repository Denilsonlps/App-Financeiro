import { useState } from 'react';
import { ArrowRight, Check, Handshake, Plus, Trash2 } from 'lucide-react';
import type { Centavos, Integrante } from '@/types';
import type { AcertoCasal } from '@/lib/finance';
import { hojeISO } from '@/lib/finance';
import { dataCurta, mesLongo, moeda } from '@/lib/format';
import { comDesfazer } from '@/lib/desfazer';
import { uid } from '@/lib/utils';
import { removerAcerto, salvarAcerto } from '@/store/actions';
import { useMes } from '@/components/shared/mes-context';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { MoneyInput } from '@/components/shared/money-input';

const NOME: Record<Integrante, string> = { denilson: 'Denilson', hevellyn: 'Hevellyn' };
const COR: Record<Integrante, string> = { denilson: 'text-denilson', hevellyn: 'text-hevellyn' };

/** Quem deve a quem, dado um saldo no sinal de AcertoCasal (positivo: H → D). */
const direcao = (v: Centavos): { de: Integrante; para: Integrante } => (v > 0 ? { de: 'hevellyn', para: 'denilson' } : { de: 'denilson', para: 'hevellyn' });

export function AcertoCasalBanner({ acerto }: { acerto: AcertoCasal }) {
  const { mes } = useMes();
  const [aberto, setAberto] = useState(false);
  const { saldo, restante, transferencias } = acerto;
  const quitado = saldo !== 0 && restante === 0;
  const pendente = direcao(restante);

  return (
    <div className="grid gap-3 border-t bg-muted/40 px-5 py-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <Handshake className="size-5 shrink-0 text-primary" />
        {saldo === 0 && transferencias.length === 0 ? (
          <p>
            Acerto do casal: <strong>ninguém deve nada</strong> este mês.
          </p>
        ) : quitado ? (
          <p className="flex items-center gap-1.5">
            Acerto do casal: <strong className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400"><Check className="size-4" /> quitado</strong>
          </p>
        ) : (
          <p className="flex flex-wrap items-center gap-1.5">
            {transferencias.length ? 'Falta acertar:' : 'Acerto do casal:'}
            <strong className={COR[pendente.de]}>{NOME[pendente.de]}</strong>
            <ArrowRight className="size-4" />
            <strong className={COR[pendente.para]}>{NOME[pendente.para]}</strong>
            <span className="tabular rounded-md bg-background px-2 py-0.5 font-bold shadow-sm">{moeda(Math.abs(restante))}</span>
          </p>
        )}
        <Button size="sm" variant={restante === 0 ? 'outline' : 'default'} className="sm:ml-auto" onClick={() => setAberto(true)}>
          <Plus /> Registrar transferência
        </Button>
      </div>

      {transferencias.length > 0 && (
        <ul className="grid gap-1 border-t pt-2 text-xs">
          {transferencias.map((t) => (
            <li key={t.id} className="flex items-center gap-2">
              <span className="tabular text-muted-foreground">{dataCurta(t.data)}</span>
              <span className="min-w-0 flex-1 truncate">
                <span className={COR[t.de]}>{NOME[t.de]}</span> transferiu para <span className={COR[t.para]}>{NOME[t.para]}</span>
                {t.observacao && <span className="text-muted-foreground"> · {t.observacao}</span>}
              </span>
              <span className="tabular font-medium">{moeda(t.valor)}</span>
              <button
                className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                aria-label="Remover transferência"
                onClick={() => comDesfazer(() => removerAcerto(t.id), 'Transferência removida', moeda(t.valor))}
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted-foreground">
        Denilson adiantou {moeda(acerto.denilsonAdiantou)} de cotas da Hevellyn · Hevellyn adiantou {moeda(acerto.hevellynAdiantou)} de cotas do Denilson
      </p>

      <Dialog open={aberto} onOpenChange={setAberto} title="Registrar transferência" description={`Acerto de ${mesLongo(mes)}`}>
        {aberto && <FormTransferencia mes={mes} restante={restante} onSalvo={() => setAberto(false)} />}
      </Dialog>
    </div>
  );
}

function FormTransferencia({ mes, restante, onSalvo }: { mes: string; restante: Centavos; onSalvo: () => void }) {
  const inicial = direcao(restante);
  const [de, setDe] = useState<Integrante>(inicial.de);
  const [valor, setValor] = useState<Centavos | undefined>(restante !== 0 ? Math.abs(restante) : undefined);
  const [data, setData] = useState(hojeISO());
  const [observacao, setObservacao] = useState('');
  const para: Integrante = de === 'denilson' ? 'hevellyn' : 'denilson';

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valor) return;
        comDesfazer(
          () => salvarAcerto({ id: uid(), mes, data, de, para, valor, observacao: observacao.trim() || undefined }),
          'Transferência registrada',
          `${NOME[de]} → ${NOME[para]} · ${moeda(valor)}`,
        );
        onSalvo();
      }}
    >
      <Field label="Quem transferiu?">
        <Segmented
          value={de}
          onChange={setDe}
          options={[
            { value: 'hevellyn', label: 'Hevellyn → Denilson', className: 'text-hevellyn' },
            { value: 'denilson', label: 'Denilson → Hevellyn', className: 'text-denilson' },
          ]}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Valor" htmlFor="t-valor" hint={restante !== 0 ? `Saldo pendente: ${moeda(Math.abs(restante))}` : undefined}>
          <MoneyInput id="t-valor" value={valor} onChange={setValor} />
        </Field>
        <Field label="Data" htmlFor="t-data">
          <Input id="t-data" type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </Field>
      </div>
      <Field label="Observação (opcional)" htmlFor="t-obs">
        <Input id="t-obs" value={observacao} onChange={(e) => setObservacao(e.target.value)} placeholder="Ex.: PIX" />
      </Field>
      <Button type="submit" size="lg" disabled={!valor}>
        Registrar
      </Button>
    </form>
  );
}
