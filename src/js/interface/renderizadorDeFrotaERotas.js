/**
 * Patrol-System/src/js/interface/renderizadorDeFrotaERotas.js
 * ---------------------------------------------------------------------------
 * Renderiza no SVG as viaturas em movimento (seta direcional rotacionada +
 * etiqueta numérica horizontal fixa) e desenha dinamicamente a rota Dijkstra
 * restante das unidades em despacho, encurtando o traçado conforme avançam.
 */

import { STATUS_VIATURA } from "../dominio/configuracao.js";
import { criarElementoSvg } from "./utilitariosSvg.js";
import { calcularDeslocamentoDeFaixa } from "./geometriaDeFaixa.js";

export class RenderizadorDeFrotaERotas {
  constructor({
    camadaViaturas,
    camadaRotas,
    configuracao,
    aoDestacarViatura,
    aoLimparDestaque,
    aoSincronizarDestaque,
  }) {
    this.camadaViaturas = camadaViaturas;
    this.camadaRotas = camadaRotas;
    this.configuracao = configuracao;
    this.aoDestacarViatura = aoDestacarViatura;
    this.aoLimparDestaque = aoLimparDestaque;
    this.aoSincronizarDestaque = aoSincronizarDestaque;

    this.elementosPorViatura = new Map();
    this.rotasPorViatura = new Map();
  }

  reconstruirViaturas(viaturas) {
    this.camadaViaturas.innerHTML = "";
    this.camadaRotas.innerHTML = "";
    this.elementosPorViatura.clear();
    this.rotasPorViatura.clear();

    for (const viatura of viaturas) {
      const grupoViatura = criarElementoSvg("g", {
        class: "grupo-viatura",
        "data-viatura-id": viatura.identificador,
      });

      const tituloTooltip = criarElementoSvg("title");
      tituloTooltip.textContent = viatura.rotulo;
      grupoViatura.appendChild(tituloTooltip);

      const grupoSeta = criarElementoSvg("g", { class: "seta-viatura" });
      grupoSeta.appendChild(criarElementoSvg("circle", { class: "halo-viatura", cx: 0, cy: 0, r: 9 }));
      grupoSeta.appendChild(criarElementoSvg("path", { class: "corpo-viatura", d: "M -6,-5 L 8,0 L -6,5 Z" }));

      const etiqueta = criarElementoSvg("g", {
        class: "etiqueta-viatura",
        transform: "translate(0, -14)",
      });
      etiqueta.appendChild(
        criarElementoSvg("rect", {
          class: "etiqueta-viatura-fundo",
          x: -9.5,
          y: -6,
          width: 19,
          height: 11,
          rx: 3,
        })
      );
      const textoEtiqueta = criarElementoSvg("text", {
        class: "etiqueta-viatura-texto",
        x: 0,
        y: 2.5,
        "text-anchor": "middle",
      });
      textoEtiqueta.textContent = viatura.codigo;
      etiqueta.appendChild(textoEtiqueta);

      grupoViatura.appendChild(grupoSeta);
      grupoViatura.appendChild(etiqueta);

      grupoViatura.addEventListener("mouseenter", () => this.aoDestacarViatura(viatura.identificador));
      grupoViatura.addEventListener("mouseleave", () => this.aoLimparDestaque());

      this.camadaViaturas.appendChild(grupoViatura);
      this.elementosPorViatura.set(viatura.identificador, { grupoViatura, grupoSeta });
    }
  }

  limparRotas() {
    this.camadaRotas.innerHTML = "";
    this.rotasPorViatura.clear();
  }

