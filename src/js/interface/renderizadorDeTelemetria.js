/**
 * Patrol-System/src/js/interface/renderizadorDeTelemetria.js
 * ---------------------------------------------------------------------------
 * Atualiza o relógio simulado no cabeçalho, a faixa de métricas em tempo real
 * acima do mapa e o contador de ocorrências ativas na aba Operação.
 */

import { formatarTempoSimulado } from "./utilitariosSvg.js";

export class RenderizadorDeTelemetria {
  constructor({
    elementoRelogio,
    indicadorAtivas,
    indicadorNaFila,
    indicadorConcluidas,
    indicadorTempoMedioResposta,
    indicadorDistanciaMedia,
    indicadorOcupacaoFrota,
    contadorAtivasAba,
  }) {
    this.elementoRelogio = elementoRelogio;
    this.indicadorAtivas = indicadorAtivas;
    this.indicadorNaFila = indicadorNaFila;
    this.indicadorConcluidas = indicadorConcluidas;
    this.indicadorTempoMedioResposta = indicadorTempoMedioResposta;
    this.indicadorDistanciaMedia = indicadorDistanciaMedia;
    this.indicadorOcupacaoFrota = indicadorOcupacaoFrota;
    this.contadorAtivasAba = contadorAtivasAba;
  }

  atualizarRelogio(tempoSimuladoSegundos) {
    this.elementoRelogio.textContent = formatarTempoSimulado(tempoSimuladoSegundos);
  }

  atualizarMetricas(resumoMetricas) {
    const tempoMedioTexto =
      resumoMetricas.tempoMedioRespostaSegundos !== null
        ? `${resumoMetricas.tempoMedioRespostaSegundos.toFixed(1)}s`
        : "-";
    const distanciaMediaTexto =
      resumoMetricas.distanciaMediaMetros !== null
        ? `${Math.round(resumoMetricas.distanciaMediaMetros)}m`
        : "-";

    this.indicadorAtivas.textContent = String(resumoMetricas.quantidadeAtivas);
    this.indicadorNaFila.textContent = String(resumoMetricas.quantidadeNaFila);
    this.indicadorNaFila.parentElement.classList.toggle(
      "em-alerta",
      resumoMetricas.quantidadeNaFila > 0
    );
    this.indicadorConcluidas.textContent = String(resumoMetricas.totalConcluidas);
    this.indicadorTempoMedioResposta.textContent = tempoMedioTexto;
    this.indicadorDistanciaMedia.textContent = distanciaMediaTexto;
    this.indicadorOcupacaoFrota.textContent =
      `${resumoMetricas.viaturasOcupadas}/${resumoMetricas.totalViaturas}`;

    if (this.contadorAtivasAba) {
      this.contadorAtivasAba.textContent = String(resumoMetricas.quantidadeAtivas);
      this.contadorAtivasAba.hidden = resumoMetricas.quantidadeAtivas === 0;
    }
  }
}
