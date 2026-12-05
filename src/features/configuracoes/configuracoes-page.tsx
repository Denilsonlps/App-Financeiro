import { useRef } from 'react';
import { toast } from 'sonner';
import { Database, Download, RotateCcw, Upload } from 'lucide-react';
import { exportarJSON, importarJSON, restaurar } from '@/store/actions';
import { useAppState } from '@/store/store';
import { comDesfazer } from '@/lib/desfazer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page';
import { CardNuvem } from '@/features/nuvem/card-nuvem';
import { useNuvem } from '@/features/nuvem/nuvem-context';
import { CardInstalar } from './card-instalar';

export function ConfiguracoesPage() {
  const state = useAppState();
  const arquivo = useRef<HTMLInputElement>(null);
  const nuvem = useNuvem().modo === 'nuvem';
  const paraTodos = nuvem ? ' Isso vale para os dois aparelhos.' : '';

  function baixar() {
    const blob = new Blob([exportarJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `financeiro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('Backup baixado');
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <PageHeader title="Configurações" description="Conta, backup, restauração e dados de exemplo." />
      <CardNuvem />
      <CardInstalar />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Database className="size-4" /> Seus dados</CardTitle>
          <CardDescription>
            {nuvem ? 'Salvo na nuvem e neste aparelho (para uso offline): ' : 'Tudo fica salvo neste navegador (LocalStorage): '}
            {state.cartoes.length} cartões, {state.compras.length} compras, {state.gastos.length} gastos avulsos e{' '}
            {state.recorrentes.length} contas recorrentes.{nuvem ? '' : ' Faça backups com frequência.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button onClick={baixar}><Download /> Exportar backup (.json)</Button>
          <Button variant="outline" onClick={() => arquivo.current?.click()}><Upload /> Importar backup</Button>
          <input
            ref={arquivo}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!confirm('Importar vai substituir todos os dados atuais.' + paraTodos + ' Continuar?')) return;
              const texto = await f.text();
              comDesfazer(() => importarJSON(texto), 'Backup importado');
              e.target.value = '';
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><RotateCcw className="size-4" /> Recomeçar</CardTitle>
          <CardDescription>Restaurar os dados de exemplo ou começar com o app vazio (mantém Denilson e Hevellyn).</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => confirm('Substituir tudo pelos dados de exemplo?' + paraTodos) && comDesfazer(() => restaurar('demo'), 'Dados de exemplo carregados')}>
            Carregar exemplo
          </Button>
          <Button variant="destructive" onClick={() => confirm('Apagar TODOS os dados?' + paraTodos) && comDesfazer(() => restaurar('vazio'), 'Tudo apagado', 'Toque em Desfazer para recuperar.')}>
            Começar do zero
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
