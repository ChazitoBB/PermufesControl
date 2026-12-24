/**
 * Encargos nuevos guardan un porcentaje ("30%").
 * Valores históricos (EDT, EDP, Parfum) se muestran tal cual.
 */

export function canonizarPorcentajeConcentracion(entrada: string): string | null {
  const limpio = entrada.trim().replace('%', '').replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
    return null;
  }
  const valor = Number(limpio);
  if (!Number.isFinite(valor) || valor < 0 || valor > 100) {
    return null;
  }
  const texto = limpio.includes('.')
    ? limpio.replace(/0+$/, '').replace(/\.$/, '')
    : limpio;
  return `${texto}%`;
}

export function presentarConcentracionEncargo(guardado: string | null | undefined): string {
  const texto = (guardado ?? '').trim();
  if (!texto) {
    return '—';
  }
  return canonizarPorcentajeConcentracion(texto) ?? texto;
}
