import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar,
  NavController
} from '@ionic/angular';
import {
  AjustesPrecioFila,
  DatabaseService,
  Producto,
  ExistenciaProducto
} from '../services/database.service';
import {
  COSTO_BASE_INICIAL_CENTAVOS,
  PRECIO_BASE_INICIAL_CENTAVOS,
  parsearImporteCentavos
} from '../services/precios-base.util';
import { etiquetaCategoria, type CategoriaProducto } from '../services/catalogo.constants';
import { etiquetaTipoProducto } from '../services/productos-clave.util';
import { esPerfumeSoloCatalogo } from '../services/concentracion-encargo.util';
import { DeslizarPaginaDirective } from '../shared/deslizar-pagina.directive';
import { PaginacionComponent } from '../shared/paginacion.component';
import { PERFUMES_INVENTARIO_POR_PAGINA, paginaSegura, recortePagina } from '../shared/paginacion.util';
import {
  RUTA_INVENTARIO,
  formatoMXN,
  hoyLocal,
  normalizarBusqueda,
  registrarIconosInventario
} from './inventario.util';

type FiltroGenero = '' | CategoriaProducto;

@Component({
  selector: 'app-stock',
  standalone: true,
  templateUrl: 'stock.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule, RouterLink,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon,
    PaginacionComponent, DeslizarPaginaDirective
  ]
})
export class StockPage {
  productos: Producto[] = [];
  existencias: ExistenciaProducto[] = [];
  filtroGenero: FiltroGenero = '';
  busqueda = '';
  pagina = 1;
  readonly porPagina = PERFUMES_INVENTARIO_POR_PAGINA;
  cargando = true;
  errorCarga = '';
  productoDetalle: Producto | null = null;
  productoReponer: Producto | null = null;
  productoEditar: Producto | null = null;
  nombreEditar = '';
  generoEditar: 'hombre' | 'mujer' | 'sin_clasificar' = 'hombre';
  mililitrosEditar = 60;
  costoEditar = '';
  precioEditar = '';
  tipoEditar: 'clasico' | 'arabe' = 'clasico';
  concentracionEditar = '';
  descripcionEditar = '';
  guardandoEditar = false;
  errorEditar = '';
  unidadesReponer = 1;
  costoReponer = '';
  guardandoReponer = false;
  errorReponer = '';
  mensaje = '';
  ajustes: AjustesPrecioFila = {
    costo_base_centavos: COSTO_BASE_INICIAL_CENTAVOS,
    precio_base_centavos: PRECIO_BASE_INICIAL_CENTAVOS,
    concentrado_base: '42%'
  };

  etiquetaCategoria = etiquetaCategoria;

  etiquetaCorta(categoria: CategoriaProducto): string {
    if (categoria === 'hombre') return 'Hombre';
    if (categoria === 'mujer') return 'Mujer';
    return 'S/C';
  }

