/**
 * Patrol-System/src/js/dominio/viatura.js
 * ---------------------------------------------------------------------------
 * Entidade de domínio que representa uma viatura da frota.
 * Encapsula seu estado operacional (patrulhando, em despacho ou no local),
 * a velocidade efetiva de deslocamento, a fila de arestas da rota e o avanço
 * cinemático sobre a malha viária ao longo do tempo simulado.
 */

import { STATUS_VIATURA } from "./configuracao.js";

export class Viatura {
  constructor({
    identificador,
    codigo,
    identificadorArestaInicial,
    progressoInicial,
    velocidadePatrulha,
    multiplicadorVelocidadeDespacho,
    aceleracaoDespachoAtiva = true,
    tempoAtendimentoSegundos,
  }) {
    this.identificador = identificador;
    this.codigo = codigo;
    this.rotulo = `VTR-${codigo}`;
    this.identificadorArestaAtual = identificadorArestaInicial;
    this.progressoNaAresta = progressoInicial;
    this.velocidadePatrulha = velocidadePatrulha;
    this.multiplicadorVelocidadeDespacho = multiplicadorVelocidadeDespacho;
    this.aceleracaoDespachoAtiva = Boolean(aceleracaoDespachoAtiva);
    this.tempoAtendimentoSegundos = tempoAtendimentoSegundos;

    this.filaDeArestas = [];
    this.status = STATUS_VIATURA.PATRULHANDO;
    this.identificadorCruzamentoDestino = null;
    this.identificadorOcorrenciaAtual = null;
    this.tempoRestanteNoLocal = 0;
  }

  estaDisponivel() {
    return this.status === STATUS_VIATURA.PATRULHANDO;
  }

  estaOcupada() {
    return this.status !== STATUS_VIATURA.PATRULHANDO;
  }

  atribuirOcorrencia({ identificadorOcorrencia, identificadorCruzamentoDestino, rotaEmArestas }) {
    this.filaDeArestas = Array.isArray(rotaEmArestas) ? rotaEmArestas.slice() : [];
    this.status = STATUS_VIATURA.EM_DESPACHO;
    this.identificadorCruzamentoDestino = identificadorCruzamentoDestino;
    this.identificadorOcorrenciaAtual = identificadorOcorrencia;
  }

  iniciarAtendimentoNoLocal() {
    this.status = STATUS_VIATURA.NO_LOCAL;
    this.tempoRestanteNoLocal = this.tempoAtendimentoSegundos;
  }

  liberarParaPatrulha() {
    this.status = STATUS_VIATURA.PATRULHANDO;
    this.identificadorCruzamentoDestino = null;
    this.identificadorOcorrenciaAtual = null;
    this.filaDeArestas = [];
  }

  definirTempoAtendimento(segundos) {
    this.tempoAtendimentoSegundos = segundos;
    if (this.status === STATUS_VIATURA.NO_LOCAL && this.tempoRestanteNoLocal > segundos) {
      this.tempoRestanteNoLocal = segundos;
    }
  }

  definirAceleracaoDespachoAtiva(ativa) {
    this.aceleracaoDespachoAtiva = Boolean(ativa);
  }

  obterVelocidadeEfetiva() {
    if (this.status === STATUS_VIATURA.EM_DESPACHO && this.aceleracaoDespachoAtiva) {
      return this.velocidadePatrulha * this.multiplicadorVelocidadeDespacho;
    }
    return this.velocidadePatrulha;
  }

  avancarNoTempo(deltaSimuladoSegundos, malhaViaria, estrategiaRonda) {
    if (this.status === STATUS_VIATURA.NO_LOCAL) {
      this.tempoRestanteNoLocal -= deltaSimuladoSegundos;
      if (this.tempoRestanteNoLocal <= 0) {
        const identificadorOcorrenciaConcluida = this.identificadorOcorrenciaAtual;
        this.liberarParaPatrulha();
        return { tipo: "atendimentoConcluido", identificadorOcorrencia: identificadorOcorrenciaConcluida };
      }
      return null;
    }

    let distanciaDisponivel = deltaSimuladoSegundos * this.obterVelocidadeEfetiva();
    let limiteIteracoes = 0;

    while (distanciaDisponivel > 1e-6 && limiteIteracoes < 50) {
      limiteIteracoes++;
      const arestaAtual = malhaViaria.obterAresta(this.identificadorArestaAtual);
      const distanciaRestante = arestaAtual.comprimentoMetros - this.progressoNaAresta;
      const trechoPercorrido = Math.min(distanciaDisponivel, distanciaRestante);

      this.progressoNaAresta += trechoPercorrido;
      distanciaDisponivel -= trechoPercorrido;

      if (this.progressoNaAresta >= arestaAtual.comprimentoMetros - 1e-6) {
        const cruzamentoAlcancado = arestaAtual.destino;

        if (this.filaDeArestas.length > 0) {
          this.identificadorArestaAtual = this.filaDeArestas.shift();
          this.progressoNaAresta = 0;
        } else if (
          this.status === STATUS_VIATURA.EM_DESPACHO &&
          cruzamentoAlcancado === this.identificadorCruzamentoDestino
        ) {
          this.iniciarAtendimentoNoLocal();
          return {
            tipo: "chegouNoLocal",
            identificadorOcorrencia: this.identificadorOcorrenciaAtual,
          };
        } else {
          this.iniciarProximoTrechoDePatrulha(malhaViaria, estrategiaRonda);
        }
      }
    }

    return null;
  }

  iniciarProximoTrechoDePatrulha(malhaViaria, estrategiaRonda) {
    this.identificadorArestaAtual = estrategiaRonda.escolherProximaAresta(this, malhaViaria);
    this.progressoNaAresta = 0;
  }
}
