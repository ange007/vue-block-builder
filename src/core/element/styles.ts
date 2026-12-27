// Per-property style readers composed by readStyles(). Each takes the element (for the overridable
// readUnitValue) and the profile-resolved `additional` data, and returns a style fragment.
// @ts-ignore
import * as _ from 'lodash-es';
import { gradientToCss, type GradientValue } from '../../schema/gradient';
import { readableOn } from '../readableOn';
import { inkForRoleBackground } from '../../utils/brandRoles';

type Styles = Record<string, unknown>;
type Data = Record<string, unknown>;

const has = (data: Data, key: string): boolean => Object.keys(data).indexOf(key) >= 0;
const isSet = (v: unknown): boolean => v !== null && v !== undefined && v !== '';

function readColorStyles(data: Data): Styles {
  const bgGradient = _.get(data, 'style.bg-gradient');
  const gradientCss = bgGradient ? gradientToCss(bgGradient as GradientValue) : '';
  const bgColor = _.get(data, 'style.bg-color');
  const textColor = _.get(data, 'style.text-color');

  // An authored background with no authored text colour would inherit the page's ink, which is
  // unreadable when they disagree on lightness. Derive it (readableOn.ts); `--pb-page-fg` goes with it so
  // nested surfaces inherit the same decision.
  const derived = !textColor && bgColor && !gradientCss ? (inkForRoleBackground(bgColor) ?? readableOn(bgColor)) : null;

  return {
    'background-color': bgColor,
    color: textColor || derived || undefined,
    ...(derived ? { '--pb-page-fg': derived } : {}),
    ...(gradientCss ? { 'background-image': gradientCss } : {})
  };
}

function readBoxStyles(el: any, data: Data, group: 'margins' | 'paddings'): Styles {
  const prop = group === 'margins' ? 'margin' : 'padding';

  return {
    [`${prop}-top`]: el.readUnitValue(data, `${group}.top`, 'px'),
    [`${prop}-bottom`]: el.readUnitValue(data, `${group}.bottom`, 'px'),
    [`${prop}-left`]: el.readUnitValue(data, `${group}.left`, 'px'),
    [`${prop}-right`]: el.readUnitValue(data, `${group}.right`, 'px')
  };
}

function readFontStyles(el: any, data: Data): Styles {
  const lineHeight = _.get(data, 'font.line-height');
  const letterSpacing = _.get(data, 'font.letter-spacing');
  const weight = _.get(data, 'font.weight');
  const family = _.get(data, 'font.family');

  return {
    'font-size': el.readUnitValue(data, 'font.size', 'px'),
    ...(isSet(lineHeight) ? { 'line-height': lineHeight } : {}),
    ...(isSet(letterSpacing) ? { 'letter-spacing': `${letterSpacing}px` } : {}),
    ...(weight ? { 'font-weight': weight } : {}),
    ...(family ? { 'font-family': family } : {})
  };
}

function readBorderStyles(el: any, data: Data): Styles {
  return {
    'border-style': _.get(data, 'border.style'),
    'border-width': el.readUnitValue(data, 'border.size', 'px'),
    'border-color': _.get(data, 'border.color'),
    'border-top-left-radius': el.readUnitValue(data, 'border.radius-tl', 'px'),
    'border-bottom-left-radius': el.readUnitValue(data, 'border.radius-bl', 'px'),
    'border-top-right-radius': el.readUnitValue(data, 'border.radius-tr', 'px'),
    'border-bottom-right-radius': el.readUnitValue(data, 'border.radius-br', 'px')
  };
}

// Composes one `transform` string from non-default values; emits nothing at defaults, since any
// transform creates a stacking context that interacts badly with sticky/fixed children.
const num = (v: unknown, fallback: number): number => Number(v ?? fallback);

function readTransformStyles(bucket: Record<string, any> | undefined): Styles {
  if (!bucket) {
    return {};
  }

  const r = num(bucket.rotate, 0);
  const [sx, sy] = [num(bucket['scale-x'], 1), num(bucket['scale-y'], 1)];
  const [kx, ky] = [num(bucket['skew-x'], 0), num(bucket['skew-y'], 0)];
  const [tx, ty] = [num(bucket['translate-x'], 0), num(bucket['translate-y'], 0)];

  const parts: string[] = [];

  if (r) {
    parts.push(`rotate(${r}deg)`);
  }

  if (sx !== 1 || sy !== 1) {
    parts.push(`scale(${sx}, ${sy})`);
  }

  if (kx || ky) {
    parts.push(`skew(${kx}deg, ${ky}deg)`);
  }

  if (tx || ty) {
    parts.push(`translate(${tx}px, ${ty}px)`);
  }

  return parts.length > 0 ? { transform: parts.join(' ') } : {};
}

function readCustomStyles(customStyleStr: string): Styles {
  const customStyle: Styles = {};
  const cssRegexp = /(?:^|\s)([\w\-@]+):\s*([\w\s\-#]+)(?:;|$)/gm;

  let match;

  while ((match = cssRegexp.exec(customStyleStr))) {
    customStyle[match[1]] = match[2];
  }

  return customStyle;
}

export function composeStyles(el: any, data: Data, customStyleStr: string): Styles {
  let styles: Styles = {};

  if (has(data, 'style')) {
    styles = { ...styles, ...readColorStyles(data) };
  }

  if (has(data, 'margins')) {
    styles = { ...styles, ...readBoxStyles(el, data, 'margins') };
  }

  if (has(data, 'paddings')) {
    styles = { ...styles, ...readBoxStyles(el, data, 'paddings') };
  }

  if (has(data, 'font')) {
    styles = { ...styles, ...readFontStyles(el, data) };
  }

  if (has(data, 'position')) {
    const zIndex = _.get(data, 'position.z-index');

    if (isSet(zIndex)) {
      styles = { ...styles, 'z-index': zIndex };
    }
  }

  if (has(data, 'border')) {
    styles = { ...styles, ...readBorderStyles(el, data) };
  }

  styles = { ...styles, ...readTransformStyles(data?.transform as Record<string, any> | undefined) };

  if (customStyleStr) {
    styles = { ...styles, ...readCustomStyles(customStyleStr) };
  }

  return styles;
}
