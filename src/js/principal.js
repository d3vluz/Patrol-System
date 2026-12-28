/**
 * Patrol-System/src/js/principal.js
 * ---------------------------------------------------------------------------
 * Raiz de composição (Composition Root) da aplicação.
 * Instancia e injeta todas as dependências entre a camada de domínio puro e
 * a camada de interface, conecta os eventos do barramento, vincula as ações
 * do usuário no DOM e conduz o loop principal via requestAnimationFrame.
 */

import { CONFIGURACAO_SIMULACAO, EVENTOS_SIMULACAO } from "./dominio/configuracao.js";
import { BarramentoDeEventos } from "./dominio/barramentoDeEventos.js";
import { GeradorDeMalhaViaria } from "./dominio/grafo/geradorDeMalhaViaria.js";
import { EstrategiaRondaAleatoria } from "./dominio/estrategias/estrategiaRondaAleatoria.js";
import { EstrategiaDespachoMenorDistancia } from "./dominio/estrategias/estrategiaDespachoMenorDistancia.js";
import { CentralDeDespacho } from "./dominio/centralDeDespacho.js";
import { ColetorDeMetricas } from "./dominio/coletorDeMetricas.js";
import { MotorDeSimulacao } from "./dominio/motorDeSimulacao.js";

import { RenderizadorDeMapa } from "./interface/renderizadorDeMapa.js";
import { RenderizadorDeFrotaERotas } from "./interface/renderizadorDeFrotaERotas.js";
import { RenderizadorDeOcorrencias } from "./interface/renderizadorDeOcorrencias.js";
import { RenderizadorDePainelFrota } from "./interface/renderizadorDePainelFrota.js";
import { RenderizadorDeTelemetria } from "./interface/renderizadorDeTelemetria.js";
import { RegistroDeSistema } from "./interface/registroDeSistema.js";
import { ControladorDeDestaque } from "./interface/controladorDeDestaque.js";
import { ControladorDeControles } from "./interface/controladorDeControles.js";
import { ControladorDeDocumentacao } from "./interface/controladorDeDocumentacao.js";

function obterElementoObrigatorio(identificador) {
  return document.getElementById(identificador);
}

