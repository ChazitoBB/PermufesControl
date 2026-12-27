import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import {
  DatabaseService, Encargo, EstadoEncargo, Producto
} from '../services/database.service';
import {
  canonizarPorcentajeConcentracion,
  concentracionEfectiva,
  esPerfumeSoloCatalogo,
  presentarConcentracionEncargo
} from '../services/concentracion-encargo.util';
import { formatoFechaHistorial, formatoMXN, hoyLocal } from '../inventario/inventario.util';
import { etiquetaSexo } from '../services/cliente-sexo.util';
import { DeslizarPaginaDirective } from '../shared/deslizar-pagina.directive';
import { PaginacionComponent } from '../shared/paginacion.component';
import { paginaSegura, recortePagina } from '../shared/paginacion.util';

@Component({
  selector: 'app-encargos',
  standalone: true,
  templateUrl: 'encargos.page.html',
  styleUrls: ['encargos.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon,
    PaginacionComponent, DeslizarPaginaDirective
  ]
})
export class EncargosPage {
  encargos: Encargo[] = [];
  productos: Producto[] = [];
  concentradoBase = '42%';
  pagina = 1;
  encargoAbierto: Encargo | null = null;
  concentracionPedido = '42%';
  encargoSinStock: Encargo | null = null;
  motivoSinStock = '';
  encargoVenta: Encargo | null = null;
  pagoVenta = '0.00';

  presentarConcentracion = presentarConcentracionEncargo;
  etiquetaSexo = etiquetaSexo;
  formatoFecha = formatoFechaHistorial;
  formatoMXN = formatoMXN;
  ocupado = false;
  listo = false;
  error = '';
  mensaje = '';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  get desdeClientes(): boolean {
    return this.route.snapshot.queryParamMap.get('origen') === 'clientes';
  }

  get rutaRegreso(): string {
    return this.desdeClientes ? '/tabs/tab2' : '/tabs/tab1';
  }

  get textoRegreso(): string {
    return this.desdeClientes ? 'Clientes' : 'Inicio';
  }

  get pendientes(): Encargo[] {
    return this.encargos.filter(e =>
      e.estado === 'pendiente' || e.estado === 'pedido'
    );
  }

  get paginaVista(): number {
    return paginaSegura(this.pagina, this.resumen.length);
  }

  get resumenPagina(): Encargo[] {
    return recortePagina(this.resumen, this.paginaVista);
  }

  get resumen(): Encargo[] {
    const orden: Record<string, number> = {
      pendiente: 0,
      pedido: 0,
      conseguido: 1,
      sin_existencia: 2
    };
    return this.encargos
      .filter(e =>
        e.estado === 'pendiente' || e.estado === 'pedido'
        || e.estado === 'conseguido' || e.estado === 'sin_existencia'
      )
      .sort((a, b) =>
        (orden[a.estado] ?? 9) - (orden[b.estado] ?? 9)
        || a.nombre_perfume.localeCompare(b.nombre_perfume, 'es')
        || a.cliente.localeCompare(b.cliente, 'es')
      );
  }

  get totalVentaCentavos(): number {
    if (!this.encargoVenta) return 0;
    const producto = this.productoDe(this.encargoVenta);
    const precio = producto?.precio_venta_centavos ?? 0;
    return precio * this.encargoVenta.cantidad;
  }

  async ionViewWillEnter(): Promise<void> {
    const clienteId = Number(this.route.snapshot.queryParamMap.get('clienteId'));
    if (Number.isSafeInteger(clienteId) && clienteId > 0) {
      await this.router.navigate(['/tabs/tab2/encargo', clienteId], { replaceUrl: true });
      return;
    }
    this.pagina = 1;
    this.cerrarModales();
    this.error = '';
    this.mensaje = '';
    try {
      await this.recargar();
    } catch (error) {
      console.error('Error al cargar encargos:', error);
      this.error = 'No se pudieron cargar los encargos.';
    } finally {
      this.listo = true;
      this.cdr.markForCheck();
    }
  }

  abrirEncargo(encargo: Encargo): void {
    this.error = '';
    this.encargoAbierto = encargo;
    this.concentracionPedido = this.concentracionParaPedido(encargo);
  }

  cerrarEncargo(): void {
    this.encargoAbierto = null;
    this.concentracionPedido = this.concentradoBase;
  }

  cerrarModales(): void {
    this.encargoAbierto = null;
    this.concentracionPedido = this.concentradoBase;
    this.encargoSinStock = null;
    this.motivoSinStock = '';
    this.encargoVenta = null;
    this.pagoVenta = '0.00';
  }

  pendienteDePedido(encargo: Encargo): boolean {
    return encargo.estado === 'pendiente' || encargo.estado === 'pedido';
  }

