/**
 * Patrol-System/src/js/interface/renderizadorDeMapa.js
 * ---------------------------------------------------------------------------
 * Renderiza a malha viária estática no SVG: ruas (mão única e mão dupla com
 * faixas paralelas), setas de sentido, chips de distância (deduplicados em
 * vias duplas) e cruzamentos numerados.
 */

import { criarElementoSvg } from "./utilitariosSvg.js";
import { calcularDeslocamentoDeFaixa } from "./geometriaDeFaixa.js";

export class RenderizadorDeMapa {
  constructor({
    camadaRuas,
    camadaRotulosRuas,
    camadaCruzamentos,
    configuracao,
  }) {
    this.camadaRuas = camadaRuas;
    this.camadaRotulosRuas = camadaRotulosRuas;
    this.camadaCruzamentos = camadaCruzamentos;
    this.configuracao = configuracao;
  }

  renderizar(malhaViaria) {
    this.camadaRuas.innerHTML = "";
    this.camadaRotulosRuas.innerHTML = "";
    this.camadaCruzamentos.innerHTML = "";

    for (const aresta of malhaViaria.arestasDirecionadas) {
      this.renderizarAresta(aresta);
    }

    for (const cruzamento of malhaViaria.cruzamentos) {
      this.renderizarCruzamento(cruzamento);
    }
  }

  renderizarAresta(aresta) {
    const geometria = calcularDeslocamentoDeFaixa(
      aresta,
      this.configuracao.DESLOCAMENTO_FAIXA_MAO_DUPLA
    );
    const raioCruzamento = this.configuracao.RAIO_CRUZAMENTO;

    const inicioX = aresta.origemX + geometria.unidadeX * raioCruzamento + geometria.deslocamentoX;
    const inicioY = aresta.origemY + geometria.unidadeY * raioCruzamento + geometria.deslocamentoY;
    const fimX = aresta.destinoX - geometria.unidadeX * (raioCruzamento + 7) + geometria.deslocamentoX;
    const fimY = aresta.destinoY - geometria.unidadeY * (raioCruzamento + 7) + geometria.deslocamentoY;

    const linhaRua = criarElementoSvg("line", {
      x1: inicioX,
      y1: inicioY,
      x2: fimX,
      y2: fimY,
      class: aresta.ehMaoDupla ? "rua rua-mao-dupla" : "rua",
      "marker-end": aresta.ehMaoDupla ? "url(#setaMaoDupla)" : "url(#setaMaoUnica)",
    });
    this.camadaRuas.appendChild(linhaRua);

    // Em vias de mão dupla, renderiza apenas um chip centralizado por rua física.
    if (aresta.ehMaoDupla && aresta.origem > aresta.destino) {
      return;
    }

    const pontoMedioX = aresta.ehMaoDupla
      ? (aresta.origemX + aresta.destinoX) / 2
      : (inicioX + fimX) / 2;
    const pontoMedioY = aresta.ehMaoDupla
      ? (aresta.origemY + aresta.destinoY) / 2
      : (inicioY + fimY) / 2;
    const afastamentoRotulo = aresta.ehMaoDupla ? 0 : 8;

    const rotuloX = pontoMedioX + geometria.perpendicularX * afastamentoRotulo;
    const rotuloY = pontoMedioY + geometria.perpendicularY * afastamentoRotulo;
    const textoDistancia = `${aresta.comprimentoMetros}m`;
    const larguraChip = Math.max(22, textoDistancia.length * 5.2 + 6);

    const grupoRotulo = criarElementoSvg("g", {
      class: aresta.ehMaoDupla ? "rotulo-rua rotulo-rua-mao-dupla" : "rotulo-rua",
      transform: `translate(${rotuloX.toFixed(1)},${rotuloY.toFixed(1)})`,
    });
    grupoRotulo.appendChild(
      criarElementoSvg("rect", {
        x: -larguraChip / 2,
        y: -6.5,
        width: larguraChip,
        height: 13,
        rx: 3,
        class: "rotulo-rua-fundo",
      })
    );

    const textoSvg = criarElementoSvg("text", {
      x: 0,
      y: 3.2,
      "text-anchor": "middle",
      class: "rotulo-rua-texto",
    });
    textoSvg.textContent = textoDistancia;
    grupoRotulo.appendChild(textoSvg);
    this.camadaRotulosRuas.appendChild(grupoRotulo);
  }

  renderizarCruzamento(cruzamento) {
    const grupoCruzamento = criarElementoSvg("g", {
      class: "grupo-cruzamento",
      "data-cruzamento-id": cruzamento.identificador,
    });

    const tituloTooltip = criarElementoSvg("title");
    tituloTooltip.textContent = `Cruzamento N-${cruzamento.codigo}`;
    grupoCruzamento.appendChild(tituloTooltip);

    grupoCruzamento.appendChild(
      criarElementoSvg("circle", {
        cx: cruzamento.posicaoX,
        cy: cruzamento.posicaoY,
        r: this.configuracao.RAIO_CRUZAMENTO,
        class: "circulo-cruzamento",
      })
    );

    const rotuloCruzamento = criarElementoSvg("text", {
      x: cruzamento.posicaoX,
      y: cruzamento.posicaoY + 0.5,
      "text-anchor": "middle",
      "dominant-baseline": "central",
      class: "rotulo-cruzamento",
    });
    rotuloCruzamento.textContent = cruzamento.codigo;
    grupoCruzamento.appendChild(rotuloCruzamento);

    this.camadaCruzamentos.appendChild(grupoCruzamento);
  }

  definirVisibilidadeDistancias(exibir) {
    this.camadaRotulosRuas.style.display = exibir ? "" : "none";
  }
}
