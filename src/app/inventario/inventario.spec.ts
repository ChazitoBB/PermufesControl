import { TestBed } from '@angular/core/testing';
import type { Type } from '@angular/core';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { DatabaseService, type Compra, type ExistenciaProducto, type Producto } from '../services/database.service';
import { Tab3Page } from '../tab3/tab3.page';
import { RegistrarPerfumePage } from './registrar-perfume.page';
import { StockPage } from './stock.page';
import { ComprasPage } from './compras.page';

const producto = (parcial: Partial<Producto> & Pick<Producto, 'id' | 'nombre'>): Producto => ({
  mililitros: 60,
  costo_referencia_centavos: 13700,
  precio_venta_centavos: 28000,
  categoria: 'hombre',
  concentracion: '',
  tipo_producto: 'normal',
  condicion_especial: '',
  sigue_tarifa_general: 1,
  descripcion: '',
  ...parcial
});

function crearBase() {
  const productos: Producto[] = [
    producto({ id: 1, nombre: 'Clásico Azul', categoria: 'hombre' }),
    producto({ id: 2, nombre: 'Rosa', categoria: 'mujer', mililitros: 120 }),
    producto({ id: 3, nombre: 'Antiguo', categoria: 'sin_clasificar' }),
    producto({
      id: 4,
      nombre: 'Oud',
      tipo_producto: 'especial',
      condicion_especial: 'arabe',
      costo_referencia_centavos: 20000,
      sigue_tarifa_general: 0
    })
  ];
  const compras: Compra[] = [
    { id: 4, producto_id: 1, nombre: 'Clásico Azul', mililitros: 60, cantidad: 2, costo_unitario_centavos: 13700, fecha: '2026-12-20' },
    { id: 3, producto_id: 2, nombre: 'Rosa', mililitros: 120, cantidad: 1, costo_unitario_centavos: 13700, fecha: '2026-12-19' },
    { id: 2, producto_id: 4, nombre: 'Oud', mililitros: 60, cantidad: 3, costo_unitario_centavos: 20000, fecha: '2026-12-18' },
    { id: 1, producto_id: 1, nombre: 'Clásico Azul', mililitros: 60, cantidad: 5, costo_unitario_centavos: 13700, fecha: '2026-12-01' }
  ];
  const existencias: ExistenciaProducto[] = [
    { producto_id: 1, unidades: 2, inversion_centavos: 27400, ingreso_potencial_centavos: 56000, ganancia_potencial_centavos: 28600 },
    { producto_id: 2, unidades: 0, inversion_centavos: 0, ingreso_potencial_centavos: 0, ganancia_potencial_centavos: 0 },
    { producto_id: 4, unidades: 3, inversion_centavos: 60000, ingreso_potencial_centavos: 90000, ganancia_potencial_centavos: 30000 }
  ];
  return {
    listarProductos: vi.fn(async () => productos),
    listarCompras: vi.fn(async () => compras),
    listarExistencias: vi.fn(async () => existencias),
    obtenerAjustesPrecio: vi.fn(async () => ({
      costo_base_centavos: 13700,
      precio_base_centavos: 28000,
      concentrado_base: '42%'
    })),
    agregarProducto: vi.fn(async () => 5),
    crearProductoConCompraInicial: vi.fn(async () => ({ productoId: 6, compraId: 7 })),
    registrarCompra: vi.fn(async () => undefined),
    actualizarProducto: vi.fn(async () => undefined)
  };
}

