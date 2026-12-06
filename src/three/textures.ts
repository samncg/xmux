import * as THREE from 'three';

function canvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** One tile = 4 m wide × one storey high: cream wall with a window and a sill band. */
export function windowTexture(wall = '#efe5d3', glass = '#5f7480') {
  const t = canvas(64, 64, (g) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(120, 90, 60, 0.18)';
    g.fillRect(0, 50, 64, 4); // floor band
    g.fillStyle = glass;
    g.fillRect(14, 14, 36, 28);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(14, 14, 36, 5);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(12, 42, 40, 3); // sill
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 4, 1 / 3.7);
  return t;
}

/** Night: black walls, randomly lit warm windows. */
export function windowLightsTexture() {
  const t = canvas(256, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const r = Math.random();
        if (r < 0.45) continue;
        g.fillStyle = r > 0.85 ? '#ffd9a0' : r > 0.65 ? '#ffc070' : '#d89048';
        g.fillRect(x * 64 + 14, y * 64 + 14, 36, 28);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 16, 1 / 14.8);
  return t;
}

/** Hazard stripes for construction zones. */
export function hazardTexture() {
  const t = canvas(64, 64, (g) => {
    g.fillStyle = '#f2b233';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#2a2116';
    for (let i = -64; i < 128; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 16, 0);
      g.lineTo(i + 16 + 64, 64);
      g.lineTo(i + 64, 64);
      g.closePath();
      g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 6, 1 / 6);
  return t;
}

/** Soft round puff for intro clouds. */
export function puffTexture() {
  return canvas(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,0.95)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.55)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
}

/** Lawn stripes for the football field. */
export function fieldTexture() {
  const t = canvas(64, 64, (g) => {
    g.fillStyle = '#6aa457';
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#76b062';
    g.fillRect(0, 0, 64, 32);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 12, 1 / 12);
  return t;
}
