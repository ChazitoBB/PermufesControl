import {
  Directive,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output
} from '@angular/core';
import {
  PERFUMES_POR_PAGINA,
  paginaPorDeslizamiento,
  paginaSegura
} from './paginacion.util';

@Directive({
  selector: '[appDeslizarPagina]',
  standalone: true,
  host: {
    class: 'pc-deslizar-pagina'
  }
})
export class DeslizarPaginaDirective implements OnInit, OnDestroy {
  @Input() pagina = 1;
  @Input() total = 0;
  @Input() porPagina = PERFUMES_POR_PAGINA;
  @Output() paginaChange = new EventEmitter<number>();

  private activo = false;
  private inicioX = 0;
  private inicioY = 0;
  private bloquearClick = false;
  private readonly alClic = (evento: Event) => this.evitarClicTrasDeslizar(evento);

  constructor(private host: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    this.host.nativeElement.addEventListener('click', this.alClic, true);
  }

  ngOnDestroy(): void {
    this.host.nativeElement.removeEventListener('click', this.alClic, true);
  }

  @HostListener('pointerdown', ['$event'])
  iniciar(evento: PointerEvent): void {
    if (evento.pointerType === 'mouse' && evento.button !== 0) return;
    if (this.total <= this.porPagina) return;
    this.activo = true;
    this.inicioX = evento.clientX;
    this.inicioY = evento.clientY;
    try {
      this.host.nativeElement.setPointerCapture(evento.pointerId);
    } catch {
      // El navegador puede rechazar la captura si el puntero ya se soltó.
    }
  }

  @HostListener('pointerup', ['$event'])
  terminar(evento: PointerEvent): void {
    if (!this.activo) return;
    this.activo = false;

    const destino = paginaPorDeslizamiento(
      evento.clientX - this.inicioX,
      evento.clientY - this.inicioY,
      this.pagina,
      this.total,
      this.porPagina
    );
    if (destino == null) return;

    this.bloquearClick = true;
    window.setTimeout(() => {
      this.bloquearClick = false;
    }, 350);
    this.paginaChange.emit(paginaSegura(destino, this.total, this.porPagina));
  }

  @HostListener('pointercancel')
  cancelar(): void {
    this.activo = false;
  }

  private evitarClicTrasDeslizar(evento: Event): void {
    if (!this.bloquearClick) return;
    evento.preventDefault();
    evento.stopPropagation();
    this.bloquearClick = false;
  }
}
