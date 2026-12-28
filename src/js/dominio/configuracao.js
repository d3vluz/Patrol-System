/**
 * Patrol-System/src/js/dominio/configuracao.js
 * ---------------------------------------------------------------------------
 * Contratos estáticos e parâmetros imutáveis da simulação: dimensões da
 * malha, limites de velocidade, tempo de atendimento no local, além dos
 * enums de status (viaturas e ocorrências) e nomes dos eventos de domínio.
 */

export const CONFIGURACAO_SIMULACAO = Object.freeze({
  MARGEM_MAPA: 50,
  LARGURA_MAPA: 720,
  ALTURA_MAPA: 720,
  RAIO_CRUZAMENTO: 10,
  DESLOCAMENTO_FAIXA_MAO_DUPLA: 4.5,
  VELOCIDADE_PATRULHA_MINIMA: 70,
  VELOCIDADE_PATRULHA_MAXIMA: 95,
  MULTIPLICADOR_VELOCIDADE_DESPACHO: 1.5,
  TEMPO_ATENDIMENTO_NO_LOCAL_SEGUNDOS: 4,
  MARGEM_MINIMA_REMANEJAMENTO_METROS: 15,
  LIMITE_ITENS_REGISTRO: 60,
  CODIGOS_VIATURAS: Object.freeze([
    "01", "02", "03", "04", "05", "06", "07", "08",
    "09", "10", "11", "12", "13", "14", "15",
  ]),
});

export const STATUS_VIATURA = Object.freeze({
  PATRULHANDO: "patrulhando",
  EM_DESPACHO: "emDespacho",
  NO_LOCAL: "noLocal",
});

export const STATUS_OCORRENCIA = Object.freeze({
  NA_FILA: "naFila",
  ATRIBUIDA: "atribuida",
  EM_ATENDIMENTO: "emAtendimento",
  CONCLUIDA: "concluida",
  SEM_ROTA: "semRota",
});

export const EVENTOS_SIMULACAO = Object.freeze({
  MALHA_GERADA: "malhaGerada",
  FROTA_REINICIADA: "frotaReiniciada",
  VIATURA_ATUALIZADA: "viaturaAtualizada",
  OCORRENCIA_CRIADA: "ocorrenciaCriada",
  OCORRENCIA_DUPLICADA: "ocorrenciaDuplicada",
  OCORRENCIA_DESPACHADA: "ocorrenciaDespachada",
  OCORRENCIA_REMANEJADA: "ocorrenciaRemanejada",
  VIATURA_CHEGOU_NO_LOCAL: "viaturaChegouNoLocal",
  OCORRENCIA_CONCLUIDA: "ocorrenciaConcluida",
  OCORRENCIA_SEM_ROTA: "ocorrenciaSemRota",
  HISTORICO_LIMPO: "historicoLimpo",
  SIMULACAO_REINICIADA: "simulacaoReiniciada",
  MENSAGEM_SISTEMA: "mensagemSistema",
});
