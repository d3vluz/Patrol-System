/**
 * Patrol-System/src/js/interface/renderizadorDeOcorrencias.js
 * ---------------------------------------------------------------------------
 * Gerencia a representação visual das ocorrências: ondas de clique e
 * marcadores pulsantes no mapa SVG, além dos cartões expansíveis com
 * histórico detalhado e estado vazio informativo.
 */

import { STATUS_OCORRENCIA } from "../dominio/configuracao.js";
import {
  criarElementoSvg,
  formatarTempoSimulado,
  formatarDuracaoSegundos,
} from "./utilitariosSvg.js";

const METADADOS_STATUS_OCORRENCIA = Object.freeze({
  [STATUS_OCORRENCIA.NA_FILA]: { rotulo: "Na fila", classeCss: "status-na-fila" },
  [STATUS_OCORRENCIA.ATRIBUIDA]: { rotulo: "A caminho", classeCss: "status-atribuida" },
  [STATUS_OCORRENCIA.EM_ATENDIMENTO]: { rotulo: "No local", classeCss: "status-em-atendimento" },
  [STATUS_OCORRENCIA.CONCLUIDA]: { rotulo: "Concluída", classeCss: "status-concluida" },
  [STATUS_OCORRENCIA.SEM_ROTA]: { rotulo: "Sem rota", classeCss: "status-sem-rota" },
});

export class RenderizadorDeOcorrencias {
  constructor({
    camadaOcorrencias,
    camadaOndasClique,
    listaRegistro,
    limiteItensRegistro,
    aoDestacarOcorrencia,
    aoLimparDestaque,
    aoSincronizarDestaque,
  }) {
    this.camadaOcorrencias = camadaOcorrencias;
    this.camadaOndasClique = camadaOndasClique;
    this.listaRegistro = listaRegistro;
    this.limiteItensRegistro = limiteItensRegistro;
    this.aoDestacarOcorrencia = aoDestacarOcorrencia;
    this.aoLimparDestaque = aoLimparDestaque;
    this.aoSincronizarDestaque = aoSincronizarDestaque;
  }

  limparTudo() {
    this.camadaOcorrencias.innerHTML = "";
    this.camadaOndasClique.innerHTML = "";
    this.listaRegistro.innerHTML = "";
    this.exibirEstadoVazioSeNecessario();
  }

  exibirEstadoVazioSeNecessario() {
    const possuiItens = this.listaRegistro.querySelector(".cartao-ocorrencia, .entrada-registro");
    const estadoAtual = this.listaRegistro.querySelector(".estado-vazio-registro");

    if (!possuiItens && !estadoAtual) {
      const aviso = document.createElement("div");
      aviso.className = "estado-vazio-registro";
      aviso.textContent = "Nenhuma ocorrência registrada. Clique no mapa ou use o botão Ocorrência para despachar uma viatura.";
      this.listaRegistro.appendChild(aviso);
    } else if (possuiItens && estadoAtual) {
      estadoAtual.remove();
    }
  }

  criarOndaDeClique(posicaoX, posicaoY) {
    const onda = criarElementoSvg("circle", {
      class: "onda-clique",
      cx: posicaoX,
      cy: posicaoY,
      r: 4,
    });
    this.camadaOndasClique.appendChild(onda);
    setTimeout(() => onda.remove(), 650);
  }