  atualizarQuadro(viaturas, malhaViaria) {
    for (const viatura of viaturas) {
      const referenciaVisual = this.elementosPorViatura.get(viatura.identificador);
      if (!referenciaVisual) {
        continue;
      }

      const posicao = this.calcularPosicaoNaFaixa(viatura, malhaViaria);
      referenciaVisual.grupoViatura.setAttribute(
        "transform",
        `translate(${posicao.posicaoX.toFixed(1)},${posicao.posicaoY.toFixed(1)})`
      );
      referenciaVisual.grupoSeta.setAttribute(
        "transform",
        `rotate(${posicao.anguloGraus.toFixed(1)})`
      );

      referenciaVisual.grupoViatura.classList.toggle(
        "em-despacho",
        viatura.status === STATUS_VIATURA.EM_DESPACHO
      );
      referenciaVisual.grupoViatura.classList.toggle(
        "no-local",
        viatura.status === STATUS_VIATURA.NO_LOCAL
      );

      this.atualizarRotaDaViatura(viatura, posicao, malhaViaria);
    }
  }

  calcularPosicaoNaFaixa(viatura, malhaViaria) {
    const aresta = malhaViaria.obterAresta(viatura.identificadorArestaAtual);
    const fracaoPercorrida = Math.max(0, Math.min(1, viatura.progressoNaAresta / aresta.comprimentoMetros));
    const geometria = calcularDeslocamentoDeFaixa(
      aresta,
      this.configuracao.DESLOCAMENTO_FAIXA_MAO_DUPLA
    );

    const posicaoX =
      aresta.origemX + (aresta.destinoX - aresta.origemX) * fracaoPercorrida + geometria.deslocamentoX;
    const posicaoY =
      aresta.origemY + (aresta.destinoY - aresta.origemY) * fracaoPercorrida + geometria.deslocamentoY;
    const anguloGraus =
      (Math.atan2(aresta.destinoY - aresta.origemY, aresta.destinoX - aresta.origemX) * 180) / Math.PI;

    return { posicaoX, posicaoY, anguloGraus };
  }

  construirTrajetoSvg(viatura, posicaoAtual, malhaViaria) {
    const arestaAtual = malhaViaria.obterAresta(viatura.identificadorArestaAtual);
    const geometriaAtual = calcularDeslocamentoDeFaixa(
      arestaAtual,
      this.configuracao.DESLOCAMENTO_FAIXA_MAO_DUPLA
    );

    const pontos = [
      [posicaoAtual.posicaoX, posicaoAtual.posicaoY],
      [arestaAtual.destinoX + geometriaAtual.deslocamentoX, arestaAtual.destinoY + geometriaAtual.deslocamentoY],
    ];

    for (const identificadorAresta of viatura.filaDeArestas) {
      const arestaRota = malhaViaria.obterAresta(identificadorAresta);
      const geometriaRota = calcularDeslocamentoDeFaixa(
        arestaRota,
        this.configuracao.DESLOCAMENTO_FAIXA_MAO_DUPLA
      );
      pontos.push([arestaRota.origemX + geometriaRota.deslocamentoX, arestaRota.origemY + geometriaRota.deslocamentoY]);
      pontos.push([arestaRota.destinoX + geometriaRota.deslocamentoX, arestaRota.destinoY + geometriaRota.deslocamentoY]);
    }

    const cruzamentoDestino = malhaViaria.obterCruzamento(viatura.identificadorCruzamentoDestino);
    if (cruzamentoDestino) {
      pontos.push([cruzamentoDestino.posicaoX, cruzamentoDestino.posicaoY]);
    }

    return "M " + pontos.map(([pontoX, pontoY]) => `${pontoX.toFixed(1)},${pontoY.toFixed(1)}`).join(" L ");
  }

