import { Check, Download, Share, Smartphone, SquarePlus } from 'lucide-react';
import { ehIOS, emModoApp, instalarApp, usePodeInstalar } from '@/lib/pwa';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Instalar como app na tela inicial (PWA). */
export function CardInstalar() {
  const podeInstalar = usePodeInstalar();
  const instalado = emModoApp();
  const ios = ehIOS();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><Smartphone className="size-4" /> App no celular</CardTitle>
        <CardDescription>
          Instalado, o painel abre em tela cheia pelo ícone, como um app comum, e continua abrindo mesmo sem internet.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-sm">
        {instalado ? (
          <p className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400"><Check className="size-4" /> Você está usando o app instalado.</p>
        ) : podeInstalar ? (
          <Button onClick={() => void instalarApp()}><Download /> Instalar app</Button>
        ) : ios ? (
          <ol className="grid gap-1.5 text-muted-foreground">
            <li>1. Abra este site no <strong className="text-foreground">Safari</strong>.</li>
            <li>2. Toque em <Share className="inline size-4 align-text-bottom text-foreground" /> <strong className="text-foreground">Compartilhar</strong>.</li>
            <li>3. Escolha <SquarePlus className="inline size-4 align-text-bottom text-foreground" /> <strong className="text-foreground">Adicionar à Tela de Início</strong>.</li>
          </ol>
        ) : (
          <p className="text-muted-foreground">
            No Chrome do Android, abra o menu <strong className="text-foreground">⋮</strong> e toque em{' '}
            <strong className="text-foreground">Instalar app</strong> (ou "Adicionar à tela inicial").
          </p>
        )}
      </CardContent>
    </Card>
  );
}
