/**
 * PWA: registra o service worker (só em produção), avisa quando há versão
 * nova e guarda o evento de instalação do Chrome/Android para o botão
 * "Instalar app" em Configurações.
 */
import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

interface EventoInstalacao extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let eventoInstalacao: EventoInstalacao | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((fn) => fn());

export function registrarPWA() {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // guarda para mostrar o nosso botão
    eventoInstalacao = e as EventoInstalacao;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    eventoInstalacao = null;
    avisar();
    toast.success('App instalado! Ele já está na sua tela inicial.');
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const oferecer = (sw: ServiceWorker) =>
        toast('Nova versão disponível', {
          duration: Infinity,
          action: { label: 'Atualizar', onClick: () => sw.postMessage('SKIP_WAITING') },
        });

      if (reg.waiting && navigator.serviceWorker.controller) oferecer(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const novo = reg.installing;
        novo?.addEventListener('statechange', () => {
          // Só é "atualização" se já havia uma versão controlando a página
          if (novo.state === 'installed' && navigator.serviceWorker.controller) oferecer(novo);
        });
      });

      let recarregando = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (recarregando) return;
        recarregando = true;
        window.location.reload();
      });

      // Procura versão nova ao voltar para o app
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update().catch(() => {});
      });
    } catch {
      /* sem service worker: o app funciona normalmente, só não fica offline */
    }
  });
}

export function emModoApp(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function ehIOS(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/** true quando o navegador oferece instalação direta (Chrome/Edge/Android). */
export function usePodeInstalar(): boolean {
  return useSyncExternalStore(
    (fn) => {
      ouvintes.add(fn);
      return () => ouvintes.delete(fn);
    },
    () => eventoInstalacao !== null,
    () => false,
  );
}

export async function instalarApp(): Promise<boolean> {
  if (!eventoInstalacao) return false;
  const e = eventoInstalacao;
  await e.prompt();
  const { outcome } = await e.userChoice;
  eventoInstalacao = null;
  avisar();
  return outcome === 'accepted';
}
