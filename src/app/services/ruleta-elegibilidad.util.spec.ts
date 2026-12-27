import { describe, expect, it } from 'vitest';
import {
  PERFUMES_PARA_GIRO_DEFAULT,
  contarPerfumesVenta,
  evaluarGiroPorVenta,
  normalizarPerfumesParaGiro
} from './ruleta-elegibilidad.util';

describe('elegibilidad de giro de ruleta', () => {
  it('usa 3 perfumes como umbral inicial', () => {
    expect(PERFUMES_PARA_GIRO_DEFAULT).toBe(3);
  });

  it('regala 1 giro en la primera compra aunque no alcance el umbral', () => {
    expect(evaluarGiroPorVenta({
      esPrimeraCompra: true,
      perfumesEnVenta: 1,
      perfumesParaGiro: 5
    })).toEqual({ otorga: true, motivo: 'primera_compra' });
  });

  it('en la primera compra da un solo giro aunque compre de más', () => {
    expect(evaluarGiroPorVenta({
      esPrimeraCompra: true,
      perfumesEnVenta: 8,
      perfumesParaGiro: 3
    })).toEqual({ otorga: true, motivo: 'primera_compra' });
  });

  it('después de la primera compra exige el umbral configurado', () => {
    expect(evaluarGiroPorVenta({
      esPrimeraCompra: false,
      perfumesEnVenta: 2,
      perfumesParaGiro: 3
    })).toEqual({ otorga: false, motivo: null });

    expect(evaluarGiroPorVenta({
      esPrimeraCompra: false,
      perfumesEnVenta: 3,
      perfumesParaGiro: 3
    })).toEqual({ otorga: true, motivo: 'umbral' });
  });

  it('cuenta las piezas de la venta y rechaza umbrales inválidos', () => {
    expect(contarPerfumesVenta([
      { cantidad: 2 },
      { cantidad: 1 }
    ])).toBe(3);
    expect(() => normalizarPerfumesParaGiro(0)).toThrow(/entre 1 y 99/);
    expect(() => normalizarPerfumesParaGiro(100)).toThrow(/entre 1 y 99/);
    expect(normalizarPerfumesParaGiro('4')).toBe(4);
  });
});
