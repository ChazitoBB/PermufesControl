import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import {
  AjustesPrecioFila,
  DatabaseService, Producto, ExistenciaProducto
} from '../services/database.service';
import {
  CATEGORIAS_PRODUCTO,
  CONCENTRACIONES,
  etiquetaCategoria,
  type CategoriaProducto
} from '../services/catalogo.constants';
import {
  COSTO_BASE_INICIAL_CENTAVOS,
  PRECIO_BASE_INICIAL_CENTAVOS
} from '../services/precios-base.util';
import { etiquetaTipoProducto } from '../services/productos-clave.util';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  templateUrl: 'catalogo.page.html',
  styleUrls: ['catalogo.page.scss'],
  imports: [
    CommonModule, FormsModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class CatalogoPage {
  productos: Producto[] = [];
  existencias: ExistenciaProducto[] = [];

  filtroNombre = '';
  filtroCategoria: CategoriaProducto | '' = '';
  filtroMl: number | '' = '';
  filtroConcentracion = '';
  filtroTipo: '' | 'normal' | 'clasico' | 'arabe' = '';
  ajustes: AjustesPrecioFila = {
    costo_base_centavos: COSTO_BASE_INICIAL_CENTAVOS,
    precio_base_centavos: PRECIO_BASE_INICIAL_CENTAVOS,
    concentrado_base: '42%'
  };

  productoDetalle: Producto | null = null;

  // Resurtido
  productoResurtir: Producto | null = null;
  piezasResurtir = 1;
  costoResurtir = '';
  fechaResurtir = this.hoy();

  ocupado = false;
  listo = false;
  error = '';
  mensaje = '';
  categorias = CATEGORIAS_PRODUCTO;
  concentraciones = CONCENTRACIONES;
  etiquetaCategoria = etiquetaCategoria;
  etiquetaTipoProducto = etiquetaTipoProducto;

  readonly rutaRegreso = '/tabs/tab1';
  readonly textoRegreso = 'Inicio';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef
  ) {}

  private hoy(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  async ionViewWillEnter(): Promise<void> {
    await this.recargar();
  }

  private async recargar(): Promise<void> {
    this.productos = await this.database.listarProductos();
    this.existencias = await this.database.listarExistencias();
    this.ajustes = await this.database.obtenerAjustesPrecio();
    this.listo = true;
    this.cdr.markForCheck();
  }

  unidadesDe(productoId: number): number {
    return this.existencias.find(e => e.producto_id === productoId)?.unidades ?? 0;
  }

  get filtrados(): Producto[] {
    const q = this.filtroNombre.trim().toLowerCase();
    return this.productos.filter(p => {
      if (q && !p.nombre.toLowerCase().includes(q)) return false;
      if (this.filtroCategoria && p.categoria !== this.filtroCategoria) return false;
      if (this.filtroMl !== '' && p.mililitros !== this.filtroMl) return false;
      if (this.filtroConcentracion && p.concentracion !== this.filtroConcentracion) {
        return false;
      }
      if (this.filtroTipo === 'normal' && p.tipo_producto === 'especial') return false;
      if (this.filtroTipo === 'clasico' &&
          !(p.tipo_producto === 'especial' && p.condicion_especial === 'clasico')) {
        return false;
      }
      if (this.filtroTipo === 'arabe' &&
          !(p.tipo_producto === 'especial' && p.condicion_especial === 'arabe')) {
        return false;
      }
      return true;
    });
  }

  formatoMXN(centavos: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN'
    }).format((Number(centavos) || 0) / 100);
  }

  verDetalle(p: Producto): void {
    if (this.ocupado) return;
    this.productoResurtir = null;
    this.productoDetalle = p;
  }

  cerrarDetalle(): void {
    if (this.ocupado) return;
    this.productoDetalle = null;
    this.productoResurtir = null;
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.productoDetalle) this.cerrarDetalle();
  }

  abrirResurtir(p: Producto): void {
    this.productoDetalle = p;
    this.productoResurtir = p;
    this.piezasResurtir = 1;
    const costo = p.tipo_producto === 'especial'
      ? p.costo_referencia_centavos
      : this.ajustes.costo_base_centavos;
    this.costoResurtir = (costo / 100).toFixed(2);
    this.fechaResurtir = this.hoy();
    this.error = '';
    this.mensaje = '';
  }

  async confirmarResurtir(): Promise<void> {
    if (!this.productoResurtir || this.ocupado) return;
    this.ocupado = true;
    this.error = '';
    try {
      await this.database.registrarCompra(
        this.productoResurtir.id,
        Number(this.piezasResurtir),
        Math.round(Number(this.costoResurtir) * 100),
        this.fechaResurtir
      );
      this.mensaje = `Compra agregada a ${this.productoResurtir.nombre} (sin duplicar producto).`;
      this.productoResurtir = null;
      this.productoDetalle = null;
      await this.recargar();
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo comprar.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }
}
