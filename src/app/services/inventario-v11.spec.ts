import { describe, expect, it } from 'vitest';
import {
  CONCENTRADO_BASE_INICIAL,
  COSTO_BASE_INICIAL_CENTAVOS,
  PRECIO_BASE_INICIAL_CENTAVOS,
  agregarLoteSinReescribir,
  ajustesIniciales,
  cambiarPreciosBase,
  gananciaBrutaEstimadaCentavos,
  leerEstadoGuardado,
  normalizarConcentrado,
  parsearImporteCentavos,
  type EstadoNegocioPrecios
} from './precios-base.util';
import {
  columnasTrasMigracionProductos,
  esDuplicadoProducto,
  type ClaveProducto
} from './productos-clave.util';
import {
  canonizarPorcentajeConcentracion,
  esConcentracionEstandar,
  esPerfumeSoloCatalogo,
  presentarConcentracionEncargo
} from './concentracion-encargo.util';
import {
  PREMIOS_RULETA_DEFAULT,
  sectoresAngularesRuleta,
  seleccionarPremioPorTicket
} from './promociones.util';

function estadoBase(): EstadoNegocioPrecios {
  return {
    ajustes: ajustesIniciales(),
    productos: [
      {
        id: 1,
        tipoProducto: 'normal',
        sigueTarifa: false,
        precioVentaCentavos: 28000,
        costoReferenciaCentavos: 13700
      },
      {
        id: 2,
        tipoProducto: 'normal',
        sigueTarifa: true,
        precioVentaCentavos: 28000,
        costoReferenciaCentavos: 13700
      },
      {
        id: 3,
        tipoProducto: 'especial',
        sigueTarifa: false,
        precioVentaCentavos: 45000,
        costoReferenciaCentavos: 22000
      }
    ],
    compras: [{ id: 10, costoUnitarioCentavos: 13700 }],
    ventas: [{ id: 20, precioUnitarioCentavos: 28000 }]
  };
}

describe('precios base v1.1', () => {
  it('inicia en $137 y $280', () => {
    const ajustes = ajustesIniciales();
    expect(ajustes.costoBaseCentavos).toBe(COSTO_BASE_INICIAL_CENTAVOS);
    expect(ajustes.precioBaseCentavos).toBe(PRECIO_BASE_INICIAL_CENTAVOS);
    expect(ajustes.costoBaseCentavos).toBe(13700);
    expect(ajustes.precioBaseCentavos).toBe(28000);
    expect(gananciaBrutaEstimadaCentavos(28000, 13700)).toBe(14300);
    expect(CONCENTRADO_BASE_INICIAL).toBe('42%');
    expect(normalizarConcentrado('42')).toBe('42%');
    expect(normalizarConcentrado('42%')).toBe('42%');
    expect(normalizarConcentrado('0')).toBeNull();
    expect(normalizarConcentrado('101')).toBeNull();
  });

  it('rechaza importes inválidos y acepta centavos', () => {
    expect(parsearImporteCentavos('137')).toBe(13700);
    expect(parsearImporteCentavos('137.5')).toBe(13750);
    expect(parsearImporteCentavos('137,50')).toBe(13750);
    expect(parsearImporteCentavos('0')).toBeNull();
    expect(parsearImporteCentavos('0', true)).toBe(0);
    expect(parsearImporteCentavos('-1')).toBeNull();
    expect(parsearImporteCentavos('10.999')).toBeNull();
    expect(parsearImporteCentavos('')).toBeNull();
  });

  it('cambia la tarifa futura y conserva compras, ventas, especiales e individuales', () => {
    const siguiente = cambiarPreciosBase(estadoBase(), 15000, 30000);
    expect(siguiente.ajustes).toEqual({
      costoBaseCentavos: 15000,
      precioBaseCentavos: 30000
    });
    const historico = siguiente.productos.find(p => p.id === 1)!;
    const tarifa = siguiente.productos.find(p => p.id === 2)!;
    const especial = siguiente.productos.find(p => p.id === 3)!;
    expect(historico.precioVentaCentavos).toBe(28000);
    expect(historico.costoReferenciaCentavos).toBe(13700);
    expect(tarifa.precioVentaCentavos).toBe(30000);
    expect(tarifa.costoReferenciaCentavos).toBe(13700);
    expect(especial.precioVentaCentavos).toBe(45000);
    expect(especial.costoReferenciaCentavos).toBe(22000);
    expect(siguiente.compras).toEqual([{ id: 10, costoUnitarioCentavos: 13700 }]);
    expect(siguiente.ventas).toEqual([{ id: 20, precioUnitarioCentavos: 28000 }]);
  });

  it('persiste el cambio al releer el estado guardado', () => {
    const guardado = cambiarPreciosBase(estadoBase(), 16000, 31000);
    const recienAbierto = leerEstadoGuardado(guardado);
    expect(recienAbierto.ajustes.precioBaseCentavos).toBe(31000);
    expect(recienAbierto.ajustes.costoBaseCentavos).toBe(16000);
    expect(recienAbierto.ventas).toEqual(guardado.ventas);
    expect(recienAbierto.compras).toEqual(guardado.compras);
  });

  it('rechaza precios base inválidos', () => {
    expect(() => cambiarPreciosBase(estadoBase(), 0, 28000)).toThrow(/inválidos/);
    expect(() => cambiarPreciosBase(estadoBase(), 13700, -1)).toThrow(/inválidos/);
  });

  it('resurtido FIFO agrega un lote sin reescribir el costo anterior', () => {
    const lotes = agregarLoteSinReescribir(
      [{ id: 1, costoUnitarioCentavos: 13700, cantidad: 2 }],
      { id: 2, costoUnitarioCentavos: 15000, cantidad: 1 }
    );
    expect(lotes[0]!.costoUnitarioCentavos).toBe(13700);
    expect(lotes[1]!.costoUnitarioCentavos).toBe(15000);
    const trasTarifa = cambiarPreciosBase(
      { ...estadoBase(), compras: lotes.map(l => ({ id: l.id, costoUnitarioCentavos: l.costoUnitarioCentavos })) },
      18000,
      32000
    );
    expect(trasTarifa.compras.map(c => c.costoUnitarioCentavos)).toEqual([13700, 15000]);
  });
});

