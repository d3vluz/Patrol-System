/**
 * Patrol-System/src/js/dominio/grafo/conectividadeGrafo.js
 * ---------------------------------------------------------------------------
 * Algoritmos estruturais da malha viária:
 *   - ConjuntoDisjunto + Kruskal: constrói a Árvore Geradora Mínima e adiciona
 *     ruas extras mais curtas até atingir o total desejado.
 *   - Pontes (Tarjan): identifica vias críticas que precisam ser mão dupla.
 *   - Componentes fortemente conexos (Tarjan): converte pontualmente vias de
 *     mão única até garantir alcance entre todos os cruzamentos.
 */

class ConjuntoDisjunto {
  constructor(quantidadeElementos) {
    this.pais = Array.from({ length: quantidadeElementos }, (_, indice) => indice);
  }

  encontrarRaiz(elemento) {
    let atual = elemento;
    while (this.pais[atual] !== atual) {
      this.pais[atual] = this.pais[this.pais[atual]];
      atual = this.pais[atual];
    }
    return atual;
  }

  unir(primeiroElemento, segundoElemento) {
    const raizPrimeiro = this.encontrarRaiz(primeiroElemento);
    const raizSegundo = this.encontrarRaiz(segundoElemento);
    if (raizPrimeiro === raizSegundo) {
      return false;
    }
    this.pais[raizPrimeiro] = raizSegundo;
    return true;
  }
}

function calcularDistanciaEuclidiana(primeiroCruzamento, segundoCruzamento) {
  return Math.hypot(
    primeiroCruzamento.posicaoX - segundoCruzamento.posicaoX,
    primeiroCruzamento.posicaoY - segundoCruzamento.posicaoY
  );
}

export function construirConexoesBase(cruzamentos, quantidadeMinimaRuas) {
  const paresCandidatos = [];
  for (let indiceOrigem = 0; indiceOrigem < cruzamentos.length; indiceOrigem++) {
    for (let indiceDestino = indiceOrigem + 1; indiceDestino < cruzamentos.length; indiceDestino++) {
      paresCandidatos.push({
        primeiroCruzamento: indiceOrigem,
        segundoCruzamento: indiceDestino,
        distanciaGeometrica: calcularDistanciaEuclidiana(
          cruzamentos[indiceOrigem],
          cruzamentos[indiceDestino]
        ),
      });
    }
  }

  paresCandidatos.sort((primeiroPar, segundoPar) =>
    primeiroPar.distanciaGeometrica - segundoPar.distanciaGeometrica
  );

  const conjuntoDisjunto = new ConjuntoDisjunto(cruzamentos.length);
  const arvoreGeradoraMinima = [];
  const conexoesExcedentes = [];

  for (const par of paresCandidatos) {
    const conectouComponentes = conjuntoDisjunto.unir(
      par.primeiroCruzamento,
      par.segundoCruzamento
    );
    if (conectouComponentes) {
      arvoreGeradoraMinima.push(par);
    } else {
      conexoesExcedentes.push(par);
    }
  }

  const totalDesejado = Math.max(
    cruzamentos.length - 1,
    Math.min(quantidadeMinimaRuas, paresCandidatos.length)
  );
  const conexoesEscolhidas = arvoreGeradoraMinima.slice();

  for (const parExtra of conexoesExcedentes) {
    if (conexoesEscolhidas.length >= totalDesejado) {
      break;
    }
    conexoesEscolhidas.push(parExtra);
  }

  return conexoesEscolhidas;
}

export function identificarIndicesDePontes(quantidadeCruzamentos, conexoesBase) {
  const adjacenciasNaoDirecionadas = Array.from({ length: quantidadeCruzamentos }, () => []);
  conexoesBase.forEach((conexao, indiceConexao) => {
    adjacenciasNaoDirecionadas[conexao.primeiroCruzamento].push({
      vizinho: conexao.segundoCruzamento,
      indiceConexao,
    });
    adjacenciasNaoDirecionadas[conexao.segundoCruzamento].push({
      vizinho: conexao.primeiroCruzamento,
      indiceConexao,
    });
  });

  const tempoDescoberta = new Array(quantidadeCruzamentos).fill(-1);
  const menorAlcancavel = new Array(quantidadeCruzamentos).fill(-1);
  const indicesDePontes = new Set();
  let contadorTempo = 0;

  function explorarEmProfundidade(cruzamentoAtual, indiceConexaoPai) {
    tempoDescoberta[cruzamentoAtual] = menorAlcancavel[cruzamentoAtual] = contadorTempo++;

    for (const { vizinho, indiceConexao } of adjacenciasNaoDirecionadas[cruzamentoAtual]) {
      if (indiceConexao === indiceConexaoPai) {
        continue;
      }

      if (tempoDescoberta[vizinho] === -1) {
        explorarEmProfundidade(vizinho, indiceConexao);
        menorAlcancavel[cruzamentoAtual] = Math.min(
          menorAlcancavel[cruzamentoAtual],
          menorAlcancavel[vizinho]
        );
        if (menorAlcancavel[vizinho] > tempoDescoberta[cruzamentoAtual]) {
          indicesDePontes.add(indiceConexao);
        }
      } else {
        menorAlcancavel[cruzamentoAtual] = Math.min(
          menorAlcancavel[cruzamentoAtual],
          tempoDescoberta[vizinho]
        );
      }
    }
  }

  for (let cruzamento = 0; cruzamento < quantidadeCruzamentos; cruzamento++) {
    if (tempoDescoberta[cruzamento] === -1) {
      explorarEmProfundidade(cruzamento, -1);
    }
  }

  return indicesDePontes;
}

