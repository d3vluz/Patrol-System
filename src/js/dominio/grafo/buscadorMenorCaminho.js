/**
 * Patrol-System/src/js/dominio/grafo/buscadorMenorCaminho.js
 * ---------------------------------------------------------------------------
 * Implementa o algoritmo de Dijkstra sobre o grafo direcionado ponderado e a
 * reconstrução da sequência de arestas correspondente ao menor caminho entre
 * dois cruzamentos.
 */

export function calcularMenoresCaminhosDijkstra(
  cruzamentoOrigem,
  quantidadeCruzamentos,
  arestasDirecionadas,
  adjacenciasPorCruzamento
) {
  const distanciasMinimas = new Array(quantidadeCruzamentos).fill(Infinity);
  const arestaAnteriorPorCruzamento = new Array(quantidadeCruzamentos).fill(null);
  const visitados = new Array(quantidadeCruzamentos).fill(false);

  distanciasMinimas[cruzamentoOrigem] = 0;

  for (let iteracao = 0; iteracao < quantidadeCruzamentos; iteracao++) {
    let cruzamentoMaisProximo = -1;
    let menorDistanciaEncontrada = Infinity;

    for (let candidato = 0; candidato < quantidadeCruzamentos; candidato++) {
      if (!visitados[candidato] && distanciasMinimas[candidato] < menorDistanciaEncontrada) {
        menorDistanciaEncontrada = distanciasMinimas[candidato];
        cruzamentoMaisProximo = candidato;
      }
    }

    if (cruzamentoMaisProximo === -1) {
      break;
    }
    visitados[cruzamentoMaisProximo] = true;

    for (const identificadorAresta of adjacenciasPorCruzamento[cruzamentoMaisProximo]) {
      const aresta = arestasDirecionadas[identificadorAresta];
      const novaDistancia = distanciasMinimas[cruzamentoMaisProximo] + aresta.comprimentoMetros;

      if (novaDistancia < distanciasMinimas[aresta.destino]) {
        distanciasMinimas[aresta.destino] = novaDistancia;
        arestaAnteriorPorCruzamento[aresta.destino] = identificadorAresta;
      }
    }
  }

  return { distanciasMinimas, arestaAnteriorPorCruzamento };
}

export function reconstruirCaminhoDeArestas(
  tabelaMenoresCaminhos,
  arestasDirecionadas,
  cruzamentoOrigem,
  cruzamentoDestino
) {
  const { distanciasMinimas, arestaAnteriorPorCruzamento } = tabelaMenoresCaminhos[cruzamentoOrigem];
  if (distanciasMinimas[cruzamentoDestino] === Infinity) {
    return null;
  }

  const rotaEmArestas = [];
  let cruzamentoAtual = cruzamentoDestino;

  while (cruzamentoAtual !== cruzamentoOrigem) {
    const identificadorAresta = arestaAnteriorPorCruzamento[cruzamentoAtual];
    if (identificadorAresta === null) {
      return null;
    }
    rotaEmArestas.push(identificadorAresta);
    cruzamentoAtual = arestasDirecionadas[identificadorAresta].origem;
  }

  rotaEmArestas.reverse();
  return rotaEmArestas;
}