  renderizarMarcador(ocorrencia, cruzamento, velocidadeSimulacao) {
    const identificadorDom = `marcador-ocorrencia-${ocorrencia.identificador}`;
    let grupoMarcador = document.getElementById(identificadorDom);

    if (!grupoMarcador) {
      grupoMarcador = criarElementoSvg("g", {
        id: identificadorDom,
        class: "marcador-ocorrencia",
        "data-ocorrencia-id": ocorrencia.identificador,
        "data-cruzamento-id": ocorrencia.identificadorCruzamento,
      });
      grupoMarcador.addEventListener("mouseenter", () =>
        this.aoDestacarOcorrencia(ocorrencia.identificador)
      );
      grupoMarcador.addEventListener("mouseleave", () => this.aoLimparDestaque());
      this.camadaOcorrencias.appendChild(grupoMarcador);
    }

    grupoMarcador.innerHTML = "";
    const tituloTooltip = criarElementoSvg("title");
    tituloTooltip.textContent = `Ocorrência #${ocorrencia.identificador} · N-${cruzamento.codigo}`;
    grupoMarcador.appendChild(tituloTooltip);

    if (ocorrencia.status === STATUS_OCORRENCIA.ATRIBUIDA) {
      grupoMarcador.appendChild(
        criarElementoSvg("circle", {
          class: "anel-ocorrencia pulso-ativo",
          cx: cruzamento.posicaoX,
          cy: cruzamento.posicaoY,
          r: 6,
        })
      );
      grupoMarcador.appendChild(
        criarElementoSvg("circle", {
          class: "anel-ocorrencia pulso-ativo",
          cx: cruzamento.posicaoX,
          cy: cruzamento.posicaoY,
          r: 6,
          style: "animation-delay:0.4s",
        })
      );
    } else if (ocorrencia.status === STATUS_OCORRENCIA.NA_FILA) {
      grupoMarcador.appendChild(
        criarElementoSvg("circle", {
          class: "anel-ocorrencia pulso-fila",
          cx: cruzamento.posicaoX,
          cy: cruzamento.posicaoY,
          r: 6,
        })
      );
    }

    const corNucleo = this.obterCorNucleo(ocorrencia.status);
    grupoMarcador.appendChild(
      criarElementoSvg("circle", {
        class: "nucleo-ocorrencia",
        cx: cruzamento.posicaoX,
        cy: cruzamento.posicaoY,
        r: 5,
        style: `fill:${corNucleo}`,
      })
    );

    if (ocorrencia.status === STATUS_OCORRENCIA.SEM_ROTA) {
      setTimeout(() => grupoMarcador.remove(), 2200 / Math.max(velocidadeSimulacao, 0.0001));
    }

    this.aoSincronizarDestaque();
  }

  removerMarcador(identificadorOcorrencia) {
    const marcador = document.getElementById(`marcador-ocorrencia-${identificadorOcorrencia}`);
    if (marcador) {
      marcador.remove();
    }
  }

  piscarMarcador(identificadorOcorrencia) {
    const marcador = document.getElementById(`marcador-ocorrencia-${identificadorOcorrencia}`);
    if (!marcador) {
      return;
    }

    const nucleo = marcador.querySelector(".nucleo-ocorrencia");
    if (!nucleo) {
      return;
    }

    nucleo.classList.remove("flash-ocorrencia");
    void (nucleo.getBBox && nucleo.getBBox());
    nucleo.classList.add("flash-ocorrencia");
  }

