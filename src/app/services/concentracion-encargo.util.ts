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

/** Concentración comparable: vacía equivale a la tarifa por defecto. */
export function concentracionEfectiva(
  guardado: string | null | undefined,
  concentradoBase: string
): string {
  const base = (concentradoBase || '42%').trim() || '42%';
  const texto = (guardado ?? '').trim();
  if (!texto) {
    return canonizarPorcentajeConcentracion(base) ?? base;
  }
  return canonizarPorcentajeConcentracion(texto) ?? texto;
}

export function esConcentracionEstandar(
  concentracion: string | null | undefined,
  concentradoBase: string
): boolean {
  const efectiva = concentracionEfectiva(concentracion, concentradoBase)
    .toLocaleLowerCase('es-MX');
  const base = concentracionEfectiva(concentradoBase, concentradoBase)
    .toLocaleLowerCase('es-MX');
  return efectiva === base;
}

/** Encargos con concentración distinta viven solo en catálogo, no en stock. */
export function esPerfumeSoloCatalogo(
  concentracion: string | null | undefined,
  concentradoBase: string
): boolean {
  return !esConcentracionEstandar(concentracion, concentradoBase);
}
