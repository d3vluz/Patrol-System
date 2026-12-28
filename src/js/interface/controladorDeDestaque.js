/**
 * Patrol-System/src/js/interface/controladorDeDestaque.js
 * ---------------------------------------------------------------------------
 * Coordena o destaque interativo cruzado entre o mapa e a barra lateral:
 * ao passar o mouse sobre uma viatura ou ocorrência, resolve seus vínculos
 * (viatura ↔ rota Dijkstra ↔ cruzamento ↔ marcador ↔ cartão) e suaviza o resto.
 */

import { STATUS_OCORRENCIA } from "../dominio/configuracao.js";

export class ControladorDeDestaque {
  constructor({
    mapaSvg,
    camadaViaturas,
    camadaRotas,
    camadaOcorrencias,
    camadaCruzamentos,
    listaFrota,
    listaRegistro,
    obterViaturaPorId,
    obterOcorrenciaPorId,
  }) {
    this.mapaSvg = mapaSvg;
    this.camadaViaturas = camadaViaturas;
    this.camadaRotas = camadaRotas;
    this.camadaOcorrencias = camadaOcorrencias;
    this.camadaCruzamentos = camadaCruzamentos;
    this.listaFrota = listaFrota;
    this.listaRegistro = listaRegistro;
    this.obterViaturaPorId = obterViaturaPorId;
    this.obterOcorrenciaPorId = obterOcorrenciaPorId;

    this.identificadorViatura = null;
    this.identificadorOcorrencia = null;
    this.identificadorCruzamento = null;

    this.listaRegistro.addEventListener("mouseleave", () => this.limpar());
  }

  destacarViatura(identificadorViatura) {
    const viatura = this.obterViaturaPorId(identificadorViatura);
    this.identificadorViatura = identificadorViatura;
    this.identificadorOcorrencia = viatura ? viatura.identificadorOcorrenciaAtual : null;
    this.identificadorCruzamento = viatura ? viatura.identificadorCruzamentoDestino : null;
    this.sincronizarClasses();
  }

  destacarOcorrencia(identificadorOcorrencia) {
    const ocorrencia = this.obterOcorrenciaPorId(identificadorOcorrencia);
    this.identificadorOcorrencia = identificadorOcorrencia;
    this.identificadorCruzamento = ocorrencia ? ocorrencia.identificadorCruzamento : null;

    const viaturaVinculadaAtiva =
      ocorrencia &&
      ocorrencia.identificadorViatura !== null &&
      (ocorrencia.status === STATUS_OCORRENCIA.ATRIBUIDA ||
        ocorrencia.status === STATUS_OCORRENCIA.EM_ATENDIMENTO);

    this.identificadorViatura = viaturaVinculadaAtiva ? ocorrencia.identificadorViatura : null;
    this.sincronizarClasses();
  }

  limparSeOcorrenciaAtiva(identificadorOcorrencia) {
    if (this.identificadorOcorrencia === identificadorOcorrencia) {
      this.limpar();
    }
  }

  limpar() {
    if (
      this.identificadorViatura === null &&
      this.identificadorOcorrencia === null &&
      this.identificadorCruzamento === null
    ) {
      return;
    }

    this.identificadorViatura = null;
    this.identificadorOcorrencia = null;
    this.identificadorCruzamento = null;
    this.sincronizarClasses();
  }

  sincronizarClasses() {
    const destaqueAtivo =
      this.identificadorViatura !== null ||
      this.identificadorOcorrencia !== null ||
      this.identificadorCruzamento !== null;

    this.mapaSvg.classList.toggle("com-destaque", destaqueAtivo);

    this.alternarDestaqueEmColecao(
      this.camadaViaturas.querySelectorAll(".grupo-viatura"),
      (elemento) =>
        this.identificadorViatura !== null &&
        Number(elemento.dataset.viaturaId) === this.identificadorViatura
    );

    this.alternarDestaqueEmColecao(
      this.camadaRotas.querySelectorAll(".linha-rota"),
      (elemento) =>
        (this.identificadorViatura !== null &&
          Number(elemento.dataset.viaturaId) === this.identificadorViatura) ||
        (this.identificadorOcorrencia !== null &&
          Number(elemento.dataset.ocorrenciaId) === this.identificadorOcorrencia)
    );

    this.alternarDestaqueEmColecao(
      this.camadaOcorrencias.querySelectorAll(".marcador-ocorrencia"),
      (elemento) =>
        this.identificadorOcorrencia !== null &&
        Number(elemento.dataset.ocorrenciaId) === this.identificadorOcorrencia
    );

    this.alternarDestaqueEmColecao(
      this.camadaCruzamentos.querySelectorAll(".grupo-cruzamento"),
      (elemento) =>
        this.identificadorCruzamento !== null &&
        Number(elemento.dataset.cruzamentoId) === this.identificadorCruzamento
    );

    this.alternarDestaqueEmColecao(
      this.listaFrota.querySelectorAll(".linha-viatura"),
      (elemento) =>
        this.identificadorViatura !== null &&
        Number(elemento.dataset.viaturaId) === this.identificadorViatura
    );

    this.alternarDestaqueEmColecao(
      this.listaRegistro.querySelectorAll(".cartao-ocorrencia"),
      (elemento) =>
        this.identificadorOcorrencia !== null &&
        Number(elemento.dataset.ocorrenciaId) === this.identificadorOcorrencia
    );
  }

  alternarDestaqueEmColecao(elementos, deveDestacar) {
    elementos.forEach((elemento) => {
      elemento.classList.toggle("destacado", deveDestacar(elemento));
    });
  }
}
