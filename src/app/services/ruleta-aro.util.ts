/**
 * Insignias decorativas del aro. No participan en el sorteo
 * ni modifican sectores ni probabilidades.
 */
export interface InsigniaAro {
  etiqueta: string;
  left: string;
  top: string;
}

const ETIQUETAS_DECORATIVAS = [
  '5%', '5%', '10%', '5%',
  '5%', '15%', '5%', '10%',
  '5%', '3×2', '5%', '20%',
  '5%', 'Sorpresa', '5%', '50%'
];

export function insigniasAroVisual(): InsigniaAro[] {
  const paso = 360 / ETIQUETAS_DECORATIVAS.length;
  return ETIQUETAS_DECORATIVAS.map((etiqueta, i) => {
    const rad = ((paso * i) - 90 + paso / 2) * Math.PI / 180;
    const left = 50 + Math.cos(rad) * 42;
    const top = 50 + Math.sin(rad) * 42;
    return {
      etiqueta,
      left: `${left}%`,
      top: `${top}%`
    };
  });
}