  atualizarRotaDaViatura(viatura, posicaoAtual, malhaViaria) {
    if (viatura.status !== STATUS_VIATURA.EM_DESPACHO) {
      const rotaExistente = this.rotasPorViatura.get(viatura.identificador);
      if (rotaExistente) {
        rotaExistente.remove();
        this.rotasPorViatura.delete(viatura.identificador);
      }
      return;
    }

    let caminhoSvg = this.rotasPorViatura.get(viatura.identificador);
    const identificadorOcorrenciaTexto = String(viatura.identificadorOcorrenciaAtual ?? "");

    if (!caminhoSvg) {
      caminhoSvg = criarElementoSvg("path", {
        class: "linha-rota",
        "data-viatura-id": viatura.identificador,
        "data-ocorrencia-id": identificadorOcorrenciaTexto,
      });
      this.camadaRotas.appendChild(caminhoSvg);
      this.rotasPorViatura.set(viatura.identificador, caminhoSvg);
      this.aoSincronizarDestaque();
    } else if (caminhoSvg.dataset.ocorrenciaId !== identificadorOcorrenciaTexto) {
      caminhoSvg.dataset.ocorrenciaId = identificadorOcorrenciaTexto;
      this.aoSincronizarDestaque();
    }

    caminhoSvg.setAttribute("d", this.construirTrajetoSvg(viatura, posicaoAtual, malhaViaria));
  }

  sinalizarRemanejamento({
    viaturaAnterior,
    novaViatura,
    cruzamento,
    economiaMetros,
    malhaViaria,
    camadaOndasClique,
  }) {
    const posicaoNova = this.calcularPosicaoNaFaixa(novaViatura, malhaViaria);
    const posicaoAnterior = this.calcularPosicaoNaFaixa(viaturaAnterior, malhaViaria);

    const ondaNova = criarElementoSvg("circle", {
      class: "onda-remanejamento-nova",
      cx: posicaoNova.posicaoX.toFixed(1),
      cy: posicaoNova.posicaoY.toFixed(1),
      r: 7,
    });
    const ondaLiberada = criarElementoSvg("circle", {
      class: "onda-remanejamento-liberada",
      cx: posicaoAnterior.posicaoX.toFixed(1),
      cy: posicaoAnterior.posicaoY.toFixed(1),
      r: 6,
    });
    camadaOndasClique.appendChild(ondaNova);
    camadaOndasClique.appendChild(ondaLiberada);
    setTimeout(() => {
      ondaNova.remove();
      ondaLiberada.remove();
    }, 700);

    const rotaNova = this.rotasPorViatura.get(novaViatura.identificador);
    if (rotaNova) {
      rotaNova.classList.remove("remanejada");
      void (rotaNova.getBBox && rotaNova.getBBox());
      rotaNova.classList.add("remanejada");
      setTimeout(() => rotaNova.classList.remove("remanejada"), 600);
    }

    const textoEconomia = economiaMetros > 0 ? ` · −${Math.round(economiaMetros)} m` : "";
    const textoAviso = `${viaturaAnterior.rotulo} → ${novaViatura.rotulo}${textoEconomia}`;
    const larguraCaixa = Math.max(120, textoAviso.length * 5.7 + 16);
    const metadeLargura = larguraCaixa / 2;
    const avisoX = Math.max(
      metadeLargura + 12,
      Math.min(this.configuracao.LARGURA_MAPA - metadeLargura - 12, cruzamento.posicaoX)
    );
    const avisoY = cruzamento.posicaoY < 60 ? cruzamento.posicaoY + 28 : cruzamento.posicaoY - 26;

    const grupoAviso = criarElementoSvg("g", {
      class: "aviso-remanejamento",
      transform: `translate(${avisoX.toFixed(1)},${avisoY.toFixed(1)})`,
    });
    const conteudoAviso = criarElementoSvg("g", { class: "aviso-remanejamento-conteudo" });
    conteudoAviso.appendChild(
      criarElementoSvg("rect", {
        class: "aviso-remanejamento-fundo",
        x: (-metadeLargura).toFixed(1),
        y: -11,
        width: larguraCaixa.toFixed(1),
        height: 22,
        rx: 5,
      })
    );
    const textoSvg = criarElementoSvg("text", {
      class: "aviso-remanejamento-texto",
      x: 0,
      y: 3.5,
      "text-anchor": "middle",
    });
    textoSvg.textContent = textoAviso;
    conteudoAviso.appendChild(textoSvg);
    grupoAviso.appendChild(conteudoAviso);
    camadaOndasClique.appendChild(grupoAviso);

    setTimeout(() => grupoAviso.remove(), 2400);
  }
}
