import { Component, ChangeDetectorRef, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar,
  NavController
} from '@ionic/angular';
import {
  AjustesPrecioFila,
  DatabaseService,
  Producto,
  Compra,
  ExistenciaProducto
} from '../services/database.service';
import {
  COSTO_BASE_INICIAL_CENTAVOS,
  PRECIO_BASE_INICIAL_CENTAVOS,
  parsearImporteCentavos
} from '../services/precios-base.util';
import {
  RUTA_INVENTARIO,
  formatoFechaHistorial,
  formatoMXN,
  hoyLocal,
  registrarIconosInventario
} from './inventario.util';

interface GrupoComprasFecha {
  fecha: string;
  compras: Compra[];
  entradas: number;
  unidades: number;
  totalCentavos: number | null;
}

@Component({
  selector: 'app-compras',
  standalone: true,
  templateUrl: 'compras.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class ComprasPage implements OnInit, OnDestroy {
  productos: Producto[] = [];
  compras: Compra[] = [];
  existencias: ExistenciaProducto[] = [];
  ajustes: AjustesPrecioFila = {
    costo_base_centavos: COSTO_BASE_INICIAL_CENTAVOS,
    precio_base_centavos: PRECIO_BASE_INICIAL_CENTAVOS,
    concentrado_base: '42%'
  };

  productoCompra: Producto | null = null;
  productoCompraId: number | null = null;
  cantidadCompra = 1;
  costoCompra = '';
  fechaCompra = hoyLocal();
  guardandoCompra = false;
  errorCompra = '';
  cargando = true;
  errorCarga = '';
  mensaje = '';
  filtroProductoId: number | null = null;
  fechasAbiertas = new Set<string>();

  formatoMXN = formatoMXN;
  formatoFechaHistorial = formatoFechaHistorial;
  rutaInventario = RUTA_INVENTARIO;

  get desdeMenu(): boolean {
    return this.router.url.split('?')[0] === '/compras'
      || this.route.snapshot.queryParamMap.get('origen') === 'menu';
  }
  private paramsSub?: Subscription;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router,
    private navCtrl: NavController
  ) {
    registrarIconosInventario();
  }

  ngOnInit(): void {
    this.paramsSub = this.route.queryParamMap.subscribe(() => {
      if (!this.cargando) {
        this.aplicarContexto();
        this.cdr.markForCheck();
      }
    });
  }

  ngOnDestroy(): void {
    this.paramsSub?.unsubscribe();
  }

  async ionViewWillEnter(): Promise<void> {
    if (this.route.snapshot.queryParamMap.get('origen') === 'menu'
      && !this.router.url.split('?')[0].startsWith('/compras')) {
      await this.navCtrl.navigateRoot('/compras');
      return;
    }
    this.cargando = this.productos.length === 0 && this.compras.length === 0;
    this.errorCarga = '';
    try {
      await this.recargarCatalogoYCompras();
      this.aplicarContexto();
    } catch (error) {
      console.error('Error al cargar compras:', error);
      this.productos = [];
      this.compras = [];
      this.existencias = [];
      this.errorCarga = 'No se pudo abrir el inventario de SQLite.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  private async recargarCatalogoYCompras(): Promise<void> {
    const productos = await this.database.listarProductos();
    const compras = await this.database.listarCompras();
    const existencias = await this.database.listarExistencias();
    this.productos = Array.isArray(productos) ? productos : [];
    this.compras = Array.isArray(compras) ? compras : [];
    this.existencias = Array.isArray(existencias) ? existencias : [];
    this.ajustes = await this.database.obtenerAjustesPrecio();
  }

  private aplicarContexto(): void {
    const params = this.route.snapshot.queryParamMap;
    const id = Number(params.get('producto'));
    const producto = Number.isSafeInteger(id) && id > 0
      ? this.productos.find(p => p.id === id) ?? null
      : null;
    this.filtroProductoId = producto && params.get('vista') === 'historial' ? producto.id : null;
    if (producto && params.get('vista') !== 'historial') {
      this.navCtrl.navigateForward('/tabs/tab3/stock', {
        queryParams: { producto: producto.id }
      });
      return;
    } else if (this.productoCompraId != null) {
      const actual = this.productos.find(p => p.id === this.productoCompraId) ?? null;
      this.productoCompra = actual;
      if (!actual) this.productoCompraId = null;
    }
  }

  obtenerUnidades(productoId: number): number {
    return this.existencias.find(x => x.producto_id === productoId)?.unidades ?? 0;
  }

  get comprasVisibles(): Compra[] {
    if (this.filtroProductoId == null) return this.compras;
    return this.compras.filter(c => c.producto_id === this.filtroProductoId);
  }

  get comprasPorFecha(): GrupoComprasFecha[] {
    const grupos = new Map<string, Compra[]>();
    for (const compra of this.comprasVisibles) {
      const lista = grupos.get(compra.fecha) ?? [];
      lista.push(compra);
      grupos.set(compra.fecha, lista);
    }
    return [...grupos.entries()].map(([fecha, compras]) => {
      let totalCentavos = 0;
      let totalDisponible = true;
      let unidades = 0;
      for (const compra of compras) {
        unidades += compra.cantidad;
        const costo = this.costoCompraHistorial(compra);
        if (costo == null) totalDisponible = false;
        else totalCentavos += costo * compra.cantidad;
      }
      return {
        fecha,
        compras,
        entradas: compras.length,
        unidades,
        totalCentavos: totalDisponible ? totalCentavos : null
      };
    });
  }

  fechaAbierta(fecha: string): boolean {
    return this.fechasAbiertas.has(fecha);
  }

  alternarFecha(fecha: string): void {
    if (this.fechasAbiertas.has(fecha)) this.fechasAbiertas.delete(fecha);
    else this.fechasAbiertas.add(fecha);
  }

  get productoFiltro(): Producto | null {
    return this.productos.find(p => p.id === this.filtroProductoId) ?? null;
  }

  seleccionarProducto(id: number | null): void {
    const producto = this.productos.find(p => p.id === Number(id)) ?? null;
    this.productoCompra = producto;
    this.productoCompraId = producto?.id ?? null;
    this.cantidadCompra = 1;
    this.errorCompra = '';
    this.mensaje = '';
    if (!producto) {
      this.costoCompra = '';
      return;
    }
    const costo = producto.tipo_producto === 'especial'
      ? producto.costo_referencia_centavos
      : this.ajustes.costo_base_centavos;
    this.costoCompra = (costo / 100).toFixed(2);
    this.fechaCompra = hoyLocal();
  }

  cancelarCompra(): void {
    this.productoCompra = null;
    this.productoCompraId = null;
    this.cantidadCompra = 1;
    this.costoCompra = '';
    this.fechaCompra = hoyLocal();
    this.errorCompra = '';
  }

  limpiarFiltroHistorial(): void {
    this.filtroProductoId = null;
    this.fechasAbiertas.clear();
  }

  costoCompraHistorial(compra: Compra): number | null {
    const costo = compra.costo_unitario_centavos;
    return costo == null || !Number.isFinite(Number(costo)) ? null : Number(costo);
  }

  async guardarCompra(): Promise<void> {
    if (this.guardandoCompra || this.cargando || this.errorCarga || !this.productoCompra) return;
    this.errorCompra = '';
    this.mensaje = '';

    if (!Number.isSafeInteger(this.cantidadCompra) || this.cantidadCompra <= 0) {
      this.errorCompra = 'Ingresa una cantidad entera mayor que cero.';
      return;
    }
    const costoCentavos = parsearImporteCentavos(this.costoCompra);
    if (costoCentavos == null) {
      this.errorCompra = 'Ingresa un costo unitario válido (máximo 2 decimales).';
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.fechaCompra)) {
      this.errorCompra = 'Selecciona una fecha válida.';
      return;
    }
    if (!Number.isSafeInteger(costoCentavos * this.cantidadCompra)) {
      this.errorCompra = 'El importe total es demasiado grande.';
      return;
    }

    this.guardandoCompra = true;
    try {
      await this.database.registrarCompra(
        this.productoCompra.id,
        this.cantidadCompra,
        costoCentavos,
        this.fechaCompra
      );
      await this.recargarCatalogoYCompras();
      this.cancelarCompra();
      this.mensaje = 'Compra registrada correctamente.';
    } catch (error) {
      console.error('Error al guardar compra:', error);
      this.errorCompra = 'No se pudo completar la compra. Revisa la consola.';
    } finally {
      this.guardandoCompra = false;
      this.cdr.markForCheck();
    }
  }

  volverInventario(): void {
    this.navCtrl.navigateBack(RUTA_INVENTARIO);
  }

  volverInicio(): void {
    this.navCtrl.navigateRoot('/tabs/tab1');
  }
}
