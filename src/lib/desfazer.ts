import { toast } from 'sonner';
import { getState, setState } from '@/store/store';
import { inverter } from '@/store/historico';

/**
 * Executa uma ação do store e mostra um aviso com o botão "Desfazer".
 * Se a ação devolver uma string, ela é tratada como erro (nada muda).
 * Retorna true se a ação foi aplicada.
 */
export function comDesfazer(acao: () => string | null | void, mensagem: string, descricao?: string): boolean {
  const antes = getState();
  const erro = acao();
  if (typeof erro === 'string') {
    toast.error(erro);
    return false;
  }
  const depois = getState();
  if (antes === depois) return true;
  toast.success(mensagem, {
    description: descricao,
    duration: 6000,
    action: {
      label: 'Desfazer',
      onClick: () => {
        setState((atual) => inverter(antes, depois, atual));
        toast('Ação desfeita', { duration: 2000 });
      },
    },
  });
  return true;
}
