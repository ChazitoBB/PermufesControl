import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import {
  Abono,
  Cliente,
  DatabaseService,
  OperacionVentaDetalle,
  OperacionVentaResumen,
  SaldoCliente
} from '../services/database.service';
import { formatoFechaHistorial, formatoMXN } from '../inventario/inventario.util';

type CategoriaHistorial = 'ventas' | 'abonos';

interface PagoAplicado {
  id: number;
  fecha: string;
  importeCentavos: number;
  concepto: string;
}

interface VentaHistorial extends OperacionVentaResumen {
  pagos: PagoAplicado[];
  abonadoCentavos: number;
  pendienteCentavos: number;
  deContado: boolean;
}

@Component({
  selector: 'app-historial-cliente',
  standalone: true,
  templateUrl: 'historial-cliente.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class HistorialClientePage {
  cliente: Cliente | null = null;
  ventas: VentaHistorial[] = [];
  abonos: Abono[] = [];
  saldoCentavos = 0;
  categoria: CategoriaHistorial = 'ventas';
  ventaAbierta: VentaHistorial | null = null;
  detalle: OperacionVentaDetalle | null = null;
  cargandoDetalle = false;

  cargando = true;
  errorCarga = '';
  error = '';
  rutaClientes = '/tabs/tab2';
  formatoMXN = formatoMXN;
  formatoFecha = formatoFechaHistorial;

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute
  ) {}

  async ionViewWillEnter(): Promise<void> {
    this.cargando = true;
    this.errorCarga = '';
    this.error = '';
    this.categoria = 'ventas';
    this.cerrarVenta();
    try {
      const clienteId = Number(this.route.snapshot.paramMap.get('clienteId'));
      const [clientes, operaciones, abonos, saldos] = await Promise.all([
        this.database.listarClientes(),
        this.database.listarOperacionesVenta(),
        this.database.listarAbonos(),
        this.database.listarSaldosClientes()
      ]);
      this.cliente = clientes.find(c => c.id === clienteId) ?? null;
      if (!this.cliente) {
        this.errorCarga = 'No se encontró el cliente.';
        return;
      }
      const ventasCliente = (operaciones ?? []).filter(o => o.cliente_id === clienteId);
      this.abonos = (abonos ?? [])
        .filter(a => a.cliente_id === clienteId)
        .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
      this.saldoCentavos = this.saldoDe(saldos, clienteId);
      this.ventas = this.armarVentas(ventasCliente, this.abonos);
    } catch (error) {
      console.error('Error al abrir el historial:', error);
      this.errorCarga = 'No se pudo abrir el historial del cliente.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  get totalCompras(): number {
    return this.ventas.reduce((suma, venta) => suma + venta.total_centavos, 0);
  }

  get totalPagado(): number {
    return this.abonos.reduce((suma, abono) => suma + abono.importe_centavos, 0);
  }

  cambiarCategoria(categoria: CategoriaHistorial): void {
    this.categoria = categoria;
    this.cerrarVenta();
  }

  async abrirVenta(venta: VentaHistorial): Promise<void> {
    this.ventaAbierta = venta;
    this.detalle = null;
    this.error = '';
    this.cargandoDetalle = true;
    try {
      this.detalle = await this.database.obtenerDetalleOperacion(venta.id);
    } catch (error) {
      console.error('Error al abrir la venta:', error);
      this.error = error instanceof Error ? error.message : 'No se pudo cargar el detalle de la venta.';
    } finally {
      this.cargandoDetalle = false;
      this.cdr.markForCheck();
    }
  }

  cerrarVenta(): void {
    this.ventaAbierta = null;
    this.detalle = null;
    this.cargandoDetalle = false;
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.ventaAbierta) this.cerrarVenta();
  }

  etiquetaVenta(venta: VentaHistorial): string {
    if (venta.deContado) return 'De contado';
    if (venta.pendienteCentavos <= 0) return 'Liquidada en abonos';
    return 'En abonos';
  }

  textoPagos(venta: VentaHistorial): string {
    if (venta.deContado) {
      return `Se pagó completa el ${this.formatoFecha(venta.fecha)}.`;
    }
    const cantidad = venta.pagos.length;
    const abonos = `${cantidad} ${cantidad === 1 ? 'abono' : 'abonos'}`;
    if (venta.pago_inicial_centavos > 0) {
      return cantidad === 0
        ? 'Hay pago inicial y todavía no hay abonos posteriores.'
        : `${abonos} después del pago inicial.`;
    }
    if (cantidad === 0) return 'Esta venta todavía no tiene pagos.';
    return `${abonos} ${cantidad === 1 ? 'registrado' : 'registrados'}.`;
  }

  textoAbonosVenta(venta: VentaHistorial): string {
    if (venta.deContado) return '';
    const cantidad = venta.pagos.length;
    if (cantidad === 0) return 'Sin abonos';
    return `${cantidad} ${cantidad === 1 ? 'abono' : 'abonos'}`;
  }

  private armarVentas(operaciones: OperacionVentaResumen[], abonos: Abono[]): VentaHistorial[] {
    const ventas = [...operaciones]
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id)
      .map(venta => ({
        ...venta,
        pagos: [] as PagoAplicado[],
        abonadoCentavos: Math.min(venta.total_centavos, venta.pago_inicial_centavos),
        pendienteCentavos: Math.max(0, venta.total_centavos - venta.pago_inicial_centavos),
        deContado: venta.pago_inicial_centavos >= venta.total_centavos && venta.total_centavos > 0
      }));

    const posteriores = abonos
      .filter(abono => abono.concepto !== 'Pago inicial')
      .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id - b.id);

    for (const abono of posteriores) {
      let restante = abono.importe_centavos;
      for (const venta of ventas) {
        if (restante <= 0) break;
        if (venta.pendienteCentavos <= 0) continue;
        const aplicado = Math.min(restante, venta.pendienteCentavos);
        venta.pagos.push({
          id: abono.id,
          fecha: abono.fecha,
          importeCentavos: aplicado,
          concepto: abono.concepto
        });
        venta.abonadoCentavos += aplicado;
        venta.pendienteCentavos -= aplicado;
        restante -= aplicado;
      }
    }

    return ventas.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
  }

  private saldoDe(saldos: SaldoCliente[], clienteId: number): number {
    return saldos.find(s => s.cliente_id === clienteId)?.saldo_centavos ?? 0;
  }
}
