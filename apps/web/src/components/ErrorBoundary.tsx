import { Component, ErrorInfo, ReactNode } from 'react';

/**
 * Rede de seguranca da tela inteira.
 *
 * Sem ela, qualquer erro durante a renderizacao desmonta o app e sobra so o
 * fundo, sem pista do que houve. Aqui o aluno ve que quebrou, le o motivo (que
 * e o que ele manda para consertar) e tem como voltar ao mapa.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Tela quebrou:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
        <img src="/game/traveler-think.webp" alt="" className="h-40 w-auto" draggable={false} />
        <h1 className="section-title">Esta tela quebrou</h1>
        <p className="font-hand text-2xl font-bold leading-tight text-macaw-dark">Seu progresso está salvo.</p>
        <p className="card w-full break-words text-left text-xs text-wolf">{error.message || error.name}</p>
        <button className="btn-play w-full" onClick={() => window.location.assign('/')}>
          Voltar ao mapa
        </button>
      </div>
    );
  }
}
