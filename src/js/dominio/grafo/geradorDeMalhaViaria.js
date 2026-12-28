/**
 * Patrol-System/src/js/dominio/grafo/geradorDeMalhaViaria.js
 * ---------------------------------------------------------------------------
 * Orquestra o pipeline procedural de geração da cidade (Poisson-disc →
 * Kruskal + arestas extras → pontes de Tarjan → sorteio de sentido e reparo
 * por SCC → tabela de menores caminhos via Dijkstra) e expõe a classe
 * `MalhaViaria` com consultas encapsuladas sobre cruzamentos, ruas e rotas.
 */

import { gerarPosicoesDeCruzamentos } from "./amostradorPoisson.js";
import {
  construirConexoesBase,
  identificarIndicesDePontes,
  sortearOrientacaoDasRuas,
  garantirConectividadeForte,
} from "./conectividadeGrafo.js";
import {
  calcularMenoresCaminhosDijkstra,
  reconstruirCaminhoDeArestas,
} from "./buscadorMenorCaminho.js";

export class MalhaViaria {
  constructor({
    cruzamentos,
    arestasDirecionadas,
    adjacenciasPorCruzamento,
    tabelaMenoresCaminhos,
    quantidadeRuasMaoUnica,
    quantidadeRuasMaoDupla,
  }) {
    this.cruzamentos = cruzamentos;
    this.arestasDirecionadas = arestasDirecionadas;
    this.adjacenciasPorCruzamento = adjacenciasPorCruzamento;
    this.tabelaMenoresCaminhos = tabelaMenoresCaminhos;
    this.quantidadeRuasMaoUnica = quantidadeRuasMaoUnica;
    this.quantidadeRuasMaoDupla = quantidadeRuasMaoDupla;
  }

  obterCruzamento(identificadorCruzamento) {
    return this.cruzamentos[identificadorCruzamento] || null;
  }

  obterAresta(identificadorAresta) {
    return this.arestasDirecionadas[identificadorAresta] || null;
  }

  obterArestasDeSaida(identificadorCruzamento) {
    return this.adjacenciasPorCruzamento[identificadorCruzamento] || [];
  }

  obterIdentificadorArestaAleatoria() {
    return Math.floor(Math.random() * this.arestasDirecionadas.length);
  }

  obterDistanciaMinima(cruzamentoOrigem, cruzamentoDestino) {
    return this.tabelaMenoresCaminhos[cruzamentoOrigem].distanciasMinimas[cruzamentoDestino];
  }

  reconstruirRota(cruzamentoOrigem, cruzamentoDestino) {
    return reconstruirCaminhoDeArestas(
      this.tabelaMenoresCaminhos,
      this.arestasDirecionadas,
      cruzamentoOrigem,
      cruzamentoDestino
    );
  }

  encontrarCruzamentoMaisProximo(posicaoX, posicaoY) {
    let cruzamentoMaisProximo = null;
    let menorDistancia = Infinity;

    for (const cruzamento of this.cruzamentos) {
      const distancia = Math.hypot(
        cruzamento.posicaoX - posicaoX,
        cruzamento.posicaoY - posicaoY
      );
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        cruzamentoMaisProximo = cruzamento;
      }
    }

    return cruzamentoMaisProximo;
  }
}

export class GeradorDeMalhaViaria {
  constructor(configuracao) {
    this.configuracao = configuracao;
  }

  gerar({ quantidadeCruzamentos, quantidadeMinimaRuas, proporcaoMaoUnica }) {
    const cruzamentos = gerarPosicoesDeCruzamentos({
      quantidadeCruzamentos,
      larguraMapa: this.configuracao.LARGURA_MAPA,
      alturaMapa: this.configuracao.ALTURA_MAPA,
      margemMapa: this.configuracao.MARGEM_MAPA,
    });

    const conexoesBase = construirConexoesBase(cruzamentos, quantidadeMinimaRuas);
    const indicesDePontes = identificarIndicesDePontes(cruzamentos.length, conexoesBase);
    const ruasSorteadas = sortearOrientacaoDasRuas(
      conexoesBase,
      indicesDePontes,
      proporcaoMaoUnica
    );
    const ruasConectadas = garantirConectividadeForte(cruzamentos.length, ruasSorteadas);

    const arestasDirecionadas = [];
    const adjacenciasPorCruzamento = Array.from({ length: cruzamentos.length }, () => []);
    let quantidadeRuasMaoUnica = 0;
    let quantidadeRuasMaoDupla = 0;

    const adicionarArestaDirecionada = (origem, destino, comprimentoMetros, ehMaoDupla) => {
      const cruzamentoOrigem = cruzamentos[origem];
      const cruzamentoDestino = cruzamentos[destino];
      const identificador = arestasDirecionadas.length;

      arestasDirecionadas.push({
        identificador,
        origem,
        destino,
        comprimentoMetros,
        ehMaoDupla,
        origemX: cruzamentoOrigem.posicaoX,
        origemY: cruzamentoOrigem.posicaoY,
        destinoX: cruzamentoDestino.posicaoX,
        destinoY: cruzamentoDestino.posicaoY,
      });
      adjacenciasPorCruzamento[origem].push(identificador);
    };

    for (const rua of ruasConectadas) {
      const fatorVariacaoReal = 0.85 + Math.random() * 0.55;
      const comprimentoMetros = Math.max(10, Math.round(rua.distanciaGeometrica * fatorVariacaoReal));

      if (rua.ehMaoDupla) {
        quantidadeRuasMaoDupla++;
        adicionarArestaDirecionada(rua.primeiroCruzamento, rua.segundoCruzamento, comprimentoMetros, true);
        adicionarArestaDirecionada(rua.segundoCruzamento, rua.primeiroCruzamento, comprimentoMetros, true);
      } else {
        quantidadeRuasMaoUnica++;
        adicionarArestaDirecionada(rua.origem, rua.destino, comprimentoMetros, false);
      }
    }

    const tabelaMenoresCaminhos = cruzamentos.map((cruzamento) =>
      calcularMenoresCaminhosDijkstra(
        cruzamento.identificador,
        cruzamentos.length,
        arestasDirecionadas,
        adjacenciasPorCruzamento
      )
    );

    return new MalhaViaria({
      cruzamentos,
      arestasDirecionadas,
      adjacenciasPorCruzamento,
      tabelaMenoresCaminhos,
      quantidadeRuasMaoUnica,
      quantidadeRuasMaoDupla,
    });
  }
}
