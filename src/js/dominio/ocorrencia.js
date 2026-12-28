/**
 * Patrol-System/src/js/dominio/ocorrencia.js
 * ---------------------------------------------------------------------------
 * Entidade de domínio que modela o ciclo de vida de uma ocorrência:
 *   naFila → atribuida → emAtendimento → concluida (ou semRota).
 * Guarda os marcos de tempo simulado (criação, despacho, chegada e conclusão)
 * e calcula o tempo real de resposta.
 */

import { STATUS_OCORRENCIA } from "./configuracao.js";

export class Ocorrencia {
  constructor({ identificador, identificadorCruzamento, instanteCriacaoSegundos }) {
    this.identificador = identificador;
    this.identificadorCruzamento = identificadorCruzamento;
    this.status = STATUS_OCORRENCIA.NA_FILA;

    this.identificadorViatura = null;
    this.rotuloViatura = null;
    this.distanciaDeslocamentoMetros = null;

    this.instanteCriacaoSegundos = instanteCriacaoSegundos;
    this.instanteDespachoSegundos = null;
    this.instanteChegadaSegundos = null;
    this.instanteConclusaoSegundos = null;
    this.historicoRemanejamentos = [];
  }

  estaAtiva() {
    return (
      this.status === STATUS_OCORRENCIA.NA_FILA ||
      this.status === STATUS_OCORRENCIA.ATRIBUIDA ||
      this.status === STATUS_OCORRENCIA.EM_ATENDIMENTO
    );
  }

  estaFinalizada() {
    return (
      this.status === STATUS_OCORRENCIA.CONCLUIDA ||
      this.status === STATUS_OCORRENCIA.SEM_ROTA
    );
  }

  atribuirViatura({ viatura, distanciaMetros, instanteSimuladoSegundos }) {
    this.status = STATUS_OCORRENCIA.ATRIBUIDA;
    this.identificadorViatura = viatura.identificador;
    this.rotuloViatura = viatura.rotulo;
    this.distanciaDeslocamentoMetros = distanciaMetros;
    this.instanteDespachoSegundos = instanteSimuladoSegundos;
  }

  remanejarViatura({
    viatura,
    distanciaAnteriorMetros,
    distanciaMetros,
    instanteSimuladoSegundos,
  }) {
    this.historicoRemanejamentos.push({
      viaturaAnterior: this.rotuloViatura,
      novaViatura: viatura.rotulo,
      distanciaAnteriorMetros,
      novaDistanciaMetros: distanciaMetros,
      instanteSimuladoSegundos,
    });
    this.identificadorViatura = viatura.identificador;
    this.rotuloViatura = viatura.rotulo;
    this.distanciaDeslocamentoMetros = distanciaMetros;
    this.instanteDespachoSegundos = instanteSimuladoSegundos;
  }

  registrarChegada(instanteSimuladoSegundos) {
    this.status = STATUS_OCORRENCIA.EM_ATENDIMENTO;
    this.instanteChegadaSegundos = instanteSimuladoSegundos;
  }

  concluir(instanteSimuladoSegundos) {
    this.status = STATUS_OCORRENCIA.CONCLUIDA;
    this.instanteConclusaoSegundos = instanteSimuladoSegundos;
  }

  marcarSemRota() {
    this.status = STATUS_OCORRENCIA.SEM_ROTA;
  }

  obterTempoRespostaSegundos() {
    if (this.instanteChegadaSegundos === null) {
      return null;
    }
    return Math.max(0, this.instanteChegadaSegundos - this.instanteCriacaoSegundos);
  }
}
