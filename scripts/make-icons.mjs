// Renders the XMUX mark (swallow-tail roof over two eaves lines) into the source
// images @capacitor/assets turns into Android launcher icons and splash screens.
import sharp from 'sharp';

const ROOF = 'M2 22 Q20 18 36 4 Q52 18 70 22 L66 25 Q50 22 36 11 Q22 22 6 25 Z';
const mark = (ink, accent) => `
  <g transform="translate(0 16)">
    <path d="${ROOF}" fill="${accent}"/>
    <rect x="14" y="28" width="44" height="3.2" rx="1.6" fill="${ink}"/>
    <rect x="20" y="34" width="32" height="3.2" rx="1.6" fill="${ink}"/>
  </g>`;
// scale: share of the canvas the 72-unit mark spans
const svg = (size, bg, ink, accent, scale) => {
  const s = (size * scale) / 72, off = (size - 72 * s) / 2;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    ${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}
    <g transform="translate(${off} ${off}) scale(${s})">${mark(ink, accent)}</g></svg>`);
};
const out = (buf, file) => sharp(buf).png().toFile(`assets/${file}`);

const INK = '#111113', ACCENT = '#b4532f';
await out(svg(1024, '#ffffff', INK, ACCENT, 0.62), 'icon-only.png');
await out(svg(1024, null, INK, ACCENT, 0.42), 'icon-foreground.png'); // adaptive icon safe zone
await out(svg(1024, '#ffffff', INK, ACCENT, 0), 'icon-background.png');
await out(svg(2732, '#ffffff', INK, ACCENT, 0.16), 'splash.png');
await out(svg(2732, '#0e0e10', '#f4f4f5', '#dd7b56', 0.16), 'splash-dark.png');
console.log('assets written');
