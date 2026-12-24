/** Precios base en centavos. No altera ventas, abonos ni costos FIFO históricos. */

export const COSTO_BASE_INICIAL_CENTAVOS = 13700;
export const PRECIO_BASE_INICIAL_CENTAVOS = 28000;
export const CONCENTRADO_BASE_INICIAL = '42%';

export function normalizarConcentrado(valor: string): string | null {
  const limpio = (valor || '').trim().replace(',', '.');
  const coincidencia = limpio.match(/^(\d{1,3})(?:\.0+)?\s*%?$/);
  if (!coincidencia) return null;
  const porcentaje = Number(coincidencia[1]);
  if (!Number.isInteger(porcentaje) || porcentaje <= 0 || porcentaje > 100) return null;
  return `${porcentaje}%`;
}

export interface AjustesPrecio {
  costoBaseCentavos: number;
  precioBaseCentavos: number;
}

export interface ProductoTarifa {
  id: number;
  tipoProducto: 'normal' | 'especial';
  sigueTarifa: boolean;
  precioVentaCentavos: number;
  costoReferenciaCentavos: number;
}

export interface CompraHistorica {
  id: number;
  costoUnitarioCentavos: number;
}

export interface VentaHistorica {
  id: number;
  precioUnitarioCentavos: number;
}

export interface EstadoNegocioPrecios {
  ajustes: AjustesPrecio;
  productos: ProductoTarifa[];
  compras: CompraHistorica[];
  ventas: VentaHistorica[];
}

export function ajustesIniciales(): AjustesPrecio {
  return {
    costoBaseCentavos: COSTO_BASE_INICIAL_CENTAVOS,
    precioBaseCentavos: PRECIO_BASE_INICIAL_CENTAVOS
  };
}

/** Acepta pesos con hasta 2 decimales. Vacío, negativo o impreciso → null. */
export function parsearImporteCentavos(
  texto: string,
  permitirCero = false
): number | null {
  const limpio = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
    return null;
  }
  const pesos = Number(limpio);
  if (!Number.isFinite(pesos)) {
    return null;
  }
  if (permitirCero ? pesos < 0 : pesos <= 0) {
    return null;
  }
  const centavos = Math.round(pesos * 100);
  if (!Number.isSafeInteger(centavos)) {
    return null;
  }
  if (Math.abs(centavos / 100 - pesos) > 0.001) {
    return null;
  }
  return centavos;
}

export function gananciaBrutaEstimadaCentavos(
  precioCentavos: number,
  costoCentavos: number
): number {
  return precioCentavos - costoCentavos;
}

/**
 * Cambia la tarifa futura.
 * Actualiza el precio guardado solo de productos normales que siguen la tarifa.
 * No toca especiales, precios individuales, compras ni ventas.
 */
export function cambiarPreciosBase(
  estado: EstadoNegocioPrecios,
  costoBaseCentavos: number,
  precioBaseCentavos: number
): EstadoNegocioPrecios {
  if (
    !Number.isSafeInteger(costoBaseCentavos) || costoBaseCentavos <= 0 ||
    !Number.isSafeInteger(precioBaseCentavos) || precioBaseCentavos < 0
  ) {
    throw new Error('Precios base inválidos.');
  }
  return {
    ajustes: { costoBaseCentavos, precioBaseCentavos },
    productos: estado.productos.map(p => {
      if (p.tipoProducto === 'especial' || !p.sigueTarifa) {
        return { ...p };
      }
      return { ...p, precioVentaCentavos: precioBaseCentavos };
    }),
    compras: estado.compras.map(c => ({ ...c })),
    ventas: estado.ventas.map(v => ({ ...v }))
  };
}

/** Nuevo lote FIFO: no reescribe el costo de los lotes anteriores. */
export function agregarLoteSinReescribir<T extends { costoUnitarioCentavos: number }>(
  lotes: T[],
  lote: T
): T[] {
  return [...lotes.map(item => ({ ...item })), { ...lote }];
}

/** Una segunda lectura (reinicio) devuelve el mismo estado ya guardado. */
export function leerEstadoGuardado(estado: EstadoNegocioPrecios): EstadoNegocioPrecios {
  return cambiarPreciosBase(
    estado,
    estado.ajustes.costoBaseCentavos,
    estado.ajustes.precioBaseCentavos
  );
}
