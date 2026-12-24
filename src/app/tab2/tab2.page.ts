import { Component, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar
} from '@ionic/angular';

import {
  DatabaseService,
  Cliente,
  SaldoCliente
} from '../services/database.service';

@Component({
  selector: 'app-tab2',
  standalone: true,
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [
    CommonModule,
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonIcon
  ]
})
export class Tab2Page {

  clientes: Cliente[] = [];
  saldosPorCliente = new Map<number, number>();

  nombre = '';
  telefono = '';
  busqueda = '';

  mostrarFormulario = false;
  guardando = false;
  cargando = true;
  clienteDetalle: Cliente | null = null;

  error = '';
  errorCarga = '';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  async ionViewWillEnter(): Promise<void> {
    this.clienteDetalle = null;
    await this.cargarClientesYSaldos();
  }

  private async cargarClientesYSaldos(): Promise<void> {
    this.cargando = true;
    this.errorCarga = '';
    this.cdr.detectChanges();

    try {
      const [clientes, saldos] = await Promise.all([
        this.database.listarClientes(),
        this.database.listarSaldosClientes()
      ]);

      this.clientes = Array.isArray(clientes) ? clientes : [];
      this.saldosPorCliente = this.mapearSaldos(saldos);
    } catch (error) {
      console.error('Error al cargar clientes:', error);
      this.clientes = [];
      this.saldosPorCliente = new Map();
      this.errorCarga = 'No se pudo abrir la base de datos.';
    } finally {
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }

  private mapearSaldos(saldos: SaldoCliente[]): Map<number, number> {
    const mapa = new Map<number, number>();
    for (const saldo of saldos ?? []) {
      mapa.set(
        Number(saldo.cliente_id),
        Number(saldo.saldo_centavos) || 0
      );
    }
    return mapa;
  }

  saldoDe(clienteId: number): number {
    return this.saldosPorCliente.get(clienteId) ?? 0;
  }

  textoSaldo(clienteId: number): string {
    const saldo = this.saldoDe(clienteId);
    if (saldo > 0) {
      return `Saldo pendiente: ${this.formatoMXN(saldo)}`;
    }
    return 'Cuenta liquidada';
  }

  textoSaldoCorto(clienteId: number): string {
    const saldo = this.saldoDe(clienteId);
    if (saldo > 0) return this.formatoMXN(saldo);
    return 'Liquidada';
  }

  tonoDe(clienteId: number): number {
    const tonos = [38, 198, 328, 152, 268, 18, 88, 220, 300, 48, 176, 12];
    return tonos[Math.abs(clienteId) % tonos.length]!;
  }

  formatoMXN(centavos: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format((Number(centavos) || 0) / 100);
  }

  get clientesFiltrados(): Cliente[] {
    const texto = this.busqueda.trim().toLowerCase();

    return this.clientes.filter(cliente =>
      cliente.nombre.toLowerCase().includes(texto)
    );
  }

  abrirFormulario(): void {
    this.clienteDetalle = null;
    this.mostrarFormulario = true;
    this.error = '';
  }

  abrirCliente(cliente: Cliente): void {
    this.clienteDetalle = cliente;
  }

  cerrarCliente(): void {
    this.clienteDetalle = null;
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.clienteDetalle) this.cerrarCliente();
  }

  async registrarVenta(cliente: Cliente): Promise<void> {
    this.cerrarCliente();
    await this.router.navigate(['/tabs/tab2/venta', cliente.id]);
  }

  async registrarAbono(cliente: Cliente): Promise<void> {
    this.cerrarCliente();
    await this.router.navigate(['/tabs/tab2/abono', cliente.id]);
  }

  async verHistorial(cliente: Cliente): Promise<void> {
    this.cerrarCliente();
    await this.router.navigate(['/tabs/tab2/historial', cliente.id]);
  }

  async registrarEncargo(cliente: Cliente): Promise<void> {
    this.cerrarCliente();
    await this.router.navigate(['/tabs/tab2/encargo', cliente.id]);
  }

  cancelarFormulario(): void {
    this.mostrarFormulario = false;
    this.nombre = '';
    this.telefono = '';
    this.error = '';
  }

  async guardarCliente(): Promise<void> {
    if (this.guardando) return;

    const nombre = this.nombre.trim();

    if (!nombre) {
      this.error = 'Ingresa el nombre del cliente.';
      return;
    }

    this.guardando = true;
    this.error = '';

    try {
      const telefono = this.telefono.trim();
      await this.database.agregarCliente(
        nombre,
        telefono
      );

      await this.cargarClientesYSaldos();
      this.cancelarFormulario();
      const creado = this.clientes.find(cliente =>
        cliente.nombre === nombre && (cliente.telefono || '') === telefono
      );
      if (creado) this.abrirCliente(creado);
    } catch (error) {
      console.error('Error al guardar cliente:', error);
      this.error = 'No se pudo guardar el cliente.';
    } finally {
      this.guardando = false;
      this.cdr.detectChanges();
    }
  }
}
