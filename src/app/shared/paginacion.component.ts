import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DeslizarPaginaDirective } from './deslizar-pagina.directive';
import { PERFUMES_POR_PAGINA, paginaSegura, totalPaginas } from './paginacion.util';

@Component({
  selector: 'app-paginacion',
  standalone: true,
  imports: [CommonModule, DeslizarPaginaDirective],
  template: `
    <nav class="pc-paginacion" *ngIf="total > porPagina" aria-label="Paginación"
      appDeslizarPagina
      [pagina]="paginaVista"
      [total]="total"
      [porPagina]="porPagina"
      (paginaChange)="ir($event)">
      <button type="button" [disabled]="paginaVista <= 1" (click)="ir(paginaVista - 1)">
        Anterior
      </button>
      <span>{{ paginaVista }} / {{ paginas }}</span>
      <button type="button" [disabled]="paginaVista >= paginas" (click)="ir(paginaVista + 1)">
        Siguiente
      </button>
    </nav>
  `
})
export class PaginacionComponent {
  @Input() pagina = 1;
  @Input() total = 0;
  @Input() porPagina = PERFUMES_POR_PAGINA;
  @Output() paginaChange = new EventEmitter<number>();

  get paginas(): number {
    return totalPaginas(this.total, this.porPagina);
  }

  get paginaVista(): number {
    return paginaSegura(this.pagina, this.total, this.porPagina);
  }

  ir(pagina: number): void {
    this.paginaChange.emit(paginaSegura(pagina, this.total, this.porPagina));
  }
}
