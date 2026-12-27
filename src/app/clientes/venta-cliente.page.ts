import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar,
  NavController
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronDownOutline, chevronUpOutline } from 'ionicons/icons';
import {
  Cliente,
  CodigoPremio,
  DatabaseService,
  ExistenciaProducto,
  Producto,
  SaldoCliente
} from '../services/database.service';
import { type CategoriaProducto } from '../services/catalogo.constants';
import {
  aplicarPremioALineas,
  esTipoPremio,
  codigoPuedeCanjearse
} from '../services/promociones.util';
import {
  etiquetaMotivoGiro,
  type MotivoGiroRuleta
} from '../services/ruleta-elegibilidad.util';
import { formatoMXN, hoyLocal, normalizarBusqueda } from '../inventario/inventario.util';
import { esPerfumeSoloCatalogo } from '../services/concentracion-encargo.util';
import { DeslizarPaginaDirective } from '../shared/deslizar-pagina.directive';
import { PaginacionComponent } from '../shared/paginacion.component';
import { paginaSegura, recortePagina } from '../shared/paginacion.util';

type FiltroGenero = '' | CategoriaProducto;
interface LineaVenta {
  productoId: number;
  nombre: string;
  mililitros: number;
  cantidad: number;
  precioCentavos: number;
}

@Component({
  selector: 'app-venta-cliente',
  standalone: true,
  templateUrl: 'venta-cliente.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon,
    PaginacionComponent, DeslizarPaginaDirective
  ]
})
export class VentaClientePage {
  cliente: Cliente | null = null;
  saldoCentavos = 0;
  productos: Producto[] = [];
  existencias: ExistenciaProducto[] = [];
  concentradoBase = '42%';
  carrito: LineaVenta[] = [];
  codigos: CodigoPremio[] = [];

  filtroGenero: FiltroGenero = '';
  busqueda = '';
  pagina = 1;
  pagoInicial = '0';
  pagoTocado = false;
  codigoPremio = '';
  pulsoTotales = 0;
  marcasPulso = [0];
  catalogoAbierto = false;
  descuentoAbierto = false;

  productoElegido: Producto | null = null;
  cantidadElegida = 1;

  cargando = true;
  guardando = false;
  errorCarga = '';
  error = '';
  mensaje = '';
  giroGanado = false;
  motivoGiro: MotivoGiroRuleta | null = null;
  etiquetaMotivoGiro = etiquetaMotivoGiro;

