import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent, IonHeader, IonIcon, IonTitle, IonToolbar
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { chevronDownOutline, chevronUpOutline, closeOutline, helpCircleOutline } from 'ionicons/icons';
import { Cliente, CodigoPremio, DatabaseService, EstadoCodigoPremio } from '../services/database.service';
import {
  PREMIOS_RULETA_DEFAULT,
  PROBABILIDAD_ESCALA,
  enteroAleatorioSeguro,
  sectoresAngularesRuleta,
  seleccionarPremioPorTicket,
  type PremioConfig
} from '../services/promociones.util';
import {
  clienteGiroAutorizado,
  consumirGiroAutorizado
} from '../services/ruleta-giro.util';
import { girosPruebaIlimitadosActivos } from '../services/ruleta-prueba.util';

@Component({
  selector: 'app-ruleta',
  standalone: true,
  templateUrl: 'ruleta.page.html',
  styleUrls: ['ruleta.page.scss'],
  imports: [
    CommonModule, FormsModule,
    IonHeader, IonToolbar, IonTitle, IonContent, IonIcon
  ]
})
export class RuletaPage {
  clientes: Cliente[] = [];
  codigos: CodigoPremio[] = [];
  ganadores: { clienteId: number; cliente: string; codigos: CodigoPremio[] }[] = [];
  clienteId: number | null = null;

  premios = PREMIOS_RULETA_DEFAULT;
  sectores = sectoresAngularesRuleta();
  readonly duracionGiroMs = 5400;
  rotacionDeg = 0;
  girando = false;
  premioAbierto = false;
  ultimoPremio: PremioConfig | null = null;
  ultimoCodigo: CodigoPremio | null = null;
  premioPrueba: PremioConfig | null = null;
  girosPruebaActivos = false;
  giroDemostracion = false;
  ayudaAbierta = false;
  probsAbiertas = false;
  historialAbierto = false;
  clienteHistorialId: number | null = null;
  filtroHistorial: EstadoCodigoPremio = 'disponible';
  error = '';
  mensaje = '';
  listo = false;
  /** Evita repetir el giro del mismo cliente al recargar la sesión. */
  private readonly claveGirosSesion = 'pc_ruleta_giros_cliente';

  constructor(
    private database: DatabaseService,
    private cdr: ChangeDetectorRef
  ) {
    addIcons({ helpCircleOutline, chevronDownOutline, chevronUpOutline, closeOutline });
  }

  alternarAyuda(): void {
    this.ayudaAbierta = !this.ayudaAbierta;
    this.cdr.markForCheck();
  }

  cerrarAyuda(): void {
    if (!this.ayudaAbierta) return;
    this.ayudaAbierta = false;
    this.cdr.markForCheck();
  }

  alternarProbabilidades(): void {
    this.probsAbiertas = !this.probsAbiertas;
    this.cdr.markForCheck();
  }

  alternarHistorial(): void {
    this.historialAbierto = !this.historialAbierto;
    if (!this.historialAbierto) this.clienteHistorialId = null;
    this.cdr.markForCheck();
  }

  get ganadorHistorial(): { clienteId: number; cliente: string; codigos: CodigoPremio[] } | null {
    if (this.clienteHistorialId == null) return null;
    return this.ganadores.find(g => g.clienteId === this.clienteHistorialId) ?? null;
  }

  trackGanador(_indice: number, ganador: { clienteId: number }): number {
    return ganador.clienteId;
  }

  private agruparGanadores(): void {
    const mapa = new Map<number, { clienteId: number; cliente: string; codigos: CodigoPremio[] }>();
    for (const codigo of this.codigos) {
      const actual = mapa.get(codigo.cliente_id);
      if (actual) actual.codigos.push(codigo);
      else {
        mapa.set(codigo.cliente_id, {
          clienteId: codigo.cliente_id,
          cliente: codigo.cliente,
          codigos: [codigo]
        });
      }
    }
    this.ganadores = [...mapa.values()];
  }

  abrirGanador(ganador: { clienteId: number; codigos: CodigoPremio[] }): void {
    this.clienteHistorialId = ganador.clienteId;
    this.filtroHistorial = this.filtroInicial(ganador.codigos);
    this.cdr.markForCheck();
  }

  cerrarGanador(): void {
    if (this.clienteHistorialId == null) return;
    this.clienteHistorialId = null;
    this.cdr.markForCheck();
  }

  elegirFiltro(estado: EstadoCodigoPremio): void {
    this.filtroHistorial = estado;
    this.cdr.markForCheck();
  }

