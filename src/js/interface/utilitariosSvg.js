/**
 * Patrol-System/src/js/interface/utilitariosSvg.js
 * ---------------------------------------------------------------------------
 * Helpers compartilhados pela camada de interface: criação de elementos no
 * namespace SVG e formatação legível de relógio (HH:MM:SS) e durações em
 * segundos simulados.
 */

const NAMESPACE_SVG = "http://www.w3.org/2000/svg";

export function criarElementoSvg(nomeTag, atributos = {}) {
  const elemento = document.createElementNS(NAMESPACE_SVG, nomeTag);
  for (const [chave, valor] of Object.entries(atributos)) {
    elemento.setAttribute(chave, String(valor));
  }
  return elemento;
}

export function formatarTempoSimulado(totalSegundos) {
  if (totalSegundos == null || !isFinite(totalSegundos)) return "-";
  const segundosInteiros = Math.max(0, Math.floor(totalSegundos));
  const horas = Math.floor(segundosInteiros / 3600) % 24;
  const minutos = Math.floor((segundosInteiros % 3600) / 60);
  const segundos = segundosInteiros % 60;

  return [horas, minutos, segundos]
    .map((parte) => String(parte).padStart(2, "0"))
    .join(":");
}

export function formatarDuracaoSegundos(duracaoSegundos) {
  if (duracaoSegundos == null || !isFinite(duracaoSegundos)) return "-";
  return `${duracaoSegundos.toFixed(1)} s`;
}
