import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { DatabaseService, type Encargo } from '../services/database.service';
import { EncargosPage } from './encargos.page';

const encargoPendiente = (parcial: Partial<Encargo> = {}): Encargo => ({
  id: 11,
  cliente_id: 5,
  cliente: 'Cliente WhatsApp',
  telefono: '7711234567',
  nombre_perfume: 'Guess',
  mililitros: 60,
  concentracion: '30%',
  cantidad: 1,
  fecha_solicitud: '2026-12-26',
  notas: '',
  estado: 'pendiente',
  compra_id: null,
  operacion_venta_id: null,
  producto_id: null,
  motivo_sin_existencia: '',
  sexo: 'hombre',
  ...parcial
});

describe('Pedido de encargos', () => {
  async function montar(encargos: Encargo[]) {
    const base = {
      listarProductos: vi.fn(async () => []),
      listarEncargos: vi.fn(async () => encargos),
      obtenerAjustesPrecio: vi.fn(async () => ({
        costo_base_centavos: 13700,
        precio_base_centavos: 28000,
        concentrado_base: '42%'
      })),
      prepararEncargoComprado: vi.fn(async () => ({ productoId: 3, alStock: true })),
      confirmarAvisoSinExistencia: vi.fn(async () => undefined)
    };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: DatabaseService, useValue: base },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: { get: () => null } } }
        }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(EncargosPage);
    return { base, component: fixture.componentInstance };
  }

  it('al pedir usa la concentración guardada y deja cambiarla', async () => {
    const pendiente = encargoPendiente({ concentracion: '' });
    const { base, component } = await montar([pendiente]);
    await component.ionViewWillEnter();
    component.abrirEncargo(pendiente);
    expect(component.concentracionPedido).toBe('42%');

    await component.marcarPedido(pendiente);
    expect(base.prepararEncargoComprado).toHaveBeenCalledWith(
      11,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      '42%'
    );

    const otro = encargoPendiente({ id: 12, concentracion: '30%' });
    component.encargos = [otro];
    component.abrirEncargo(otro);
    expect(component.concentracionPedido).toBe('30%');
    component.concentracionPedido = '50';
    base.prepararEncargoComprado.mockResolvedValueOnce({ productoId: 4, alStock: false });
    await component.marcarPedido(otro);
    expect(base.prepararEncargoComprado).toHaveBeenLastCalledWith(
      12,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      '50%'
    );
  });

  it('saca el encargo sin existencia al confirmar que se avisó al cliente', async () => {
    const rojo = encargoPendiente({
      id: 21,
      estado: 'sin_existencia',
      motivo_sin_existencia: 'El proveedor no lo tenia'
    });
    const { base, component } = await montar([rojo]);
    await component.ionViewWillEnter();
    expect(decodeURIComponent(component.enlaceWhatsApp(rojo))).toContain('no pudimos conseguir');
    base.listarEncargos.mockResolvedValueOnce([]);
    await component.confirmarAvisoCliente(rojo);
    expect(base.confirmarAvisoSinExistencia).toHaveBeenCalledWith(21);
    expect(component.resumen).toEqual([]);
  });
});