export function sortearOrientacaoDasRuas(conexoesBase, indicesDePontes, proporcaoMaoUnica) {
  return conexoesBase.map((conexao, indiceConexao) => {
    // Pontes são forçadas a mão dupla porque orientá-las em um único sentido isolaria uma região do mapa.
    if (indicesDePontes.has(indiceConexao) || Math.random() >= proporcaoMaoUnica) {
      return {
        primeiroCruzamento: conexao.primeiroCruzamento,
        segundoCruzamento: conexao.segundoCruzamento,
        distanciaGeometrica: conexao.distanciaGeometrica,
        ehMaoDupla: true,
      };
    }

    const sentidoDireto = Math.random() < 0.5;
    return {
      primeiroCruzamento: conexao.primeiroCruzamento,
      segundoCruzamento: conexao.segundoCruzamento,
      distanciaGeometrica: conexao.distanciaGeometrica,
      ehMaoDupla: false,
      origem: sentidoDireto ? conexao.primeiroCruzamento : conexao.segundoCruzamento,
      destino: sentidoDireto ? conexao.segundoCruzamento : conexao.primeiroCruzamento,
    };
  });
}

function calcularComponentesFortementeConexos(quantidadeCruzamentos, ruasOrientadas) {
  const adjacenciasDirecionadas = Array.from({ length: quantidadeCruzamentos }, () => []);
  for (const rua of ruasOrientadas) {
    if (rua.ehMaoDupla) {
      adjacenciasDirecionadas[rua.primeiroCruzamento].push(rua.segundoCruzamento);
      adjacenciasDirecionadas[rua.segundoCruzamento].push(rua.primeiroCruzamento);
    } else {
      adjacenciasDirecionadas[rua.origem].push(rua.destino);
    }
  }

  let proximoIndiceVisita = 0;
  const indiceVisita = new Array(quantidadeCruzamentos).fill(-1);
  const menorIndiceAlcancavel = new Array(quantidadeCruzamentos).fill(0);
  const estaNaPilha = new Array(quantidadeCruzamentos).fill(false);
  const pilhaExploracao = [];
  const componentePorCruzamento = new Array(quantidadeCruzamentos).fill(-1);
  let totalComponentes = 0;

  function explorarComponente(cruzamentoAtual) {
    indiceVisita[cruzamentoAtual] = menorIndiceAlcancavel[cruzamentoAtual] = proximoIndiceVisita++;
    pilhaExploracao.push(cruzamentoAtual);
    estaNaPilha[cruzamentoAtual] = true;

    for (const vizinho of adjacenciasDirecionadas[cruzamentoAtual]) {
      if (indiceVisita[vizinho] === -1) {
        explorarComponente(vizinho);
        menorIndiceAlcancavel[cruzamentoAtual] = Math.min(
          menorIndiceAlcancavel[cruzamentoAtual],
          menorIndiceAlcancavel[vizinho]
        );
      } else if (estaNaPilha[vizinho]) {
        menorIndiceAlcancavel[cruzamentoAtual] = Math.min(
          menorIndiceAlcancavel[cruzamentoAtual],
          indiceVisita[vizinho]
        );
      }
    }

    if (menorIndiceAlcancavel[cruzamentoAtual] === indiceVisita[cruzamentoAtual]) {
      while (true) {
        const cruzamentoDesempilhado = pilhaExploracao.pop();
        estaNaPilha[cruzamentoDesempilhado] = false;
        componentePorCruzamento[cruzamentoDesempilhado] = totalComponentes;
        if (cruzamentoDesempilhado === cruzamentoAtual) {
          break;
        }
      }
      totalComponentes++;
    }
  }

  for (let cruzamento = 0; cruzamento < quantidadeCruzamentos; cruzamento++) {
    if (indiceVisita[cruzamento] === -1) {
      explorarComponente(cruzamento);
    }
  }

  return { componentePorCruzamento, totalComponentes };
}

export function garantirConectividadeForte(quantidadeCruzamentos, ruasOrientadas) {
  // Converte pontualmente ruas de mão única entre componentes distintos em mão dupla até restar um único componente.
  for (let iteracao = 0; iteracao < 1000; iteracao++) {
    const { componentePorCruzamento, totalComponentes } = calcularComponentesFortementeConexos(
      quantidadeCruzamentos,
      ruasOrientadas
    );
    if (totalComponentes <= 1) {
      break;
    }

    let converteuAlgumaRua = false;
    for (const rua of ruasOrientadas) {
      if (
        !rua.ehMaoDupla &&
        componentePorCruzamento[rua.origem] !== componentePorCruzamento[rua.destino]
      ) {
        rua.ehMaoDupla = true;
        converteuAlgumaRua = true;
        break;
      }
    }

    if (!converteuAlgumaRua) {
      break;
    }
  }

  return ruasOrientadas;
}