function inicializarAplicacao() {
  const elementos = {
    mapaSvg: obterElementoObrigatorio("mapaSvg"),
    camadaRuas: obterElementoObrigatorio("camadaRuas"),
    camadaRotulosRuas: obterElementoObrigatorio("camadaRotulosRuas"),
    camadaRotas: obterElementoObrigatorio("camadaRotas"),
    camadaCruzamentos: obterElementoObrigatorio("camadaCruzamentos"),
    camadaOcorrencias: obterElementoObrigatorio("camadaOcorrencias"),
    camadaOndasClique: obterElementoObrigatorio("camadaOndasClique"),
    camadaViaturas: obterElementoObrigatorio("camadaViaturas"),
    listaFrota: obterElementoObrigatorio("listaFrota"),
    resumoFrota: obterElementoObrigatorio("resumoFrota"),
    listaRegistro: obterElementoObrigatorio("listaRegistro"),
    elementoRelogio: obterElementoObrigatorio("relogioSimulacao"),
    indicadorAtivas: obterElementoObrigatorio("indicadorAtivas"),
    indicadorNaFila: obterElementoObrigatorio("indicadorNaFila"),
    indicadorConcluidas: obterElementoObrigatorio("indicadorConcluidas"),
    indicadorTempoMedioResposta: obterElementoObrigatorio("indicadorTempoMedioResposta"),
    indicadorDistanciaMedia: obterElementoObrigatorio("indicadorDistanciaMedia"),
    indicadorOcupacaoFrota: obterElementoObrigatorio("indicadorOcupacaoFrota"),
    contadorAtivasAba: obterElementoObrigatorio("contadorAtivasAba"),
    botaoPausar: obterElementoObrigatorio("botaoPausar"),
    botoesVelocidade: document.querySelectorAll("#seletorVelocidade .opcao-segmentada"),
    botaoOcorrenciaAleatoria: obterElementoObrigatorio("botaoOcorrenciaAleatoria"),
    alternadorOcorrenciasAutomaticas: obterElementoObrigatorio("alternadorOcorrenciasAutomaticas"),
    botoesCadenciaAutomatica: document.querySelectorAll("#seletorFrequenciaAutomatica .opcao-segmentada"),
    alternadorRemanejamentoDinamico: obterElementoObrigatorio("alternadorRemanejamentoDinamico"),
    alternadorAceleracaoDespacho: obterElementoObrigatorio("alternadorAceleracaoDespacho"),
    alternadorDistancias: obterElementoObrigatorio("alternadorDistancias"),
    botaoReiniciarViaturas: obterElementoObrigatorio("botaoReiniciarViaturas"),
    botaoAtualizarFrota: obterElementoObrigatorio("botaoAtualizarFrota"),
    botaoGerarNovoMapa: obterElementoObrigatorio("botaoGerarNovoMapa"),
    botaoLimparRegistro: obterElementoObrigatorio("botaoLimparRegistro"),
  };

  const barramentoDeEventos = new BarramentoDeEventos();
  const geradorDeMalhaViaria = new GeradorDeMalhaViaria(CONFIGURACAO_SIMULACAO);
  const estrategiaRonda = new EstrategiaRondaAleatoria();
  const estrategiaDespacho = new EstrategiaDespachoMenorDistancia();

  const centralDeDespacho = new CentralDeDespacho({
    estrategiaDespacho,
    barramentoDeEventos,
    margemMinimaRemanejamentoMetros: CONFIGURACAO_SIMULACAO.MARGEM_MINIMA_REMANEJAMENTO_METROS,
    remanejamentoDinamicoAtivo: elementos.alternadorRemanejamentoDinamico.checked,
  });

  const coletorDeMetricas = new ColetorDeMetricas(barramentoDeEventos);

  const motorDeSimulacao = new MotorDeSimulacao({
    configuracao: CONFIGURACAO_SIMULACAO,
    geradorDeMalhaViaria,
    centralDeDespacho,
    estrategiaRonda,
    barramentoDeEventos,
  });

  const controladorDeDestaque = new ControladorDeDestaque({
    mapaSvg: elementos.mapaSvg,
    camadaViaturas: elementos.camadaViaturas,
    camadaRotas: elementos.camadaRotas,
    camadaOcorrencias: elementos.camadaOcorrencias,
    camadaCruzamentos: elementos.camadaCruzamentos,
    listaFrota: elementos.listaFrota,
    listaRegistro: elementos.listaRegistro,
    obterViaturaPorId: (identificadorViatura) =>
      motorDeSimulacao.encontrarViaturaPorId(identificadorViatura),
    obterOcorrenciaPorId: (identificadorOcorrencia) =>
      centralDeDespacho.encontrarOcorrenciaPorId(identificadorOcorrencia),
  });

  const renderizadorDeMapa = new RenderizadorDeMapa({
    camadaRuas: elementos.camadaRuas,
    camadaRotulosRuas: elementos.camadaRotulosRuas,
    camadaCruzamentos: elementos.camadaCruzamentos,
    configuracao: CONFIGURACAO_SIMULACAO,
  });

  const renderizadorDeFrotaERotas = new RenderizadorDeFrotaERotas({
    camadaViaturas: elementos.camadaViaturas,
    camadaRotas: elementos.camadaRotas,
    configuracao: CONFIGURACAO_SIMULACAO,
    aoDestacarViatura: (identificadorViatura) =>
      controladorDeDestaque.destacarViatura(identificadorViatura),
    aoLimparDestaque: () => controladorDeDestaque.limpar(),
    aoSincronizarDestaque: () => controladorDeDestaque.sincronizarClasses(),
  });

  const renderizadorDeOcorrencias = new RenderizadorDeOcorrencias({
    camadaOcorrencias: elementos.camadaOcorrencias,
    camadaOndasClique: elementos.camadaOndasClique,
    listaRegistro: elementos.listaRegistro,
    limiteItensRegistro: CONFIGURACAO_SIMULACAO.LIMITE_ITENS_REGISTRO,
    aoDestacarOcorrencia: (identificadorOcorrencia) =>
      controladorDeDestaque.destacarOcorrencia(identificadorOcorrencia),
    aoLimparDestaque: () => controladorDeDestaque.limpar(),
    aoSincronizarDestaque: () => controladorDeDestaque.sincronizarClasses(),
  });

  const renderizadorDePainelFrota = new RenderizadorDePainelFrota({
    listaFrota: elementos.listaFrota,
    resumoFrota: elementos.resumoFrota,
    aoDestacarViatura: (identificadorViatura) =>
      controladorDeDestaque.destacarViatura(identificadorViatura),
    aoLimparDestaque: () => controladorDeDestaque.limpar(),
    aoSincronizarDestaque: () => controladorDeDestaque.sincronizarClasses(),
  });

  const renderizadorDeTelemetria = new RenderizadorDeTelemetria({
    elementoRelogio: elementos.elementoRelogio,
    indicadorAtivas: elementos.indicadorAtivas,
    indicadorNaFila: elementos.indicadorNaFila,
    indicadorConcluidas: elementos.indicadorConcluidas,
    indicadorTempoMedioResposta: elementos.indicadorTempoMedioResposta,
    indicadorDistanciaMedia: elementos.indicadorDistanciaMedia,
    indicadorOcupacaoFrota: elementos.indicadorOcupacaoFrota,
    contadorAtivasAba: elementos.contadorAtivasAba,
  });

  const registroDeSistema = new RegistroDeSistema({
    listaRegistro: elementos.listaRegistro,
    limiteItensRegistro: CONFIGURACAO_SIMULACAO.LIMITE_ITENS_REGISTRO,
  });

  const controladorDeControles = new ControladorDeControles({
    painelLateral: document.querySelector(".painel-lateral"),
    gruposDePainel: document.querySelectorAll(".grupo-painel"),
    botaoAlternarPainelLateral: obterElementoObrigatorio("botaoAlternarPainelLateral"),
    botaoAlternarControle: obterElementoObrigatorio("botaoAlternarControle"),
    botaoAlternarVisualizacao: obterElementoObrigatorio("botaoAlternarVisualizacao"),
    botoesVelocidade: elementos.botoesVelocidade,
    blocoCadenciaAutomatica: obterElementoObrigatorio("blocoCadenciaAutomatica"),
    rotuloCadenciaAtual: obterElementoObrigatorio("rotuloCadenciaAtual"),
    botoesCadenciaAutomatica: elementos.botoesCadenciaAutomatica,
    campoTempoAtendimento: obterElementoObrigatorio("campoTempoAtendimento"),
    rotuloTempoAtendimento: obterElementoObrigatorio("rotuloTempoAtendimento"),
    campoQuantidadeViaturas: obterElementoObrigatorio("campoQuantidadeViaturas"),
    valorViaturasSelecionado: obterElementoObrigatorio("valorViaturasSelecionado"),
    resumoFrotaConfig: obterElementoObrigatorio("resumoFrotaConfig"),
    botaoDiminuirViaturas: obterElementoObrigatorio("botaoDiminuirViaturas"),
    botaoAumentarViaturas: obterElementoObrigatorio("botaoAumentarViaturas"),
    botaoAtualizarFrota: elementos.botaoAtualizarFrota,
    botoesPresetMalha: document.querySelectorAll(".botao-preset"),
    campoQuantidadeCruzamentos: obterElementoObrigatorio("campoQuantidadeCruzamentos"),
    rotuloQuantidadeCruzamentos: obterElementoObrigatorio("rotuloQuantidadeCruzamentos"),
    campoQuantidadeRuas: obterElementoObrigatorio("campoQuantidadeRuas"),
    rotuloQuantidadeRuas: obterElementoObrigatorio("rotuloQuantidadeRuas"),
    campoProporcaoMaoUnica: obterElementoObrigatorio("campoProporcaoMaoUnica"),
    rotuloProporcaoMaoUnica: obterElementoObrigatorio("rotuloProporcaoMaoUnica"),
  });

  const controladorDeDocumentacao = new ControladorDeDocumentacao({
    botaoAbrirAjuda: obterElementoObrigatorio("botaoAbrirAjuda"),
    botaoFecharAjuda: obterElementoObrigatorio("botaoFecharAjuda"),
    sobreposicaoAjuda: obterElementoObrigatorio("sobreposicaoAjuda"),
    conteudoModalAjuda: obterElementoObrigatorio("conteudoModalAjuda"),
    botoesModoAjuda: document.querySelectorAll("#seletorModoAjuda .opcao-segmentada"),
    campoBuscaAjuda: obterElementoObrigatorio("campoBuscaAjuda"),
    botaoLimparBuscaAjuda: obterElementoObrigatorio("botaoLimparBuscaAjuda"),
    resumoBuscaAjuda: obterElementoObrigatorio("resumoBuscaAjuda"),
    estadoVazioBuscaAjuda: obterElementoObrigatorio("estadoVazioBuscaAjuda"),
    botaoResetarBuscaVazia: obterElementoObrigatorio("botaoResetarBuscaVazia"),
    linksSumarioAjuda: document.querySelectorAll(".link-sumario"),
  });

  const atualizarTelemetria = () => {
    const resumoMetricas = coletorDeMetricas.gerarResumo({
      ocorrencias: centralDeDespacho.obterTodasOcorrencias(),
      viaturas: motorDeSimulacao.viaturas,
    });
    renderizadorDeTelemetria.atualizarMetricas(resumoMetricas);
    renderizadorDeTelemetria.atualizarRelogio(motorDeSimulacao.tempoSimuladoSegundos);
  };

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.SIMULACAO_REINICIADA, () => {
    controladorDeDestaque.limpar();
    renderizadorDeOcorrencias.limparTudo();
    renderizadorDeFrotaERotas.limparRotas();
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.MALHA_GERADA, ({ malhaViaria }) => {
    renderizadorDeMapa.renderizar(malhaViaria);
    renderizadorDeMapa.definirVisibilidadeDistancias(elementos.alternadorDistancias.checked);
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.FROTA_REINICIADA, ({ viaturas }) => {
    renderizadorDeFrotaERotas.reconstruirViaturas(viaturas);
    renderizadorDeFrotaERotas.atualizarQuadro(viaturas, motorDeSimulacao.malhaViaria);
    renderizadorDePainelFrota.renderizar(viaturas);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.VIATURA_ATUALIZADA, () => {
    renderizadorDePainelFrota.renderizar(motorDeSimulacao.viaturas);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_CRIADA, ({ ocorrencia, origem }) => {
    const cruzamento = motorDeSimulacao.malhaViaria.obterCruzamento(ocorrencia.identificadorCruzamento);
    if (origem !== "manual") {
      renderizadorDeOcorrencias.criarOndaDeClique(cruzamento.posicaoX, cruzamento.posicaoY);
    }
    renderizadorDeOcorrencias.renderizarMarcador(
      ocorrencia,
      cruzamento,
      motorDeSimulacao.velocidadeSimulacao
    );
    renderizadorDeOcorrencias.atualizarCartao(ocorrencia);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_DUPLICADA, ({ ocorrencia }) => {
    renderizadorDeOcorrencias.piscarMarcador(ocorrencia.identificador);
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_DESPACHADA, ({ ocorrencia }) => {
    const cruzamento = motorDeSimulacao.malhaViaria.obterCruzamento(ocorrencia.identificadorCruzamento);
    renderizadorDeOcorrencias.renderizarMarcador(
      ocorrencia,
      cruzamento,
      motorDeSimulacao.velocidadeSimulacao
    );
    renderizadorDeOcorrencias.atualizarCartao(ocorrencia);
    renderizadorDeFrotaERotas.atualizarQuadro(
      motorDeSimulacao.viaturas,
      motorDeSimulacao.malhaViaria
    );
    renderizadorDePainelFrota.renderizar(motorDeSimulacao.viaturas);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(
    EVENTOS_SIMULACAO.OCORRENCIA_REMANEJADA,
    ({
      ocorrencia,
      viaturaAnterior,
      novaViatura,
      distanciaRestanteAnteriorMetros,
      novaDistanciaMetros,
    }) => {
      const cruzamento = motorDeSimulacao.malhaViaria.obterCruzamento(
        ocorrencia.identificadorCruzamento
      );
      const economiaMetros = distanciaRestanteAnteriorMetros - novaDistanciaMetros;

      renderizadorDeOcorrencias.atualizarCartao(ocorrencia);
      renderizadorDeOcorrencias.sinalizarCartaoRemanejado(ocorrencia.identificador);
      renderizadorDeFrotaERotas.atualizarQuadro(
        motorDeSimulacao.viaturas,
        motorDeSimulacao.malhaViaria
      );
      renderizadorDeFrotaERotas.sinalizarRemanejamento({
        viaturaAnterior,
        novaViatura,
        cruzamento,
        economiaMetros,
        malhaViaria: motorDeSimulacao.malhaViaria,
        camadaOndasClique: elementos.camadaOndasClique,
      });
      renderizadorDePainelFrota.renderizar(motorDeSimulacao.viaturas);
      controladorDeDestaque.sincronizarClasses();
      atualizarTelemetria();
    }
  );

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.VIATURA_CHEGOU_NO_LOCAL, ({ ocorrencia }) => {
    const cruzamento = motorDeSimulacao.malhaViaria.obterCruzamento(ocorrencia.identificadorCruzamento);
    renderizadorDeOcorrencias.renderizarMarcador(
      ocorrencia,
      cruzamento,
      motorDeSimulacao.velocidadeSimulacao
    );
    renderizadorDeOcorrencias.atualizarCartao(ocorrencia);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_CONCLUIDA, ({ ocorrencia }) => {
    renderizadorDeOcorrencias.atualizarCartao(ocorrencia);
    renderizadorDeOcorrencias.removerMarcador(ocorrencia.identificador);
    controladorDeDestaque.limparSeOcorrenciaAtiva(ocorrencia.identificador);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.OCORRENCIA_SEM_ROTA, ({ ocorrencia }) => {
    const cruzamento = motorDeSimulacao.malhaViaria.obterCruzamento(ocorrencia.identificadorCruzamento);
    renderizadorDeOcorrencias.renderizarMarcador(
      ocorrencia,
      cruzamento,
      motorDeSimulacao.velocidadeSimulacao
    );
    renderizadorDeOcorrencias.atualizarCartao(ocorrencia);
    atualizarTelemetria();
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.HISTORICO_LIMPO, ({ identificadoresRemovidos }) => {
    renderizadorDeOcorrencias.removerCartoesPorIds(identificadoresRemovidos);
  });

  barramentoDeEventos.inscrever(EVENTOS_SIMULACAO.MENSAGEM_SISTEMA, ({ tipo, texto }) => {
    registroDeSistema.adicionarMensagem({
      tipo,
      texto,
      tempoSimuladoSegundos: motorDeSimulacao.tempoSimuladoSegundos,
    });
  });

  elementos.mapaSvg.addEventListener("click", (eventoClique) => {
    const pontoTela = elementos.mapaSvg.createSVGPoint();
    pontoTela.x = eventoClique.clientX;
    pontoTela.y = eventoClique.clientY;
    const matrizInversa = elementos.mapaSvg.getScreenCTM().inverse();
    const pontoMapa = pontoTela.matrixTransform(matrizInversa);

    renderizadorDeOcorrencias.criarOndaDeClique(pontoMapa.x, pontoMapa.y);
    const cruzamentoMaisProximo = motorDeSimulacao.malhaViaria.encontrarCruzamentoMaisProximo(
      pontoMapa.x,
      pontoMapa.y
    );
    motorDeSimulacao.registrarOcorrenciaNoCruzamento(cruzamentoMaisProximo.identificador, "manual");
  });

  let instanteUltimoQuadro = null;

  elementos.botaoPausar.addEventListener("click", () => {
    const simulacaoPausada = motorDeSimulacao.alternarPausa();
    const textoBotao = elementos.botaoPausar.querySelector(".texto-botao");

    if (textoBotao) {
      textoBotao.textContent = simulacaoPausada ? "Retomar" : "Pausar";
    }
    elementos.botaoPausar.setAttribute(
      "aria-label",
      simulacaoPausada ? "Retomar simulação" : "Pausar simulação"
    );
    document.body.classList.toggle("simulacao-pausada", simulacaoPausada);
    instanteUltimoQuadro = null;
  });

  elementos.alternadorOcorrenciasAutomaticas.addEventListener("change", (evento) => {
    const modoAtivo = evento.target.checked;
    controladorDeControles.definirVisibilidadeCadencia(modoAtivo);
    motorDeSimulacao.definirOcorrenciasAutomaticas(modoAtivo);
  });

  elementos.alternadorRemanejamentoDinamico.addEventListener("change", (evento) => {
    motorDeSimulacao.definirRemanejamentoDinamico(evento.target.checked);
  });

  elementos.alternadorAceleracaoDespacho.addEventListener("change", (evento) => {
    motorDeSimulacao.definirAceleracaoDespachoAtiva(evento.target.checked);
  });

  elementos.alternadorDistancias.addEventListener("change", () => {
    renderizadorDeMapa.definirVisibilidadeDistancias(elementos.alternadorDistancias.checked);
  });

  elementos.botaoOcorrenciaAleatoria.addEventListener("click", () => {
    motorDeSimulacao.registrarOcorrenciaAleatoria();
  });

  elementos.botaoLimparRegistro.addEventListener("click", () => {
    centralDeDespacho.limparHistoricoFinalizado();
  });

  elementos.botaoReiniciarViaturas.addEventListener("click", () => {
    motorDeSimulacao.reiniciarViaturas();
  });

  elementos.botaoGerarNovoMapa.addEventListener("click", () => {
    const configuracaoMalha = controladorDeControles.lerConfiguracaoDaMalha();
    motorDeSimulacao.gerarNovaMalha({ ...configuracaoMalha, registrarMensagem: true });
  });

  elementos.botaoAtualizarFrota.addEventListener("click", () => {
    const novaQuantidade = controladorDeControles.lerQuantidadeDeViaturas();
    motorDeSimulacao.atualizarTamanhoDaFrota(novaQuantidade);
    controladorDeControles.sincronizarFrotaAtiva(novaQuantidade);
  });

  controladorDeControles.inicializar({
    aoAlterarVelocidade: (novaVelocidade) => {
      motorDeSimulacao.definirVelocidadeSimulacao(novaVelocidade);
      controladorDeControles.aplicarVelocidadeDasAnimacoes(novaVelocidade);
    },
    aoAlterarCadencia: (intervaloSegundos) => {
      motorDeSimulacao.definirIntervaloOcorrenciasAutomaticas(intervaloSegundos);
    },
    aoAlterarTempoAtendimento: (tempoSegundos) => {
      motorDeSimulacao.definirTempoAtendimento(tempoSegundos);
    },
    aoSelecionarPresetMalha: (configuracaoMalha) => {
      motorDeSimulacao.gerarNovaMalha({ ...configuracaoMalha, registrarMensagem: true });
    },
  });

  controladorDeDocumentacao.inicializar();

  motorDeSimulacao.quantidadeViaturas = controladorDeControles.lerQuantidadeDeViaturas();
  motorDeSimulacao.tempoAtendimentoSegundos = controladorDeControles.lerTempoAtendimento();
  motorDeSimulacao.aceleracaoDespachoAtiva = elementos.alternadorAceleracaoDespacho.checked;

  const configuracaoInicialMalha = controladorDeControles.lerConfiguracaoDaMalha();
  motorDeSimulacao.gerarNovaMalha({ ...configuracaoInicialMalha, registrarMensagem: false });
  controladorDeControles.aplicarVelocidadeDasAnimacoes(motorDeSimulacao.velocidadeSimulacao);

  function executarQuadro(instanteAtualMs) {
    requestAnimationFrame(executarQuadro);

    if (instanteUltimoQuadro === null) {
      instanteUltimoQuadro = instanteAtualMs;
    }
    const deltaRealSegundos = Math.min((instanteAtualMs - instanteUltimoQuadro) / 1000, 0.1);
    instanteUltimoQuadro = instanteAtualMs;

    if (motorDeSimulacao.avancarQuadro(deltaRealSegundos)) {
      renderizadorDeFrotaERotas.atualizarQuadro(
        motorDeSimulacao.viaturas,
        motorDeSimulacao.malhaViaria
      );
      renderizadorDeTelemetria.atualizarRelogio(motorDeSimulacao.tempoSimuladoSegundos);
    }
  }

  requestAnimationFrame(executarQuadro);
}

inicializarAplicacao();