  esArabe(producto: Producto): boolean {
    return producto.tipo_producto === 'especial' && producto.condicion_especial === 'arabe';
  }
  etiquetaTipoProducto = etiquetaTipoProducto;
  formatoMXN = formatoMXN;
  rutaInventario = RUTA_INVENTARIO;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private navCtrl: NavController,
    private route: ActivatedRoute
  ) {
    registrarIconosInventario();
  }

  async ionViewWillEnter(): Promise<void> {
    this.pagina = 1;
    this.cargando = this.productos.length === 0;
    this.errorCarga = '';
    try {
      const productos = await this.database.listarProductos();
      const existencias = await this.database.listarExistencias();
      this.ajustes = await this.database.obtenerAjustesPrecio();
      this.productos = this.soloStock(Array.isArray(productos) ? productos : []);
      this.existencias = Array.isArray(existencias) ? existencias : [];
      this.mensaje = '';
      if (this.productoDetalle) {
        const actual = this.productos.find(p => p.id === this.productoDetalle?.id) ?? null;
        this.productoDetalle = actual;
      }
      const id = Number(this.route.snapshot.queryParamMap.get('producto'));
      const solicitado = Number.isSafeInteger(id) && id > 0
        ? this.productos.find(p => p.id === id) ?? null
        : null;
      if (solicitado) this.registrarCompra(solicitado);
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

  get productosVisibles(): Producto[] {
    const q = normalizarBusqueda(this.busqueda);
    return this.productos.filter(p => {
      if (this.filtroGenero && p.categoria !== this.filtroGenero) return false;
      if (q && !normalizarBusqueda(`${p.nombre} ${p.descripcion || ''}`).includes(q)) return false;
      return true;
    });
  }

  get paginaVista(): number {
    return paginaSegura(this.pagina, this.productosVisibles.length, this.porPagina);
  }

  get productosPagina(): Producto[] {
    return recortePagina(this.productosVisibles, this.paginaVista, this.porPagina);
  }

  irAPagina(pagina: number): void {
    this.pagina = paginaSegura(pagina, this.productosVisibles.length, this.porPagina);
  }

  reiniciarPagina(): void {
    this.pagina = 1;
  }

  private soloStock(productos: Producto[]): Producto[] {
    return productos.filter(p =>
      !esPerfumeSoloCatalogo(p.concentracion, this.ajustes.concentrado_base)
    );
  }

  obtenerUnidades(productoId: number): number {
    return this.existencias.find(x => x.producto_id === productoId)?.unidades ?? 0;
  }

  abrirDetalle(producto: Producto): void {
    this.productoDetalle = producto;
  }

  cerrarDetalle(): void {
    this.productoDetalle = null;
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.productoEditar) {
      this.cerrarEditar();
      return;
    }
    if (this.productoReponer) {
      this.cerrarReponer();
      return;
    }
    if (this.productoDetalle) this.cerrarDetalle();
  }

  registrarCompra(producto: Producto): void {
    if (this.guardandoReponer) return;
    this.productoDetalle = null;
    this.productoEditar = null;
    this.productoReponer = producto;
    this.unidadesReponer = 1;
    const costo = producto.tipo_producto === 'especial'
      ? producto.costo_referencia_centavos
      : this.ajustes.costo_base_centavos;
    this.costoReponer = (costo / 100).toFixed(2);
    this.errorReponer = '';
    this.mensaje = '';
  }

  cerrarReponer(): void {
    if (this.guardandoReponer) return;
    this.productoReponer = null;
    this.errorReponer = '';
  }

  async guardarReposicion(): Promise<void> {
    if (this.guardandoReponer || this.cargando || this.errorCarga || !this.productoReponer) return;
    this.errorReponer = '';
    this.mensaje = '';

    const unidades = Number(this.unidadesReponer);
    if (!Number.isSafeInteger(unidades) || unidades <= 0) {
      this.errorReponer = 'Ingresa una cantidad entera mayor que cero.';
      return;
    }
    const costoCentavos = parsearImporteCentavos(this.costoReponer);
    if (costoCentavos == null) {
      this.errorReponer = 'Ingresa un costo unitario válido (máximo 2 decimales).';
      return;
    }
    if (!Number.isSafeInteger(costoCentavos * unidades)) {
      this.errorReponer = 'El importe total es demasiado grande.';
      return;
    }

    const producto = this.productoReponer;
    this.guardandoReponer = true;
    try {
      await this.database.registrarCompra(
        producto.id,
        unidades,
        costoCentavos,
        hoyLocal()
      );
      const existencias = await this.database.listarExistencias();
      this.existencias = Array.isArray(existencias) ? existencias : [];
      this.productoReponer = null;
      this.mensaje = `Se agregaron ${unidades} unidad(es) a ${producto.nombre}.`;
    } catch (error) {
      console.error('Error al reponer existencias:', error);
      this.errorReponer = error instanceof Error
        ? error.message
        : 'No se pudo registrar la reposición.';
    } finally {
      this.guardandoReponer = false;
      this.cdr.markForCheck();
    }
  }

  abrirEditar(producto: Producto): void {
    if (this.guardandoEditar) return;
    this.productoDetalle = null;
    this.productoReponer = null;
    this.productoEditar = producto;
    this.nombreEditar = producto.nombre;
    this.generoEditar = producto.categoria === 'mujer' || producto.categoria === 'sin_clasificar'
      ? producto.categoria
      : 'hombre';
    this.mililitrosEditar = producto.mililitros === 120 ? 120 : 60;
    this.costoEditar = (producto.costo_referencia_centavos / 100).toFixed(2);
    this.precioEditar = (producto.precio_venta_centavos / 100).toFixed(2);
    this.tipoEditar = producto.condicion_especial === 'arabe' ? 'arabe' : 'clasico';
    this.concentracionEditar = producto.concentracion || '';
    this.descripcionEditar = producto.descripcion || '';
    this.errorEditar = '';
    this.mensaje = '';
  }

  cerrarEditar(): void {
    if (this.guardandoEditar) return;
    this.productoEditar = null;
    this.errorEditar = '';
  }

  async guardarEdicion(): Promise<void> {
    if (this.guardandoEditar || this.cargando || this.errorCarga || !this.productoEditar) return;
    this.errorEditar = '';
    this.mensaje = '';

    const nombre = this.nombreEditar.trim();
    const costoCentavos = parsearImporteCentavos(this.costoEditar);
    const precioCentavos = parsearImporteCentavos(this.precioEditar, true);
    const mililitros = Number(this.mililitrosEditar);
    if (!nombre) {
      this.errorEditar = 'Escribe el nombre del perfume.';
      return;
    }
    if (costoCentavos == null || precioCentavos == null) {
      this.errorEditar = 'Costo y precio deben ser válidos (máximo 2 decimales). El costo es mayor que cero.';
      return;
    }
    if (![60, 120].includes(mililitros)) {
      this.errorEditar = 'Selecciona una presentación válida.';
      return;
    }

    const producto = this.productoEditar;
    const especial = producto.tipo_producto === 'especial';
    if (especial && this.generoEditar !== 'hombre' && this.generoEditar !== 'mujer') {
      this.errorEditar = 'El perfume especial necesita género Hombre o Mujer.';
      return;
    }
    this.guardandoEditar = true;
    try {
      await this.database.actualizarProducto(producto.id, {
        nombre,
        mililitros,
        costoCentavos,
        precioCentavos,
        categoria: this.generoEditar,
        concentracion: especial ? this.concentracionEditar.trim() : producto.concentracion,
        tipoProducto: especial ? 'especial' : 'normal',
        condicionEspecial: especial ? this.tipoEditar : '',
        descripcion: this.descripcionEditar
      });
      const productos = await this.database.listarProductos();
      const existencias = await this.database.listarExistencias();
      this.productos = this.soloStock(Array.isArray(productos) ? productos : []);
      this.existencias = Array.isArray(existencias) ? existencias : [];
      this.productoEditar = null;
      this.mensaje = `Se actualizó ${nombre}.`;
    } catch (error) {
      this.errorEditar = error instanceof Error ? error.message : 'No se pudo guardar el perfume.';
    } finally {
      this.guardandoEditar = false;
      this.cdr.markForCheck();
    }
  }

  verMovimientos(producto: Producto): void {
    this.cerrarDetalle();
    this.navCtrl.navigateForward('/tabs/tab3/compras', {
      queryParams: { producto: producto.id, vista: 'historial' }
    });
  }

  volverInventario(): void {
    this.navCtrl.navigateBack(RUTA_INVENTARIO);
  }
}