describe('perfumes especiales y migración', () => {
  const normal: ClaveProducto = {
    nombre: 'Aqua',
    mililitros: 60,
    categoria: 'hombre',
    concentracion: '',
    tipoProducto: 'normal',
    condicionEspecial: ''
  };
  const clasico: ClaveProducto = {
    ...normal,
    tipoProducto: 'especial',
    condicionEspecial: 'clasico'
  };
  const arabe: ClaveProducto = {
    ...clasico,
    condicionEspecial: 'arabe'
  };

  it('permite el mismo tamaño con distinta clasificación y precio propio', () => {
    expect(esDuplicadoProducto([normal], clasico)).toBe(false);
    expect(esDuplicadoProducto([clasico], arabe)).toBe(false);
    expect(esDuplicadoProducto([clasico], { ...clasico, nombre: ' aqua ' })).toBe(true);
    const estado = cambiarPreciosBase({
      ...estadoBase(),
      productos: [
        {
          id: 8,
          tipoProducto: 'especial',
          sigueTarifa: false,
          precioVentaCentavos: 50000,
          costoReferenciaCentavos: 25000
        },
        {
          id: 9,
          tipoProducto: 'especial',
          sigueTarifa: false,
          precioVentaCentavos: 62000,
          costoReferenciaCentavos: 31000
        }
      ]
    }, 13700, 99000);
    expect(estado.productos.map(p => p.precioVentaCentavos)).toEqual([50000, 62000]);
  });

  it('repite la migración de columnas sin perder las existentes', () => {
    const historicas = ['id', 'nombre', 'mililitros', 'precio_venta_centavos'];
    const unaVez = columnasTrasMigracionProductos(historicas);
    const dosVeces = columnasTrasMigracionProductos(unaVez);
    expect(unaVez).toEqual(dosVeces);
    expect(unaVez).toContain('nombre');
    expect(unaVez).toContain('precio_venta_centavos');
    expect(unaVez.filter(c => c === 'tipo_producto')).toHaveLength(1);
    expect(unaVez).toContain('condicion_especial');
    expect(unaVez).toContain('sigue_tarifa_general');
  });
});

describe('concentración de encargos', () => {
  it('guarda porcentaje y conserva textos históricos', () => {
    expect(canonizarPorcentajeConcentracion('30')).toBe('30%');
    expect(canonizarPorcentajeConcentracion('30.5')).toBe('30.5%');
    expect(canonizarPorcentajeConcentracion('30,50')).toBe('30.5%');
    expect(canonizarPorcentajeConcentracion('0')).toBe('0%');
    expect(canonizarPorcentajeConcentracion('100')).toBe('100%');
    expect(canonizarPorcentajeConcentracion('100.1')).toBeNull();
    expect(canonizarPorcentajeConcentracion('-1')).toBeNull();
    expect(canonizarPorcentajeConcentracion('EDT')).toBeNull();
    const historicos = ['EDT', 'EDP', 'Parfum'];
    expect(historicos.map(presentarConcentracionEncargo)).toEqual(historicos);
    expect(presentarConcentracionEncargo('30')).toBe('30%');
  });

  it('trata vacía y la tarifa como concentración estándar', () => {
    expect(esConcentracionEstandar('', '42%')).toBe(true);
    expect(esConcentracionEstandar('42%', '42%')).toBe(true);
    expect(esConcentracionEstandar('42', '42%')).toBe(true);
    expect(esConcentracionEstandar('30%', '42%')).toBe(false);
    expect(esPerfumeSoloCatalogo('50%', '42%')).toBe(true);
    expect(esPerfumeSoloCatalogo('42%', '42%')).toBe(false);
  });
});

describe('ruleta visual sin cambiar el sorteo', () => {
  it('iguala los cortes y deja el mínimo de probabilidad en 1%', () => {
    expect(PREMIOS_RULETA_DEFAULT.map(p => p.probabilidadPct)).toEqual([
      25, 16, 11, 9.5, 7, 5.5, 5, 4, 3, 3, 2.5, 2, 2, 1.5, 1, 1, 1
    ]);
    const sectores = sectoresAngularesRuleta();
    const anchos = sectores.map(s => s.finDeg - s.inicioDeg);
    expect(new Set(anchos.map(a => a.toFixed(4))).size).toBe(1);
    const ticket = 100;
    const premio = seleccionarPremioPorTicket(ticket);
    expect(premio.tipo).toBe('desc_5');
    expect(premio.etiqueta).toBe('5% de descuento');
    expect(PREMIOS_RULETA_DEFAULT).toHaveLength(17);
  });
});