  formatoMXN = formatoMXN;
  rutaClientes = '/tabs/tab2';
  seguirPulso = (_: number, marca: number) => marca;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private navCtrl: NavController,
    private router: Router
  ) {
    addIcons({ chevronDownOutline, chevronUpOutline });
  }

  async ionViewWillEnter(): Promise<void> {
    this.cargando = true;
    this.errorCarga = '';
    this.error = '';
    this.mensaje = '';
    this.carrito = [];
    this.productoElegido = null;
    this.pagoTocado = false;
    this.codigoPremio = '';
    this.pulsoTotales = 0;
    this.marcasPulso = [0];
    this.catalogoAbierto = false;
    this.pagina = 1;
    this.descuentoAbierto = false;
    this.giroGanado = false;
    this.motivoGiro = null;
    try {
      const clienteId = Number(this.route.snapshot.paramMap.get('clienteId'));
      const [clientes, productos, existencias, saldos, codigos, ajustes] = await Promise.all([
        this.database.listarClientes(),
        this.database.listarProductos(),
        this.database.listarExistencias(),
        this.database.listarSaldosClientes(),
        this.database.listarCodigosPremio(),
        this.database.obtenerAjustesPrecio()
      ]);
      this.cliente = clientes.find(c => c.id === clienteId) ?? null;
      this.concentradoBase = ajustes.concentrado_base || '42%';
      this.productos = (Array.isArray(productos) ? productos : []).filter(
        p => !esPerfumeSoloCatalogo(p.concentracion, this.concentradoBase)
      );
      this.existencias = Array.isArray(existencias) ? existencias : [];
      this.codigos = Array.isArray(codigos) ? codigos : [];
      this.saldoCentavos = this.saldoDe(saldos, clienteId);
      if (!this.cliente) this.errorCarga = 'No se encontró el cliente.';
      else this.catalogoAbierto = true;
      this.pagoInicial = '0.00';
    } catch (error) {
      console.error('Error al abrir la venta:', error);
      this.errorCarga = 'No se pudo cargar el stock para la venta.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  private saldoDe(saldos: SaldoCliente[], clienteId: number): number {
    return saldos.find(s => s.cliente_id === clienteId)?.saldo_centavos ?? 0;
  }

  unidades(productoId: number): number {
    return this.existencias.find(x => x.producto_id === productoId)?.unidades ?? 0;
  }

  enCarrito(productoId: number): number {
    return this.carrito.find(l => l.productoId === productoId)?.cantidad ?? 0;
  }

  disponibles(productoId: number): number {
    return Math.max(0, this.unidades(productoId) - this.enCarrito(productoId));
  }

  etiquetaCorta(categoria: CategoriaProducto): string {
    if (categoria === 'hombre') return 'Hombre';
    if (categoria === 'mujer') return 'Mujer';
    return 'S/C';
  }

  get productosVisibles(): Producto[] {
    const q = normalizarBusqueda(this.busqueda);
    return this.productos.filter(p => {
      if (this.unidades(p.id) <= 0 && this.enCarrito(p.id) <= 0) return false;
      if (this.filtroGenero && p.categoria !== this.filtroGenero) return false;
      if (q && !normalizarBusqueda(p.nombre).includes(q)) return false;
      return true;
    });
  }

  get paginaVista(): number {
    return paginaSegura(this.pagina, this.productosVisibles.length);
  }

  get productosPagina(): Producto[] {
    return recortePagina(this.productosVisibles, this.paginaVista);
  }

  irAPagina(pagina: number): void {
    this.pagina = paginaSegura(pagina, this.productosVisibles.length);
  }

  reiniciarPagina(): void {
    this.pagina = 1;
  }

  get subtotalCentavos(): number {
    return this.carrito.reduce((suma, linea) => suma + linea.cantidad * linea.precioCentavos, 0);
  }

  get codigosDisponibles(): CodigoPremio[] {
    if (!this.cliente) return [];
    return this.codigos.filter(c => c.cliente_id === this.cliente?.id && codigoPuedeCanjearse(c.estado));
  }

  get premioVista(): { ok: boolean; descuentoCentavos: number; detalle: string; error: string } {
    const codigo = this.codigoPremio.trim().toUpperCase();
    if (!codigo || this.carrito.length === 0 || !this.cliente) {
      return { ok: true, descuentoCentavos: 0, detalle: '', error: '' };
    }
    const fila = this.codigos.find(c => c.codigo.toUpperCase() === codigo);
    if (!fila) return { ok: false, descuentoCentavos: 0, detalle: '', error: 'Código promocional no encontrado.' };
    if (fila.cliente_id !== this.cliente.id) {
      return { ok: false, descuentoCentavos: 0, detalle: '', error: 'El código no pertenece a este cliente.' };
    }
    if (!codigoPuedeCanjearse(fila.estado)) {
      return { ok: false, descuentoCentavos: 0, detalle: '', error: 'El código ya fue utilizado o anulado.' };
    }
    if (!esTipoPremio(fila.tipo_premio)) {
      return { ok: false, descuentoCentavos: 0, detalle: '', error: 'El código tiene un premio no reconocido.' };
    }
    try {
      const aplicado = aplicarPremioALineas(
        this.carrito.map(linea => ({
          productoId: linea.productoId,
          mililitros: linea.mililitros,
          cantidad: linea.cantidad,
          precioUnitarioCentavos: linea.precioCentavos
        })),
        fila.tipo_premio,
        fila.porcentaje
      );
      return {
        ok: true,
        descuentoCentavos: aplicado.descuentoCentavos,
        detalle: aplicado.detalle,
        error: ''
      };
    } catch (error) {
      return {
        ok: false,
        descuentoCentavos: 0,
        detalle: '',
        error: error instanceof Error ? error.message : 'No se pudo aplicar el código.'
      };
    }
  }

  get descuentoCentavos(): number {
    return this.premioVista.ok ? this.premioVista.descuentoCentavos : 0;
  }

  get totalCentavos(): number {
    return Math.max(0, this.subtotalCentavos - this.descuentoCentavos);
  }

  get pagoCentavosVista(): number {
    return this.aCentavos(this.pagoInicial) ?? 0;
  }

  get debeCentavos(): number {
    return this.totalCentavos - this.pagoCentavosVista;
  }

  get piezasSeleccionadas(): number {
    return this.carrito.reduce((suma, linea) => suma + linea.cantidad, 0);
  }

  abrirPerfumePorId(productoId: number): void {
    const producto = this.productos.find(p => p.id === productoId);
    if (producto) this.abrirPerfume(producto);
  }

  abrirPerfume(producto: Producto): void {
    if (this.guardando) return;
    const ya = this.enCarrito(producto.id);
    if (ya <= 0 && this.disponibles(producto.id) <= 0) return;
    this.productoElegido = producto;
    this.cantidadElegida = ya > 0 ? ya : 1;
    this.error = '';
  }

  cerrarPerfume(): void {
    this.productoElegido = null;
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.productoElegido) this.cerrarPerfume();
    else if (this.catalogoAbierto) this.cerrarCatalogo();
  }

  abrirCatalogo(): void {
    if (this.guardando) return;
    this.busqueda = '';
    this.filtroGenero = '';
    this.pagina = 1;
    this.catalogoAbierto = true;
  }

  cerrarCatalogo(): void {
    this.catalogoAbierto = false;
  }

  cambiarCantidad(delta: number): void {
    if (!this.productoElegido) return;
    const maximo = this.unidades(this.productoElegido.id);
    this.cantidadElegida = Math.min(maximo, Math.max(1, this.cantidadElegida + delta));
  }

  subtotalElegido(): number {
    if (!this.productoElegido) return 0;
    return this.cantidadElegida * this.productoElegido.precio_venta_centavos;
  }

  agregarSeleccion(): void {
    const producto = this.productoElegido;
    if (!producto) return;
    const maximo = this.unidades(producto.id);
    if (!Number.isSafeInteger(this.cantidadElegida) || this.cantidadElegida <= 0 || this.cantidadElegida > maximo) {
      this.error = `Solo hay ${maximo} unidad(es) de ${producto.nombre}.`;
      return;
    }
    const existente = this.carrito.find(l => l.productoId === producto.id);
    if (existente) {
      existente.cantidad = this.cantidadElegida;
    } else {
      this.carrito = [
        ...this.carrito,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          mililitros: producto.mililitros,
          cantidad: this.cantidadElegida,
          precioCentavos: producto.precio_venta_centavos
        }
      ];
    }
    this.sincronizarPago();
    this.cerrarPerfume();
  }

  quitarSeleccion(): void {
    if (!this.productoElegido) return;
    this.carrito = this.carrito.filter(l => l.productoId !== this.productoElegido?.id);
    this.sincronizarPago();
    this.cerrarPerfume();
  }

  alternarDescuento(): void {
    this.descuentoAbierto = !this.descuentoAbierto;
  }

  marcarPago(): void {
    this.pagoTocado = true;
    this.animarTotales();
  }

  alCambiarCodigo(): void {
    if (this.codigoPremio.trim()) this.descuentoAbierto = true;
    this.sincronizarPago();
  }

  usarCodigo(codigo: string): void {
    this.codigoPremio = codigo;
    this.descuentoAbierto = true;
    this.alCambiarCodigo();
  }

  private sincronizarPago(): void {
    if (!this.pagoTocado) this.pagoInicial = (this.totalCentavos / 100).toFixed(2);
    this.animarTotales();
  }

  private animarTotales(): void {
    this.pulsoTotales += 1;
    this.marcasPulso = [this.pulsoTotales];
  }

  private aCentavos(texto: string): number | null {
    if (!/^\d+(\.\d{1,2})?$/.test(texto.trim())) return null;
    const centavos = Math.round(Number(texto) * 100);
    return Number.isSafeInteger(centavos) ? centavos : null;
  }

  async confirmarVenta(): Promise<void> {
    if (this.guardando || !this.cliente || this.carrito.length === 0) return;
    this.error = '';
    this.mensaje = '';
    const pago = this.aCentavos(this.pagoInicial);
    if (pago === null || pago < 0) {
      this.error = 'Revisa el pago inicial.';
      return;
    }
    if (!this.premioVista.ok) {
      this.error = this.premioVista.error;
      return;
    }
    if (pago > this.totalCentavos) {
      this.error = 'El pago no puede superar el total de la venta.';
      return;
    }
    for (const linea of this.carrito) {
      if (linea.cantidad > this.unidades(linea.productoId)) {
        this.error = `Inventario insuficiente para ${linea.nombre}.`;
        return;
      }
    }

    this.guardando = true;
    try {
      const resultado = await this.database.registrarVentaMultiple({
        clienteId: this.cliente.id,
        lineas: this.carrito.map(linea => ({
          productoId: linea.productoId,
          cantidad: linea.cantidad,
          precioCentavos: linea.precioCentavos
        })),
        abonoInicialCentavos: pago,
        fecha: hoyLocal(),
        codigoPremio: this.codigoPremio.trim() || null
      });
      if (resultado.giroOtorgado) {
        this.giroGanado = true;
        this.motivoGiro = resultado.motivoGiro;
        this.guardando = false;
        this.cdr.markForCheck();
        return;
      }
      await this.navCtrl.navigateBack(this.rutaClientes);
    } catch (error) {
      console.error('Error al confirmar la venta:', error);
      this.error = error instanceof Error ? error.message : 'No se pudo guardar la venta.';
    } finally {
      this.guardando = false;
      this.cdr.markForCheck();
    }
  }

  get textoGiroGanado(): string {
    if (this.motivoGiro === 'primera_compra') {
      return 'Es su primera compra, así que se le regala 1 giro.';
    }
    return 'Esta venta alcanza los perfumes necesarios para un giro.';
  }

  async abrirRuletaGanada(): Promise<void> {
    this.giroGanado = false;
    await this.router.navigateByUrl('/tabs/tab4');
  }

  async cerrarGiroGanado(): Promise<void> {
    this.giroGanado = false;
    await this.navCtrl.navigateBack(this.rutaClientes);
  }
}
