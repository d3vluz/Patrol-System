/**
 * Patrol-System/src/js/interface/renderizadorDePainelFrota.js
 * ---------------------------------------------------------------------------
 * Renderiza a lista lateral de viaturas na aba Operação, exibindo o status
 * operacional de cada unidade e conectando os eventos de hover ao destaque
 * interativo no mapa.
 */

import { STATUS_VIATURA } from "../dominio/configuracao.js";

const ESTILO_STATUS_VIATURA = Object.freeze({
  [STATUS_VIATURA.PATRULHANDO]: {
    classeCss: "patrulhando",
    corIndicador: "var(--cor-patrulha)",
    obterDescricao: () => "Patrulhando",
  },
  [STATUS_VIATURA.EM_DESPACHO]: {
    classeCss: "em-despacho",
    corIndicador: "var(--cor-em-despacho)",
    obterDescricao: (viatura) =>
      `A caminho · N-${String(viatura.identificadorCruzamentoDestino).padStart(2, "0")}`,
  },
  [STATUS_VIATURA.NO_LOCAL]: {
    classeCss: "no-local",
    corIndicador: "var(--cor-no-local)",
    obterDescricao: (viatura) =>
      `No local · N-${String(viatura.identificadorCruzamentoDestino).padStart(2, "0")}`,
  },
});

export class RenderizadorDePainelFrota {
  constructor({
    listaFrota,
    resumoFrota,
    aoDestacarViatura,
    aoLimparDestaque,
    aoSincronizarDestaque,
  }) {
    this.listaFrota = listaFrota;
    this.resumoFrota = resumoFrota;
    this.aoDestacarViatura = aoDestacarViatura;
    this.aoLimparDestaque = aoLimparDestaque;
    this.aoSincronizarDestaque = aoSincronizarDestaque;

    this.listaFrota.addEventListener("mouseleave", () => this.aoLimparDestaque());
  }

  renderizar(viaturas) {
    this.listaFrota.innerHTML = "";
    if (this.resumoFrota) {
      const sufixo = viaturas.length === 1 ? "unidade" : "unidades";
      this.resumoFrota.textContent = `${viaturas.length} ${sufixo}`;
    }

    for (const viatura of viaturas) {
      const estilo =
        ESTILO_STATUS_VIATURA[viatura.status] ||
        ESTILO_STATUS_VIATURA[STATUS_VIATURA.PATRULHANDO];

      const linhaViatura = document.createElement("div");
      linhaViatura.className = `linha-viatura ${estilo.classeCss}`;
      linhaViatura.dataset.viaturaId = String(viatura.identificador);
      linhaViatura.innerHTML = `
        <div class="identidade-viatura">
          <div class="indicador-viatura" style="background:${estilo.corIndicador}"></div>
          <span class="nome-viatura">${viatura.rotulo}</span>
        </div>
        <span class="status-viatura">${estilo.obterDescricao(viatura)}</span>
      `;

      linhaViatura.addEventListener("mouseenter", () =>
        this.aoDestacarViatura(viatura.identificador)
      );
      linhaViatura.addEventListener("mouseleave", () => this.aoLimparDestaque());
      this.listaFrota.appendChild(linhaViatura);
    }

    this.aoSincronizarDestaque();
  }
}