  concentracionParaPedido(encargo: Encargo): string {
    return concentracionEfectiva(
      encargo.concentracion || this.concentradoBase,
      this.concentradoBase
    );
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.encargoVenta) {
      this.encargoVenta = null;
      return;
    }
    if (this.encargoSinStock) {
      this.encargoSinStock = null;
      return;
    }
    if (this.encargoAbierto) this.cerrarEncargo();
  }

  etiquetaEstado(estado: EstadoEncargo): string {
    if (estado === 'pedido') return 'Pedido';
    if (estado === 'conseguido') return 'Pedido';
    if (estado === 'entregado') return 'Vendido';
    if (estado === 'cancelado') return 'Cancelado';
    if (estado === 'sin_existencia') return 'Sin existencia';
    return 'Pendiente';
  }

  productoDe(encargo: Encargo): Producto | undefined {
    if (encargo.producto_id) {
      return this.productos.find(p => p.id === encargo.producto_id);
    }
    return this.productos.find(p =>
      p.nombre.trim().toLocaleLowerCase('es-MX') === encargo.nombre_perfume.trim().toLocaleLowerCase('es-MX')
      && p.mililitros === encargo.mililitros
    );
  }

  soloCatalogo(encargo: Encargo): boolean {
    const concentracion = this.pendienteDePedido(encargo) && this.encargoAbierto?.id === encargo.id
      ? this.concentracionPedido
      : encargo.concentracion;
    return esPerfumeSoloCatalogo(concentracion, this.concentradoBase);
  }

  telefonoVisible(encargo: Encargo): string {
    return (encargo.telefono || '').trim();
  }

  telefonoWhatsApp(encargo: Encargo): string {
    const digitos = (encargo.telefono || '').replace(/\D/g, '');
    if (!digitos) return '';
    return digitos.length === 10 ? `52${digitos}` : digitos;
  }

  enlaceWhatsApp(encargo: Encargo): string {
    const telefono = this.telefonoWhatsApp(encargo);
    if (!telefono) return '';
    const motivo = (encargo.motivo_sin_existencia || '').trim();
    const texto = encargo.estado === 'sin_existencia'
      ? `Hola ${encargo.cliente}, no pudimos conseguir tu encargo de ${encargo.nombre_perfume} (${encargo.mililitros} ml).${motivo ? ' Motivo: ' + motivo + '.' : ''}`
      : `Hola ${encargo.cliente}, ya tengo tu encargo de ${encargo.nombre_perfume} (${encargo.mililitros} ml).`;
    return `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
  }

  abrirSinExistencia(encargo: Encargo): void {
    this.error = '';
    this.encargoAbierto = null;
    this.encargoSinStock = encargo;
    this.motivoSinStock = encargo.motivo_sin_existencia || '';
  }

  async confirmarSinExistencia(): Promise<void> {
    if (!this.encargoSinStock || this.ocupado) return;
    const motivo = this.motivoSinStock.trim();
    if (!motivo) {
      this.error = 'Escribe por qué no hubo existencia.';
      return;
    }
    this.ocupado = true;
    this.error = '';
    try {
      await this.database.marcarEncargoSinExistencia(this.encargoSinStock.id, motivo);
      this.encargoSinStock = null;
      this.motivoSinStock = '';
      this.mensaje = 'Encargo marcado sin existencia.';
      await this.recargar();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el motivo.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

  async marcarPedido(encargo: Encargo): Promise<void> {
    if (this.ocupado) return;
    const concentracion = this.concentracionPedido.trim()
      ? canonizarPorcentajeConcentracion(this.concentracionPedido)
      : canonizarPorcentajeConcentracion(this.concentradoBase);
    if (!concentracion) {
      this.error = 'La concentración debe ser un porcentaje entre 0 y 100.';
      return;
    }
    this.ocupado = true;
    this.error = '';
    try {
      const resultado = await this.database.prepararEncargoComprado(
        encargo.id,
        hoyLocal(),
        concentracion
      );
      this.cerrarEncargo();
      this.mensaje = resultado.alStock
        ? 'Encargo pedido. La esencia se agregó al stock.'
        : 'Encargo pedido. La esencia quedó solo en catálogo por su concentración.';
      await this.recargar();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo marcar como pedido.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

  abrirVenta(encargo: Encargo): void {
    this.error = '';
    this.encargoAbierto = null;
    this.encargoVenta = encargo;
    const total = (this.productoDe(encargo)?.precio_venta_centavos ?? 0) * encargo.cantidad;
    this.pagoVenta = (total / 100).toFixed(2);
  }

  async confirmarVentaEncargo(): Promise<void> {
    if (!this.encargoVenta || this.ocupado) return;
    const pago = this.aCentavos(this.pagoVenta);
    if (pago === null || pago < 0) {
      this.error = 'Revisa el pago inicial.';
      return;
    }
    if (pago > this.totalVentaCentavos) {
      this.error = 'El pago no puede superar el total de la venta.';
      return;
    }
    this.ocupado = true;
    this.error = '';
    try {
      const resultado = await this.database.venderEncargoListo(
        this.encargoVenta.id,
        pago,
        hoyLocal()
      );
      this.encargoVenta = null;
      this.mensaje = resultado.giroOtorgado
        ? 'Venta del encargo registrada. El cliente ganó un giro.'
        : 'Venta del encargo registrada.';
      await this.recargar();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo vender el encargo.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

  async confirmarAvisoCliente(encargo: Encargo): Promise<void> {
    if (this.ocupado || encargo.estado !== 'sin_existencia') return;
    this.ocupado = true;
    this.error = '';
    try {
      await this.database.confirmarAvisoSinExistencia(encargo.id);
      this.cerrarEncargo();
      this.mensaje = 'Cliente informado. El encargo salió de la lista.';
      await this.recargar();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'No se pudo cerrar el encargo.';
    } finally {
      this.ocupado = false;
      this.cdr.markForCheck();
    }
  }

  private async recargar(): Promise<void> {
    const [productos, encargos, ajustes] = await Promise.all([
      this.database.listarProductos(),
      this.database.listarEncargos(),
      this.database.obtenerAjustesPrecio()
    ]);
    this.productos = productos;
    this.encargos = encargos;
    this.concentradoBase = concentracionEfectiva('', ajustes.concentrado_base);
  }

  private aCentavos(texto: string): number | null {
    if (!/^\d+(\.\d{1,2})?$/.test(texto.trim())) return null;
    const centavos = Math.round(Number(texto) * 100);
    return Number.isSafeInteger(centavos) ? centavos : null;
  }
}
