/**
 * Reglas para otorgar un giro de ruleta después de una venta.
 * La primera compra siempre da 1 giro. Las siguientes respetan el umbral.
 */

export const PERFUMES_PARA_GIRO_DEFAULT = 3;
export const PERFUMES_PARA_GIRO_MIN = 1;
export const PERFUMES_PARA_GIRO_MAX = 99;

export type MotivoGiroRuleta = 'primera_compra' | 'umbral';

export function normalizarPerfumesParaGiro(valor: unknown): number {
  const n = typeof valor === 'number' ? valor : Number(String(valor ?? '').trim());
  if (
    !Number.isSafeInteger(n) ||
    n < PERFUMES_PARA_GIRO_MIN ||
    n > PERFUMES_PARA_GIRO_MAX
  ) {
    throw new Error(
      `Indica cuántos perfumes se necesitan para un giro (entre ${PERFUMES_PARA_GIRO_MIN} y ${PERFUMES_PARA_GIRO_MAX}).`
    );
  }
  return n;
}

export function contarPerfumesVenta(
  lineas: Array<{ cantidad: number }>
): number {
  return lineas.reduce((acc, linea) => {
    const cantidad = Number(linea.cantidad);
    return acc + (Number.isSafeInteger(cantidad) && cantidad > 0 ? cantidad : 0);
  }, 0);
}

export function evaluarGiroPorVenta(datos: {
  esPrimeraCompra: boolean;
  perfumesEnVenta: number;
  perfumesParaGiro: number;
}): { otorga: boolean; motivo: MotivoGiroRuleta | null } {
  const perfumes = Math.max(0, Math.floor(Number(datos.perfumesEnVenta) || 0));
  const umbral = normalizarPerfumesParaGiro(datos.perfumesParaGiro);
  if (perfumes <= 0) {
    return { otorga: false, motivo: null };
  }
  if (datos.esPrimeraCompra) {
    return { otorga: true, motivo: 'primera_compra' };
  }
  if (perfumes >= umbral) {
    return { otorga: true, motivo: 'umbral' };
  }
  return { otorga: false, motivo: null };
}

export function etiquetaMotivoGiro(motivo: MotivoGiroRuleta): string {
  return motivo === 'primera_compra' ? 'Primera compra' : 'Compra mínima';
}