  conteoEstado(
    ganador: { codigos: CodigoPremio[] },
    estado: EstadoCodigoPremio
  ): number {
    return ganador.codigos.filter(c => c.estado === estado).length;
  }

  codigosFiltrados(ganador: { codigos: CodigoPremio[] }): CodigoPremio[] {
    return ganador.codigos.filter(c => c.estado === this.filtroHistorial);
  }

  etiquetaEstado(estado: EstadoCodigoPremio): string {
    if (estado === 'disponible') return 'Disponible';
    if (estado === 'utilizado') return 'Canjeado';
    return 'Anulado';
  }

  textoFiltroVacio(): string {
    if (this.filtroHistorial === 'disponible') return 'No tiene códigos disponibles.';
    if (this.filtroHistorial === 'utilizado') return 'No tiene códigos canjeados.';
    return 'No tiene códigos anulados.';
  }

  private filtroInicial(codigos: CodigoPremio[]): EstadoCodigoPremio {
    if (codigos.some(c => c.estado === 'disponible')) return 'disponible';
    if (codigos.some(c => c.estado === 'utilizado')) return 'utilizado';
    return 'anulado';
  }

  get nombreClienteGiro(): string {
    return this.clientes.find(c => c.id === this.clienteId)?.nombre ?? '';
  }

  async ionViewWillEnter(): Promise<void> {
    this.girosPruebaActivos = girosPruebaIlimitadosActivos();
    this.clientes = await this.database.listarClientes();
    this.codigos = await this.database.listarCodigosPremio();
    this.agruparGanadores();
    sessionStorage.removeItem('pc_ruleta_giro_sesion');
    const autorizado = clienteGiroAutorizado();
    this.giroDemostracion = autorizado != null && this.clientes.some(c => c.id === autorizado);
    if (this.giroDemostracion) {
      this.clienteId = autorizado;
      this.girosPruebaActivos = false;
    } else if (autorizado != null) {
      consumirGiroAutorizado();
    }
    this.listo = true;
    this.cdr.markForCheck();
  }

  etiquetaCorta(premio: PremioConfig): string {
    if (premio.tipo === 'sorpresa') return 'Sorpresa';
    if (premio.tipo === 'promo_3x2') return '3x2';
    if (premio.porcentaje == null) return premio.etiqueta;
    return premio.tipo.startsWith('monto_') ? `$${premio.porcentaje}` : `${premio.porcentaje}%`;
  }

  anguloEtiqueta(indice: number): number {
    const sector = this.sectores[indice];
    if (!sector) return 0;
    return (sector.inicioDeg + sector.finDeg) / 2;
  }

  colorPremio(indice: number): string {
    const total = Math.max(this.premios.length, 1);
    const tono = Math.round((indice * 360) / total + 208) % 360;
    const luz = [37, 45, 31][indice % 3]!;
    return `hsl(${tono} 32% ${luz}%)`;
  }

  fondoRuleta(): string {
    const cortes: string[] = [];
    const sectores: string[] = [];
    this.sectores.forEach((sector, indice) => {
      const ancho = sector.finDeg - sector.inicioDeg;
      const grosor = Math.min(0.38, ancho * 0.2);
      const corte = sector.finDeg - grosor;
      cortes.push(`transparent ${sector.inicioDeg}deg ${corte}deg`);
      cortes.push(`rgba(244, 236, 220, 0.4) ${corte}deg ${sector.finDeg}deg`);
      sectores.push(`${this.colorPremio(indice)} ${sector.inicioDeg}deg ${sector.finDeg}deg`);
    });
    return `conic-gradient(${cortes.join(', ')}), conic-gradient(${sectores.join(', ')})`;
  }

  get premioVisible(): { etiqueta: string; codigo: string | null; clienteId: number | null; tipo: string } | null {
    if (this.premioPrueba) {
      return {
        etiqueta: this.premioPrueba.etiqueta,
        codigo: null,
        clienteId: null,
        tipo: this.premioPrueba.tipo
      };
    }
    if (!this.ultimoCodigo) return null;
    return {
      etiqueta: this.ultimoCodigo.etiqueta,
      codigo: this.ultimoCodigo.codigo,
      clienteId: this.ultimoCodigo.cliente_id,
      tipo: this.ultimoCodigo.tipo_premio
    };
  }

