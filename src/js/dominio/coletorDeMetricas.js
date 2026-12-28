/**
 * Patrol-System/src/js/dominio/coletorDeMetricas.js
 * ---------------------------------------------------------------------------
 * Agrega os indicadores operacionais da sessão (ocorrências ativas, na fila,
 * concluídas, tempo médio de resposta, distância média de deslocamento e
 * ocupação da frota) escutando exclusivamente eventos de domínio.
 */

import { EVENTOS_SIMULACAO, STATUS_OCORRENCIA } from "./configuracao.js";

export class ColetorDeMetricas {
  constructor(barramentoDeEventos) {
    this.totalConcluidas = 0;
    this.somaTemposRespostaSegundos = 0;
    this.totalChegadasRegistradas = 0;
    this.somaDistanciasDespachoMetros = 0;
    this.totalDespachosRegistrados = 0;

    barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.SIMULACAO_REINICIADA, () => {
      this.reiniciar();
    });

    barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_DESPACHADA, ({ ocorrencia }) => {
      this.somaDistanciasDespachoMetros += ocorrencia.distanciaDeslocamentoMetros;
      this.totalDespachosRegistrados++;
    });

    barramentoDeEventos.inscrever(
      EVENTOS_SIMULACAO.OCORRENCIA_REMANEJADA,
      ({ distanciaOriginalRegistradaMetros, novaDistanciaMetros }) => {
        if (distanciaOriginalRegistradaMetros != null && novaDistanciaMetros != null) {
          this.somaDistanciasDespachoMetros += novaDistanciaMetros - distanciaOriginalRegistradaMetros;
        }
      }
    );

    barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.VIATURA_CHEGOU_NO_LOCAL, ({ ocorrencia }) => {
      const tempoResposta = ocorrencia.obterTempoRespostaSegundos();
      if (tempoResposta !== null) {
        this.somaTemposRespostaSegundos += tempoResposta;
        this.totalChegadasRegistradas++;
      }
    });

    barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_CONCLUIDA, () => {
      this.totalConcluidas++;
    });
  }

  reiniciar() {
    this.totalConcluidas = 0;
    this.somaTemposRespostaSegundos = 0;
    this.totalChegadasRegistradas = 0;
    this.somaDistanciasDespachoMetros = 0;
    this.totalDespachosRegistrados = 0;
  }

  gerarResumo({ ocorrencias, viaturas }) {
    let quantidadeAtivas = 0;
    let quantidadeNaFila = 0;

    for (const ocorrencia of ocorrencias) {
      if (ocorrencia.status === STATUS_OCORRENCIA.NA_FILA) {
        quantidadeAtivas++;
        quantidadeNaFila++;
      } else if (ocorrencia.estaAtiva()) {
        quantidadeAtivas++;
      }
    }

    let viaturasOcupadas = 0;
    for (const viatura of viaturas) {
      if (viatura.estaOcupada()) viaturasOcupadas++;
    }

    const tempoMedioRespostaSegundos =
      this.totalChegadasRegistradas > 0
        ? this.somaTemposRespostaSegundos / this.totalChegadasRegistradas
        : null;

    const distanciaMediaMetros =
      this.totalDespachosRegistrados > 0
        ? this.somaDistanciasDespachoMetros / this.totalDespachosRegistrados
        : null;

    return {
      quantidadeAtivas,
      quantidadeNaFila,
      totalConcluidas: this.totalConcluidas,
      tempoMedioRespostaSegundos,
      distanciaMediaMetros,
      viaturasOcupadas,
      totalViaturas: viaturas.length,
    };
  }
}
