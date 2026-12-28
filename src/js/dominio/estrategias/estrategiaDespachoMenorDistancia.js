/**
 * Patrol-System/src/js/dominio/estrategias/estrategiaDespachoMenorDistancia.js
 * ---------------------------------------------------------------------------
 * Estratégia de seleção de viatura para despacho baseada na menor distância
 * real pela malha viária: soma o trecho restante da rua atual da viatura ao
 * menor caminho pré-calculado (Dijkstra) até o cruzamento da ocorrência.
 */

export class EstrategiaDespachoMenorDistancia {
  calcularCustoDeslocamento(viatura, cruzamentoDestino, malhaViaria) {
    const arestaAtual = malhaViaria.obterAresta(viatura.identificadorArestaAtual);
    const proximoCruzamento = arestaAtual.destino;
    const distanciaRestanteNaRuaAtual = arestaAtual.comprimentoMetros - viatura.progressoNaAresta;
    const distanciaRestanteDaRota = malhaViaria.obterDistanciaMinima(
      proximoCruzamento,
      cruzamentoDestino
    );

    if (distanciaRestanteDaRota === Infinity) {
      return { distanciaTotal: Infinity, cruzamentoInicialDaRota: proximoCruzamento };
    }

    return {
      distanciaTotal: distanciaRestanteNaRuaAtual + distanciaRestanteDaRota,
      cruzamentoInicialDaRota: proximoCruzamento,
    };
  }

  selecionarMelhorViatura(viaturasDisponiveis, ocorrencia, malhaViaria) {
    let melhorCandidata = null;

    for (const viatura of viaturasDisponiveis) {
      const avaliacao = this.calcularCustoDeslocamento(
        viatura,
        ocorrencia.identificadorCruzamento,
        malhaViaria
      );

      if (
        avaliacao.distanciaTotal < Infinity &&
        (!melhorCandidata || avaliacao.distanciaTotal < melhorCandidata.distanciaTotal)
      ) {
        melhorCandidata = {
          viatura,
          distanciaTotal: avaliacao.distanciaTotal,
          cruzamentoInicialDaRota: avaliacao.cruzamentoInicialDaRota,
        };
      }
    }

    return melhorCandidata;
  }
}
