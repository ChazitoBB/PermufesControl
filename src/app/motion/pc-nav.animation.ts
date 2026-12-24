import { createAnimation } from '@ionic/angular';
import type { Animation } from '@ionic/angular';

type OpcionesNav = {
  direction?: string;
  duration?: number;
  animated?: boolean;
  enteringEl: HTMLElement;
  leavingEl?: HTMLElement;
};

function paginaDe(el: HTMLElement): HTMLElement {
  if (el.classList.contains('ion-page')) return el;
  return (el.closest('.ion-page') as HTMLElement | null) ?? el;
}

function movimientoReducido(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function pcNavAnimation(_baseEl: HTMLElement, opts: OpcionesNav): Animation {
  const atras = opts.direction === 'back';
  const quieto = opts.animated === false || movimientoReducido();
  const duracion = quieto ? 0 : (opts.duration || (atras ? 280 : 360));
  const entra = paginaDe(opts.enteringEl);
  const raiz = createAnimation()
    .addElement(entra)
    .duration(duracion)
    .easing(atras ? 'cubic-bezier(0.22, 1, 0.36, 1)' : 'cubic-bezier(0.16, 1, 0.3, 1)')
    .fill('both')
    .beforeRemoveClass('ion-page-invisible');

  if (atras) {
    raiz.fromTo('opacity', '0.86', '1').fromTo('transform', 'translateY(-8px)', 'translateY(0)');
  } else {
    raiz.fromTo('opacity', '0.01', '1').fromTo('transform', 'translateY(18px)', 'translateY(0)');
  }

  if (opts.leavingEl && atras) {
    const sale = createAnimation()
      .addElement(paginaDe(opts.leavingEl))
      .fromTo('transform', 'translateY(0)', 'translateY(16px)')
      .fromTo('opacity', '1', '0')
      .onFinish((paso) => {
        if (paso === 1 && sale.elements.length > 0) {
          sale.elements[0].style.setProperty('display', 'none');
        }
      });
    raiz.addAnimation(sale);
  }

  return raiz;
}
