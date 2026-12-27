/**
 * A gradient value to CSS. The same function `vue-edit-form-inputs` exports as `gradientToCss`,
 * kept here so the render path does not import the form library.
 */
export type GradientStop = { color: string; position: number };

export type GradientValue = {
  type: 'linear' | 'radial';
  angle: number;
  stops: GradientStop[];
};

export function gradientToCss(g: GradientValue | null | undefined): string {
  if (!g || !Array.isArray(g.stops) || g.stops.length < 2) {
    return '';
  }

  const stops = [...g.stops]
    .sort((a, b) => a.position - b.position)
    .map(s => `${s.color} ${Math.max(0, Math.min(100, s.position))}%`)
    .join(', ');

  if (g.type === 'radial') {
    return `radial-gradient(circle, ${stops})`;
  }

  return `linear-gradient(${g.angle ?? 90}deg, ${stops})`;
}
