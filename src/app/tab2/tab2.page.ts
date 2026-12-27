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
import { rutaAvatarGatito, tonoCliente } from '../services/cliente-avatar.util';
import {
  alternarSexo,
  etiquetaSexo,
  normalizarSexo,
  type SexoPersona
} from '../services/cliente-sexo.util';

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
  sexo: SexoPersona = 'hombre';
  pulsoSexo = false;
  busqueda = '';

  mostrarFormulario = false;
  guardando = false;
  cargando = true;
  clienteDetalle: Cliente | null = null;
  editandoCliente = false;
  nombreEditar = '';
  telefonoEditar = '';
  sexoEditar: SexoPersona = 'hombre';
  pulsoSexoEditar = false;
  guardandoEdicion = false;
  errorEdicion = '';
  etiquetaSexo = etiquetaSexo;

  error = '';
  errorCarga = '';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  async ionViewWillEnter(): Promise<void> {
    this.clienteDetalle = null;
    this.cancelarEdicionCliente();
    this.cancelarFormulario();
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
    return tonoCliente(clienteId);
  }

  rutaAvatar(avatar: string): string {
    return rutaAvatarGatito(avatar);
  }

  sexoDe(cliente: Cliente): SexoPersona {
    return normalizarSexo(cliente.sexo);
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
    this.cerrarCliente();
    this.nombre = '';
    this.telefono = '';
    this.sexo = 'hombre';
    this.pulsoSexo = false;
    this.mostrarFormulario = true;
    this.error = '';
  }

  alternarSexoRegistro(): void {
    this.sexo = alternarSexo(this.sexo);
    this.marcarPulsoSexo('registro');
  }

  alternarSexoEdicion(): void {
    this.sexoEditar = alternarSexo(this.sexoEditar);
    this.marcarPulsoSexo('edicion');
  }

  private marcarPulsoSexo(destino: 'registro' | 'edicion'): void {
    if (destino === 'registro') {
      this.pulsoSexo = false;
      setTimeout(() => {
        this.pulsoSexo = true;
        this.cdr.detectChanges();
      });
      return;
    }
    this.pulsoSexoEditar = false;
    setTimeout(() => {
      this.pulsoSexoEditar = true;
      this.cdr.detectChanges();
    });
  }

  abrirCliente(cliente: Cliente): void {
    this.cancelarEdicionCliente();
    this.clienteDetalle = cliente;
  }

  cerrarCliente(): void {
    this.clienteDetalle = null;
    this.cancelarEdicionCliente();
  }

  abrirEdicionCliente(cliente: Cliente): void {
    if (this.guardandoEdicion) return;
    this.clienteDetalle = cliente;
    this.editandoCliente = true;
    this.nombreEditar = cliente.nombre;
    this.telefonoEditar = cliente.telefono || '';
    this.sexoEditar = this.sexoDe(cliente);
    this.pulsoSexoEditar = false;
    this.errorEdicion = '';
  }

  cancelarEdicionCliente(): void {
    if (this.guardandoEdicion) return;
    this.editandoCliente = false;
    this.nombreEditar = '';
    this.telefonoEditar = '';
    this.sexoEditar = 'hombre';
    this.pulsoSexoEditar = false;
    this.errorEdicion = '';
  }

  @HostListener('document:keydown.escape')
  cerrarConEscape(): void {
    if (this.mostrarFormulario) {
      this.cancelarFormulario();
      return;
    }
    if (this.editandoCliente) {
      this.cancelarEdicionCliente();
      return;
    }
    if (this.clienteDetalle) this.cerrarCliente();
  }

  async guardarEdicionCliente(): Promise<void> {
    if (this.guardandoEdicion || this.cargando || this.errorCarga || !this.clienteDetalle) {
      return;
    }

    const nombre = this.nombreEditar.trim();
    const telefono = this.telefonoEditar.trim();
    if (!nombre) {
      this.errorEdicion = 'Ingresa el nombre del cliente.';
      return;
    }

    const clienteId = this.clienteDetalle.id;
    this.guardandoEdicion = true;
    this.errorEdicion = '';

    try {
      await this.database.actualizarCliente(clienteId, nombre, telefono, this.sexoEditar);
      await this.cargarClientesYSaldos();
      const actualizado = this.clientes.find(cliente => cliente.id === clienteId) ?? null;
      this.guardandoEdicion = false;
      if (actualizado) {
        this.abrirCliente(actualizado);
      } else {
        this.cerrarCliente();
      }
    } catch (error) {
      console.error('Error al actualizar cliente:', error);
      this.errorEdicion = error instanceof Error
        ? error.message
        : 'No se pudo actualizar el cliente.';
    } finally {
      this.guardandoEdicion = false;
      this.cdr.detectChanges();
    }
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
    if (this.guardando) return;
    this.mostrarFormulario = false;
    this.nombre = '';
    this.telefono = '';
    this.sexo = 'hombre';
    this.pulsoSexo = false;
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
        telefono,
        this.sexo
      );

      await this.cargarClientesYSaldos();
      this.guardando = false;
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
