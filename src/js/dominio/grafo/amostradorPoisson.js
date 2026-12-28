/**
 * Patrol-System/src/js/dominio/grafo/amostradorPoisson.js
 * ---------------------------------------------------------------------------
 * Gera posições orgânicas para os cruzamentos do mapa usando amostragem
 * Poisson-disc, garantindo espaçamento mínimo entre pontos sem formar uma
 * grade artificial.
 */

function embaralharLista(elementos) {
  for (let indiceAtual = elementos.length - 1; indiceAtual > 0; indiceAtual--) {
    const indiceSorteado = Math.floor(Math.random() * (indiceAtual + 1));
    [elementos[indiceAtual], elementos[indiceSorteado]] = [
      elementos[indiceSorteado],
      elementos[indiceAtual],
    ];
  }
  return elementos;
}

function executarAmostragemPoisson(largura, altura, distanciaMinima, tentativasPorPonto) {
  const tamanhoCelula = distanciaMinima / Math.SQRT2;
  const colunasGrade = Math.ceil(largura / tamanhoCelula);
  const linhasGrade = Math.ceil(altura / tamanhoCelula);
  const gradeEspacial = new Array(colunasGrade * linhasGrade).fill(null);

  const pontosAceitos = [];
  const pontosAtivos = [];

  const obterIndiceCelula = (posicaoX, posicaoY) =>
    Math.floor(posicaoY / tamanhoCelula) * colunasGrade + Math.floor(posicaoX / tamanhoCelula);

  const respeitaDistanciaMinima = (posicaoX, posicaoY) => {
    const colunaCentral = Math.floor(posicaoX / tamanhoCelula);
    const linhaCentral = Math.floor(posicaoY / tamanhoCelula);

    for (
      let linha = Math.max(0, linhaCentral - 2);
      linha <= Math.min(linhasGrade - 1, linhaCentral + 2);
      linha++
    ) {
      for (
        let coluna = Math.max(0, colunaCentral - 2);
        coluna <= Math.min(colunasGrade - 1, colunaCentral + 2);
        coluna++
      ) {
        const vizinho = gradeEspacial[linha * colunasGrade + coluna];
        if (vizinho && Math.hypot(vizinho.posicaoX - posicaoX, vizinho.posicaoY - posicaoY) < distanciaMinima) {
          return false;
        }
      }
    }
    return true;
  };

  const pontoInicial = {
    posicaoX: Math.random() * largura,
    posicaoY: Math.random() * altura,
  };
  pontosAceitos.push(pontoInicial);
  pontosAtivos.push(pontoInicial);
  gradeEspacial[obterIndiceCelula(pontoInicial.posicaoX, pontoInicial.posicaoY)] = pontoInicial;

  while (pontosAtivos.length > 0) {
    const indiceAtivo = Math.floor(Math.random() * pontosAtivos.length);
    const pontoReferencia = pontosAtivos[indiceAtivo];
    let conseguiuPosicionar = false;

    for (let tentativa = 0; tentativa < tentativasPorPonto; tentativa++) {
      const anguloRadianos = Math.random() * Math.PI * 2;
      const raioSorteado = distanciaMinima * (1 + Math.random());
      const candidatoX = pontoReferencia.posicaoX + Math.cos(anguloRadianos) * raioSorteado;
      const candidatoY = pontoReferencia.posicaoY + Math.sin(anguloRadianos) * raioSorteado;

      const dentroDosLimites =
        candidatoX >= 0 && candidatoX < largura && candidatoY >= 0 && candidatoY < altura;

      if (dentroDosLimites && respeitaDistanciaMinima(candidatoX, candidatoY)) {
        const novoPonto = { posicaoX: candidatoX, posicaoY: candidatoY };
        pontosAceitos.push(novoPonto);
        pontosAtivos.push(novoPonto);
        gradeEspacial[obterIndiceCelula(candidatoX, candidatoY)] = novoPonto;
        conseguiuPosicionar = true;
        break;
      }
    }

    if (!conseguiuPosicionar) {
      pontosAtivos.splice(indiceAtivo, 1);
    }
  }

  return pontosAceitos;
}

export function gerarPosicoesDeCruzamentos({
  quantidadeCruzamentos,
  larguraMapa,
  alturaMapa,
  margemMapa,
}) {
  const larguraUtil = larguraMapa - 2 * margemMapa;
  const alturaUtil = alturaMapa - 2 * margemMapa;
  let distanciaMinima = Math.sqrt((larguraUtil * alturaUtil) / quantidadeCruzamentos) * 0.82;
  let pontosGerados = [];

  for (let tentativa = 0; tentativa < 7; tentativa++) {
    pontosGerados = executarAmostragemPoisson(larguraUtil, alturaUtil, distanciaMinima, 26);
    if (pontosGerados.length >= quantidadeCruzamentos) {
      break;
    }
    distanciaMinima *= 0.82;
  }

  embaralharLista(pontosGerados);
  if (pontosGerados.length > quantidadeCruzamentos) {
    pontosGerados = pontosGerados.slice(0, quantidadeCruzamentos);
  }

  while (pontosGerados.length < quantidadeCruzamentos) {
    pontosGerados.push({
      posicaoX: Math.random() * larguraUtil,
      posicaoY: Math.random() * alturaUtil,
    });
  }

  return pontosGerados.map((ponto, indiceCruzamento) => ({
    identificador: indiceCruzamento,
    codigo: String(indiceCruzamento).padStart(2, "0"),
    posicaoX: ponto.posicaoX + margemMapa,
    posicaoY: ponto.posicaoY + margemMapa,
  }));
}
