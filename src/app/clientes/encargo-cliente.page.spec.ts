import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular';
import { describe, expect, it, vi } from 'vitest';
import { DatabaseService } from '../services/database.service';
import { EncargoClientePage } from './encargo-cliente.page';

describe('Encargo del cliente', () => {
  async function montar() {
    const base = {
      listarClientes: vi.fn(async () => [
        { id: 5, nombre: 'Cliente WhatsApp', telefono: '7711234567', avatar: '', sexo: 'mujer' }
      ]),
      obtenerAjustesPrecio: vi.fn(async () => ({
        costo_base_centavos: 13700,
        precio_base_centavos: 28000,
        concentrado_base: '42%'
      })),
      crearEncargo: vi.fn(async () => 9)
    };
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      providers: [
        { provide: DatabaseService, useValue: base },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '5' } } }
        },
        { provide: NavController, useValue: { navigateBack: vi.fn(async () => true) } }
      ]
    }).compileComponents();
    const fixture = TestBed.createComponent(EncargoClientePage);
    return { base, component: fixture.componentInstance };
  }

  it('abre el encargo con la concentración estándar y permite cambiarla', async () => {
    const { base, component } = await montar();
    await component.ionViewWillEnter();
    expect(component.concentracion).toBe('42%');
    expect(component.sexo).toBe('mujer');

    component.nombrePerfume = 'Guess';
    await component.guardar();
    expect(base.crearEncargo).toHaveBeenCalledWith(
      expect.objectContaining({ concentracion: '42%', sexo: 'mujer' })
    );

    await component.ionViewWillEnter();
    component.alternarSexoEncargo();
    component.nombrePerfume = 'Guess';
    await component.guardar();
    expect(base.crearEncargo).toHaveBeenLastCalledWith(
      expect.objectContaining({ sexo: 'hombre' })
    );

    await component.ionViewWillEnter();
    component.nombrePerfume = 'Guess especial';
    component.concentracion = '30';
    await component.guardar();
    expect(base.crearEncargo).toHaveBeenLastCalledWith(
      expect.objectContaining({ concentracion: '30%' })
    );
  });
});
