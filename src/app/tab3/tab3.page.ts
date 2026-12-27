import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import {
  DatabaseService,
  Producto,
  ExistenciaProducto
} from '../services/database.service';
import { formatoMXN, registrarIconosInventario } from '../inventario/inventario.util';
import { esPerfumeSoloCatalogo } from '../services/concentracion-encargo.util';

@Component({
  selector: 'app-tab3',
  standalone: true,
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [
    CommonModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonIcon
  ]
})
export class Tab3Page implements OnInit {
  productos: Producto[] = [];
  existencias: ExistenciaProducto[] = [];
  concentradoBase = '42%';

  cargando = true;
  errorCarga = '';
  formatoMXN = formatoMXN;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef
  ) {
    registrarIconosInventario();
  }

  async ngOnInit(): Promise<void> {
    try {
      await this.recargarCatalogoYCompras();
    } catch (error) {
      console.error('Error al cargar inventario:', error);
      this.productos = [];
      this.existencias = [];
      this.errorCarga = 'No se pudo abrir el inventario de SQLite.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.cargando) return;
    try {
      await this.recargarCatalogoYCompras();
      this.errorCarga = '';
    } catch (error) {
      console.error('Error al actualizar inventario:', error);
      this.errorCarga = 'No se pudo actualizar el inventario.';
    } finally {
      this.cdr.markForCheck();
    }
  }

  private async recargarCatalogoYCompras(): Promise<void> {
    const productos = await this.database.listarProductos();
    const existencias = await this.database.listarExistencias();
    const ajustes = await this.database.obtenerAjustesPrecio();
    this.concentradoBase = ajustes.concentrado_base || '42%';
    this.productos = (Array.isArray(productos) ? productos : []).filter(
      p => !esPerfumeSoloCatalogo(p.concentracion, this.concentradoBase)
    );
    this.existencias = Array.isArray(existencias) ? existencias : [];
  }

  private get idsStock(): Set<number> {
    return new Set(this.productos.map(p => p.id));
  }

  get totalUnidades(): number {
    return this.existencias
      .filter(x => this.idsStock.has(x.producto_id))
      .reduce((suma, x) => suma + x.unidades, 0);
  }

  get inversionTotal(): number {
    return this.existencias
      .filter(x => this.idsStock.has(x.producto_id))
      .reduce((suma, x) => suma + x.inversion_centavos, 0);
  }

  get ingresoPotencial(): number {
    return this.existencias
      .filter(x => this.idsStock.has(x.producto_id))
      .reduce((suma, x) => suma + x.ingreso_potencial_centavos, 0);
  }

  get gananciaPotencial(): number {
    return this.existencias
      .filter(x => this.idsStock.has(x.producto_id))
      .reduce((suma, x) => suma + x.ganancia_potencial_centavos, 0);
  }
}