  async girar(): Promise<void> {
    if (this.girando) return;
    this.girosPruebaActivos = girosPruebaIlimitadosActivos();
    const autorizado = clienteGiroAutorizado();
    this.giroDemostracion = autorizado != null && this.clientes.some(c => c.id === autorizado);
    if (this.giroDemostracion) {
      this.clienteId = autorizado;
      this.girosPruebaActivos = false;
    }
    if (!this.girosPruebaActivos && this.clienteId == null) {
      this.error = 'Selecciona un cliente de prueba.';
      return;
    }
    if (!this.giroDemostracion && !this.girosPruebaActivos && this.clienteYaGiroEnSesion(this.clienteId)) {
      this.error = 'Este cliente ya giró en esta sesión. Elige otro cliente para girar.';
      return;
    }

    this.girando = true;
    this.error = '';
    this.mensaje = '';
    try {
      // Un solo ticket: anima y registra el mismo resultado (escala 10_000).
      const ticket = enteroAleatorioSeguro(PROBABILIDAD_ESCALA);
      const premio = seleccionarPremioPorTicket(ticket, this.premios);
      const sector = this.sectores.find(s => s.tipo === premio.tipo)!;
      const centro = (sector.inicioDeg + sector.finDeg) / 2;
      // Apuntar el puntero superior (0°) al centro del sector elegido.
      const actual = ((this.rotacionDeg % 360) + 360) % 360;
      const objetivo = (360 - centro) % 360;
      let delta = objetivo - actual;
      if (delta <= 0) delta += 360;
      this.rotacionDeg += 5 * 360 + delta;

      await new Promise(r => setTimeout(r, this.duracionGiroMs));

      if (this.girosPruebaActivos) {
        this.premioPrueba = premio;
        this.ultimoPremio = premio;
        this.ultimoCodigo = null;
        this.premioAbierto = true;
        this.mensaje = `Premio de prueba: ${premio.etiqueta}. No se guardó ningún código.`;
        return;
      }

      const codigo = await this.database.emitirCodigoPremio({
        clienteId: this.clienteId!,
        tipoPremio: premio.tipo,
        etiqueta: premio.etiqueta,
        porcentaje: premio.porcentaje
      });
      const giroId = await this.database.registrarGiroRuleta({
        clienteId: this.clienteId,
        tipoPremio: premio.tipo,
        etiqueta: premio.etiqueta,
        codigoId: codigo.id,
        ticket
      });
      this.marcarGiroSesion(this.clienteId!);
      this.premioPrueba = null;
      this.ultimoPremio = premio;
      this.ultimoCodigo = codigo;
      this.premioAbierto = true;
      if (this.giroDemostracion) {
        consumirGiroAutorizado();
        this.giroDemostracion = false;
      }
      this.codigos = await this.database.listarCodigosPremio();
      this.agruparGanadores();
      this.mensaje =
        `Premio: ${premio.etiqueta}. Código ${codigo.codigo} (sin vencimiento).`;
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'No se pudo girar.';
    } finally {
      this.girando = false;
      this.cdr.markForCheck();
    }
  }

  private clientesConGiroSesion(): number[] {
    try {
      const guardado = JSON.parse(sessionStorage.getItem(this.claveGirosSesion) || '[]');
      if (!Array.isArray(guardado)) return [];
      return guardado.filter((id): id is number => Number.isSafeInteger(id) && id > 0);
    } catch {
      return [];
    }
  }

  private clienteYaGiroEnSesion(clienteId: number | null): boolean {
    return clienteId != null && this.clientesConGiroSesion().includes(clienteId);
  }

  private marcarGiroSesion(clienteId: number): void {
    const ids = new Set(this.clientesConGiroSesion());
    ids.add(clienteId);
    sessionStorage.setItem(this.claveGirosSesion, JSON.stringify([...ids]));
  }

  textoWhatsApp(c: CodigoPremio): string {
    return encodeURIComponent(
      `¡Felicidades ${c.cliente}! Tu premio PerfumesControl: ${c.etiqueta}. ` +
      `Código: ${c.codigo} (sin vencimiento, un solo uso).`
    );
  }

  telefonoCliente(clienteId: number | null): string {
    if (clienteId == null) return '';
    const c = this.clientes.find(x => x.id === clienteId);
    return (c?.telefono || '').replace(/\D/g, '');
  }

  async marcarSorpresa(c: CodigoPremio): Promise<void> {
    await this.database.marcarSorpresaEntregada(c.id);
    this.codigos = await this.database.listarCodigosPremio();
    this.agruparGanadores();
    this.mensaje = 'Sorpresa marcada como entregada.';
    this.cdr.markForCheck();
  }
}
