import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar,
  NavController
} from '@ionic/angular';
import { Cliente, DatabaseService, SaldoCliente } from '../services/database.service';
import { formatoMXN, hoyLocal } from '../inventario/inventario.util';

@Component({
  selector: 'app-abono-cliente',
  standalone: true,
  templateUrl: 'abono-cliente.page.html',
  styleUrls: ['../tab3/tab3.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, IonIcon
  ]
})
export class AbonoClientePage {
  cliente: Cliente | null = null;
  saldoCentavos = 0;
  importe = '';
  cargando = true;
  guardando = false;
  errorCarga = '';
  error = '';
  formatoMXN = formatoMXN;
  rutaClientes = '/tabs/tab2';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute,
    private navCtrl: NavController
  ) {}

  async ionViewWillEnter(): Promise<void> {
    this.cargando = true;
    this.errorCarga = '';
    this.error = '';
    this.importe = '';
    try {
      const clienteId = Number(this.route.snapshot.paramMap.get('clienteId'));
      const [clientes, saldos] = await Promise.all([
        this.database.listarClientes(),
        this.database.listarSaldosClientes()
      ]);
      this.cliente = clientes.find(c => c.id === clienteId) ?? null;
      this.saldoCentavos = this.saldoDe(saldos, clienteId);
      if (!this.cliente) this.errorCarga = 'No se encontró el cliente.';
    } catch (error) {
      console.error('Error al abrir el abono:', error);
      this.errorCarga = 'No se pudo cargar la cuenta del cliente.';
    } finally {
      this.cargando = false;
      this.cdr.markForCheck();
    }
  }

  get importeCentavos(): number {
    return this.aCentavos(this.importe) ?? 0;
  }

  get saldoDespues(): number {
    return this.saldoCentavos - this.importeCentavos;
  }

  async hacerAbono(): Promise<void> {
    if (this.guardando || !this.cliente) return;
    this.error = '';
    if (this.saldoCentavos <= 0) {
      this.error = 'Este cliente no tiene saldo pendiente.';
      return;
    }
    const importe = this.aCentavos(this.importe);
    if (importe === null || importe <= 0) {
      this.error = 'Escribe cuánto deseas abonar.';
      return;
    }
    if (importe > this.saldoCentavos) {
      this.error = 'El abono no puede superar la deuda del cliente.';
      return;
    }

    this.guardando = true;
    try {
      await this.database.registrarAbono(this.cliente.id, importe, hoyLocal());
      await this.navCtrl.navigateBack(this.rutaClientes);
    } catch (error) {
      console.error('Error al registrar el abono:', error);
      this.error = error instanceof Error ? error.message : 'No se pudo guardar el abono.';
    } finally {
      this.guardando = false;
      this.cdr.markForCheck();
    }
  }

  private saldoDe(saldos: SaldoCliente[], clienteId: number): number {
    return saldos.find(s => s.cliente_id === clienteId)?.saldo_centavos ?? 0;
  }

  private aCentavos(texto: string): number | null {
    if (!/^\d+(\.\d{1,2})?$/.test(texto.trim())) return null;
    const centavos = Math.round(Number(texto) * 100);
    return Number.isSafeInteger(centavos) ? centavos : null;
  }
}