describe('Inventario rediseñado', () => {
  async function montar<T>(tipo: Type<T>) {
    const base = crearBase();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DatabaseService, useValue: base }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(tipo);
    return { base, fixture, component: fixture.componentInstance };
  }

  it('conserva los cálculos del resumen de inventario', async () => {
    const { base, component } = await montar(Tab3Page);
    await component.ngOnInit();
    expect(component.totalUnidades).toBe(5);
    expect(component.inversionTotal).toBe(87400);
    expect(component.ingresoPotencial).toBe(146000);
    expect(component.gananciaPotencial).toBe(58600);
    expect(base.listarCompras).not.toHaveBeenCalled();
  });

  it('registra un perfume con la tarifa general y un precio particular', async () => {
    const { base, component } = await montar(RegistrarPerfumePage);
    await component.ionViewWillEnter();
    expect(component.costo).toBe('137.00');
    expect(component.precio).toBe('280.00');

    component.nombre = '  Nuevo  ';
    component.cantidad = 0;
    await component.guardarProducto();
    expect(base.agregarProducto).toHaveBeenCalledWith(
      'Nuevo', 60, 13700, 28000, 'hombre', '42%',
      { tipoProducto: 'normal', sigueTarifa: true, descripcion: '' }
    );

    component.nombre = 'Particular';
    component.precio = '300';
    component.cantidad = 0;
    await component.guardarProducto();
    expect(base.agregarProducto).toHaveBeenLastCalledWith(
      'Particular', 60, 13700, 30000, 'hombre', '42%',
      { tipoProducto: 'normal', sigueTarifa: false, descripcion: '' }
    );

    component.nombre = 'Con stock';
    component.cantidad = 3;
    expect(component.costoEntrada).toBe(41100);
    expect(component.ingresoEntrada).toBe(84000);
    expect(component.gananciaEntrada).toBe(42900);
    expect(component.concentradoBase).toBe('42%');
    await component.guardarProducto();
    expect(base.crearProductoConCompraInicial).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Con stock',
        piezas: 3,
        costoCentavos: 13700,
        precioCentavos: 28000,
        concentracion: '42%',
        sigueTarifa: true,
        fecha: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
      })
    );
  });

  it('rechaza un perfume duplicado y conserva el alta especial', async () => {
    const { base, component } = await montar(RegistrarPerfumePage);
    await component.ionViewWillEnter();
    component.nombre = 'Rosa';
    component.genero = 'mujer';
    component.mililitros = 120;
    component.cantidad = 2;
    component.fecha = '2026-12-23';
    await component.guardarProducto();
    expect(base.agregarProducto).not.toHaveBeenCalled();
    expect(base.crearProductoConCompraInicial).not.toHaveBeenCalled();
    expect(base.registrarCompra).not.toHaveBeenCalled();
    expect(component.error).toContain('Ya existe un perfume');

    component.abrirEspecial();
    expect(component.costoEspecial).toBe('137.00');
    expect(component.precioEspecial).toBe('280.00');
    expect(component.concentracionEspecial).toBe('42%');
    expect(component.generoEspecial).toBe('hombre');
    expect(component.tipoEspecial).toBe('clasico');
    component.alternarGeneroEspecial();
    component.alternarTipoEspecial();
    expect(component.generoEspecial).toBe('mujer');
    expect(component.tipoEspecial).toBe('arabe');
    component.alternarGeneroEspecial();
    component.alternarTipoEspecial();
    component.nombreEspecial = 'Especial nuevo';
    component.tipoEspecial = 'clasico';
    component.costoEspecial = '150';
    component.precioEspecial = '320';
    component.piezasEspecial = 2;
    await component.guardarEspecial();
    expect(base.crearProductoConCompraInicial).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Especial nuevo',
        tipoProducto: 'especial',
        condicionEspecial: 'clasico',
        concentracion: '42%',
        piezas: 2,
        sigueTarifa: false,
        fecha: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)
      })
    );
  });

  it('filtra stock por nombre y género sin alterar existencias', async () => {
    const { component } = await montar(StockPage);
    await component.ionViewWillEnter();
    component.busqueda = 'clasico';
    expect(component.productosVisibles.map(p => p.id)).toEqual([1]);
    component.busqueda = '';
    component.filtroGenero = 'sin_clasificar';
    expect(component.productosVisibles.map(p => p.id)).toEqual([3]);
    expect(component.obtenerUnidades(2)).toBe(0);
    expect(component.obtenerUnidades(1)).toBe(2);
  });

  it('repone existencias desde stock solo con unidades y costo', async () => {
    const { base, component } = await montar(StockPage);
    await component.ionViewWillEnter();
    const rosa = component.productos.find(p => p.id === 2)!;
    component.registrarCompra(rosa);
    expect(component.costoReponer).toBe('137.00');
    component.unidadesReponer = 3;
    component.costoReponer = '140';
    await component.guardarReposicion();
    expect(base.registrarCompra).toHaveBeenCalledWith(2, 3, 14000, expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
    expect(base.agregarProducto).not.toHaveBeenCalled();

    const oud = component.productos.find(p => p.id === 4)!;
    component.registrarCompra(oud);
    expect(component.costoReponer).toBe('200.00');
  });

  it('edita nombre y género sin registrar otra compra', async () => {
    const { base, component } = await montar(StockPage);
    await component.ionViewWillEnter();
    const antiguo = component.productos.find(p => p.id === 3)!;
    component.abrirEditar(antiguo);
    expect(component.generoEditar).toBe('sin_clasificar');
    component.nombreEditar = 'Antiguo corregido';
    component.generoEditar = 'mujer';
    await component.guardarEdicion();
    expect(base.actualizarProducto).toHaveBeenCalledWith(3, expect.objectContaining({
      nombre: 'Antiguo corregido',
      categoria: 'mujer',
      mililitros: 60
    }));
    expect(base.registrarCompra).not.toHaveBeenCalled();
  });

  it('muestra el error si al editar choca con otro perfume', async () => {
    const { base, component } = await montar(StockPage);
    await component.ionViewWillEnter();
    base.actualizarProducto.mockRejectedValueOnce(
      new Error('Ya existe un perfume con el mismo nombre, tamaño, género, concentración y tipo.')
    );
    const clasico = component.productos.find(p => p.id === 1)!;
    component.abrirEditar(clasico);
    component.nombreEditar = 'Rosa';
    await component.guardarEdicion();
    expect(component.errorEditar).toContain('Ya existe un perfume');
    expect(component.productoEditar?.id).toBe(1);
    expect(base.registrarCompra).not.toHaveBeenCalled();
  });

  it('agrupa el historial por fecha y lo abre al tocarla', async () => {
    const { component } = await montar(ComprasPage);
    await component.ionViewWillEnter();
    component.compras = [
      { id: 6, producto_id: 1, nombre: 'One million', mililitros: 60, cantidad: 1, costo_unitario_centavos: 13700, fecha: '2026-12-23' },
      { id: 5, producto_id: 2, nombre: 'Savage', mililitros: 60, cantidad: 1, costo_unitario_centavos: 13700, fecha: '2026-12-23' },
      { id: 4, producto_id: 2, nombre: 'Savage', mililitros: 60, cantidad: 100, costo_unitario_centavos: 13700, fecha: '2026-11-01' }
    ];
    expect(component.comprasPorFecha.map(g => g.fecha)).toEqual(['2026-12-23', '2026-11-01']);
    expect(component.comprasPorFecha[0]).toEqual(expect.objectContaining({
      entradas: 2,
      unidades: 2,
      totalCentavos: 27400
    }));
    expect(component.fechaAbierta('2026-12-23')).toBe(false);
    component.alternarFecha('2026-12-23');
    expect(component.fechaAbierta('2026-12-23')).toBe(true);
    expect(component.comprasPorFecha[0].compras.map(c => c.nombre)).toEqual(['One million', 'Savage']);
    component.alternarFecha('2026-12-23');
    expect(component.fechaAbierta('2026-12-23')).toBe(false);
  });

  it('registra una compra sobre un perfume existente', async () => {
    const { base, component } = await montar(ComprasPage);
    await component.ionViewWillEnter();
    component.seleccionarProducto(1);
    expect(component.costoCompra).toBe('137.00');
    component.cantidadCompra = 4;
    component.fechaCompra = '2026-12-23';
    await component.guardarCompra();
    expect(base.registrarCompra).toHaveBeenCalledWith(1, 4, 13700, '2026-12-23');
    expect(base.agregarProducto).not.toHaveBeenCalled();

    component.seleccionarProducto(4);
    expect(component.costoCompra).toBe('200.00');
  });
});