  atualizarCartao(ocorrencia) {
    const estadoVazio = this.listaRegistro.querySelector(".estado-vazio-registro");
    if (estadoVazio) {
      estadoVazio.remove();
    }

    const identificadorDom = `cartao-ocorrencia-${ocorrencia.identificador}`;
    let cartao = document.getElementById(identificadorDom);
    const estavaExpandido = cartao ? cartao.classList.contains("expandido") : false;

    if (!cartao) {
      cartao = document.createElement("div");
      cartao.id = identificadorDom;
      cartao.dataset.ocorrenciaId = String(ocorrencia.identificador);
      cartao.addEventListener("mouseenter", () =>
        this.aoDestacarOcorrencia(ocorrencia.identificador)
      );
      cartao.addEventListener("mouseleave", () => this.aoLimparDestaque());
      this.listaRegistro.prepend(cartao);

      while (this.listaRegistro.children.length > this.limiteItensRegistro) {
        this.listaRegistro.removeChild(this.listaRegistro.lastChild);
      }
    }

    const metadados =
      METADADOS_STATUS_OCORRENCIA[ocorrencia.status] ||
      METADADOS_STATUS_OCORRENCIA[STATUS_OCORRENCIA.NA_FILA];
    const codigoCruzamento = String(ocorrencia.identificadorCruzamento).padStart(2, "0");
    const deslocamentoTexto =
      ocorrencia.distanciaDeslocamentoMetros != null
        ? `${Math.round(ocorrencia.distanciaDeslocamentoMetros)} m`
        : "-";

    const remanejamentos = ocorrencia.historicoRemanejamentos || [];
    const ultimoRemanejamento = remanejamentos.length > 0
      ? remanejamentos[remanejamentos.length - 1]
      : null;

    let iconeRemanejamento = "";
    let linhaRemanejamento = "";

    if (ultimoRemanejamento) {
      const temDistancias =
        ultimoRemanejamento.distanciaAnteriorMetros != null &&
        ultimoRemanejamento.novaDistanciaMetros != null;
      const economiaMetros = temDistancias
        ? Math.max(
            0,
            Math.round(
              ultimoRemanejamento.distanciaAnteriorMetros - ultimoRemanejamento.novaDistanciaMetros
            )
          )
        : null;
      const sufixoEconomia = economiaMetros !== null ? ` (−${economiaMetros} m)` : "";
      const dicaTooltip = temDistancias
        ? `Remanejada de ${ultimoRemanejamento.viaturaAnterior} (${Math.round(ultimoRemanejamento.distanciaAnteriorMetros)} m) para ${ultimoRemanejamento.novaViatura} (${Math.round(ultimoRemanejamento.novaDistanciaMetros)} m)`
        : `Remanejada de ${ultimoRemanejamento.viaturaAnterior} para ${ultimoRemanejamento.novaViatura}`;

      iconeRemanejamento = `<span class="cartao-remanejado-icone" title="${dicaTooltip}">⇄</span>`;
      linhaRemanejamento = `<div class="detalhe-ocorrencia detalhe-remanejamento"><span>Remanejamento</span><b>${ultimoRemanejamento.viaturaAnterior} → ${ultimoRemanejamento.novaViatura}${sufixoEconomia}</b></div>`;
    }

    cartao.className = `cartao-ocorrencia ${metadados.classeCss}${estavaExpandido ? " expandido" : ""}`;
    cartao.innerHTML = `
      <button type="button" class="cartao-ocorrencia-cabecalho">
        <span class="cartao-seta">▸</span>
        <span class="cartao-identificador">#${ocorrencia.identificador}</span>
        <span class="cartao-cruzamento">N-${codigoCruzamento}</span>
        ${iconeRemanejamento}
        <span class="cartao-selo">${metadados.rotulo}</span>
        <span class="cartao-horario">${formatarTempoSimulado(ocorrencia.instanteCriacaoSegundos)}</span>
      </button>
      <div class="cartao-ocorrencia-corpo">
        <div class="detalhe-ocorrencia"><span>Gerada</span><b>${formatarTempoSimulado(ocorrencia.instanteCriacaoSegundos)}</b></div>
        <div class="detalhe-ocorrencia"><span>Viatura</span><b>${ocorrencia.rotuloViatura || "-"}</b></div>
        ${linhaRemanejamento}
        <div class="detalhe-ocorrencia"><span>Deslocamento</span><b>${deslocamentoTexto}</b></div>
        <div class="detalhe-ocorrencia"><span>Chegada</span><b>${formatarTempoSimulado(ocorrencia.instanteChegadaSegundos)}</b></div>
        <div class="detalhe-ocorrencia"><span>Tempo de resposta</span><b>${formatarDuracaoSegundos(ocorrencia.obterTempoRespostaSegundos())}</b></div>
        <div class="detalhe-ocorrencia"><span>Concluída</span><b>${formatarTempoSimulado(ocorrencia.instanteConclusaoSegundos)}</b></div>
      </div>
    `;

    cartao.querySelector(".cartao-ocorrencia-cabecalho").addEventListener("click", () => {
      cartao.classList.toggle("expandido");
    });

    this.aoSincronizarDestaque();
  }

  sinalizarCartaoRemanejado(identificadorOcorrencia) {
    const cartao = document.getElementById(`cartao-ocorrencia-${identificadorOcorrencia}`);
    if (!cartao) {
      return;
    }
    cartao.classList.remove("remanejado-pulso");
    void cartao.offsetWidth;
    cartao.classList.add("remanejado-pulso");
    setTimeout(() => cartao.classList.remove("remanejado-pulso"), 850);
  }

  removerCartoesPorIds(identificadoresRemovidos) {
    this.listaRegistro.querySelectorAll(".entrada-registro").forEach((entrada) => entrada.remove());
    for (const identificador of identificadoresRemovidos) {
      const cartao = document.getElementById(`cartao-ocorrencia-${identificador}`);
      if (cartao) {
        cartao.remove();
      }
    }
    this.exibirEstadoVazioSeNecessario();
  }

  obterCorNucleo(status) {
    if (status === STATUS_OCORRENCIA.EM_ATENDIMENTO || status === STATUS_OCORRENCIA.CONCLUIDA) {
      return "var(--cor-no-local)";
    }
    if (status === STATUS_OCORRENCIA.SEM_ROTA) {
      return "#71717a";
    }
    return "var(--cor-em-despacho)";
  }
}
