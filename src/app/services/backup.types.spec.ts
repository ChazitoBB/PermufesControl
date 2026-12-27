import { describe, expect, it } from 'vitest';
import { BackupService } from './backup.service';
import {
  BACKUP_APP_ID,
  BACKUP_FORMAT_VERSION,
  BACKUP_PAYLOAD_MAGIC
} from './backup-crypto';
import type { RespaldoPayload } from './backup.types';

describe('BackupService.validarPayload (ficticio)', () => {
  const servicio = new BackupService({} as never, { esRestoreTest: false } as never);

  const base = (): RespaldoPayload => ({
    magic: BACKUP_PAYLOAD_MAGIC,
    formatVersion: BACKUP_FORMAT_VERSION,
    app: BACKUP_APP_ID,
    createdAt: '2026-11-01T12:00:00.000Z',
    databaseName: 'perfumescontrol',
    tables: {
      clientes: [{ id: 1, nombre: 'Ana', telefono: '' }],
      productos: [{
        id: 10,
        nombre: 'Demo',
        mililitros: 60,
        costo_referencia_centavos: 10000,
        precio_venta_centavos: 28000
      }],
      compras: [{
        id: 100,
        producto_id: 10,
        cantidad: 2,
        costo_unitario_centavos: 10000,
        fecha: '2026-11-01'
      }],
      abonos: [],
      operaciones_venta: [{
        id: 50,
        cliente_id: 1,
        fecha: '2026-11-01',
        abono_id: null
      }],
      ventas: [{
        id: 200,
        cliente_id: 1,
        producto_id: 10,
        cantidad: 1,
        precio_unitario_centavos: 28000,
        fecha: '2026-11-01',
        operacion_id: 50
      }],
      venta_consumos: [{
        id: 300,
        venta_id: 200,
        compra_id: 100,
        cantidad: 1,
        costo_unitario_centavos: 10000
      }],
      encargos: [],
      promocion_codigos: [],
      promocion_canjes: [],
      ruleta_giros: [],
      ajustes_precio: [],
      ajustes_ruleta: [],
      ruleta_oportunidades: []
    },
    counts: {
      clientes: 1,
      productos: 1,
      compras: 1,
      abonos: 0,
      operaciones_venta: 1,
      ventas: 1,
      venta_consumos: 1,
      encargos: 0,
      promocion_codigos: 0,
      promocion_canjes: 0,
      ruleta_giros: 0,
      ajustes_precio: 0,
      ajustes_ruleta: 0,
      ruleta_oportunidades: 0
    }
  });

  it('acepta un payload ficticio consistente', () => {
    expect(() => servicio.validarPayload(base())).not.toThrow();
  });

  it('acepta respaldo v1 sin tablas nuevas (normaliza vacías)', () => {
    const v1 = base();
    v1.formatVersion = 1;
    delete (v1.tables as { encargos?: unknown }).encargos;
    delete (v1.counts as { encargos?: unknown }).encargos;
    expect(() => servicio.validarPayload(v1)).not.toThrow();
  });

  it('rechaza app incorrecta', () => {
    const malo = base();
    (malo as { app: string }).app = 'OtraApp';
    expect(() => servicio.validarPayload(malo)).toThrow(/PerfumesControl/);
  });

  it('rechaza relaciones rotas', () => {
    const malo = base();
    malo.tables.ventas[0]['cliente_id'] = 999;
    expect(() => servicio.validarPayload(malo)).toThrow(/inconsistente/);
  });

  it('acepta v2 sin ajustes_precio y conserva ventas', () => {
    const v2 = base();
    v2.formatVersion = 2;
    delete (v2.tables as { ajustes_precio?: unknown }).ajustes_precio;
    delete (v2.counts as { ajustes_precio?: unknown }).ajustes_precio;
    expect(() => servicio.validarPayload(v2)).not.toThrow();
    expect(v2.tables.ventas[0]!['precio_unitario_centavos']).toBe(28000);
    expect(v2.tables.ajustes_precio).toEqual([]);
  });

  it('acepta v3 sin tablas de ruleta y las completa vacías', () => {
    const v3 = base();
    v3.formatVersion = 3;
    delete (v3.tables as { ajustes_ruleta?: unknown }).ajustes_ruleta;
    delete (v3.tables as { ruleta_oportunidades?: unknown }).ruleta_oportunidades;
    delete (v3.counts as { ajustes_ruleta?: unknown }).ajustes_ruleta;
    delete (v3.counts as { ruleta_oportunidades?: unknown }).ruleta_oportunidades;
    expect(() => servicio.validarPayload(v3)).not.toThrow();
    expect(v3.tables.ajustes_ruleta).toEqual([]);
    expect(v3.tables.ruleta_oportunidades).toEqual([]);
  });

  it('acepta v3 con precios base y rechaza importes inválidos', () => {
    const v3 = base();
    v3.tables.ajustes_precio = [{
      id: 1,
      costo_base_centavos: 15000,
      precio_base_centavos: 30000
    }];
    v3.counts.ajustes_precio = 1;
    expect(() => servicio.validarPayload(v3)).not.toThrow();

    v3.tables.ajustes_precio = [{
      id: 1,
      costo_base_centavos: 0,
      precio_base_centavos: 28000
    }];
    expect(() => servicio.validarPayload(v3)).toThrow(/precios base/);
  });
});
