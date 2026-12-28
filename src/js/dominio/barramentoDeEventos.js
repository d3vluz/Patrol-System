/**
 * Patrol-System/src/js/dominio/barramentoDeEventos.js
 * ---------------------------------------------------------------------------
 * Barramento pub/sub leve usado para desacoplar o domínio da interface e dos
 * coletores de métricas. Permite que módulos reajam a mudanças de estado sem
 * criar dependências circulares nem acoplamento direto com o DOM.
 */

export class BarramentoDeEventos {
  constructor() {
    this.ouvintesPorEvento = new Map();
  }

  inscrever(nomeEvento, ouvinte) {
    if (!this.ouvintesPorEvento.has(nomeEvento)) {
      this.ouvintesPorEvento.set(nomeEvento, new Set());
    }
    const ouvintes = this.ouvintesPorEvento.get(nomeEvento);
    ouvintes.add(ouvinte);

    return () => {
      ouvintes.delete(ouvinte);
    };
  }

  publicar(nomeEvento, dados = null) {
    const ouvintes = this.ouvintesPorEvento.get(nomeEvento);
    if (!ouvintes) {
      return;
    }

    for (const ouvinte of ouvintes) {
      ouvinte(dados);
    }
  }
}
