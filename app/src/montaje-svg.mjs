// Esquema SVG del montaje sobre protoboards de 400 puntos (30 columnas, filas a–j, rieles arriba y abajo).
// Cada pieza y cada cable van en un grupo <g data-capa> para que la guía paso a paso los muestre o resalte.
import { agujero, coloresCable, montajes, pinesEsp32 } from './montaje.mjs';

const P = 22;                    // paso entre agujeros (px)
const ANCHO_PLACA = 80 + 29 * P; // margen + 30 columnas
const ALTO_PLACA = 362;
const Y_FILA = { a: 76, b: 98, c: 120, d: 142, e: 164, f: 200, g: 222, h: 244, i: 266, j: 288 };
const Y_RIEL = { sup: { '+': 22, '-': 44 }, inf: { '-': 320, '+': 342 } };
const columnaRiel = k => 2 + (k - 1) + Math.floor((k - 1) / 5);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rect = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
const texto = (x, y, t, fill = '#eaf3ee', size = 13, extra = '') =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" ${extra}>${esc(t)}</text>`;
const circulo = (x, y, r, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const grupo = (capa, contenido) => `<g id="${capa}" data-capa="${capa}">${contenido}</g>`;

// Texto de un extremo para el usuario: sin el prefijo de placa cuando solo hay una.
export function etiquetaExtremo(id, montaje) {
  return montaje.placas.length > 1 ? id : id.replace(/^A\./, '');
}

function placa(nombre, bx, by, puntos, conNombre) {
  const x = c => bx + 40 + (c - 1) * P;
  let s = rect(bx, by, ANCHO_PLACA, ALTO_PLACA, '#eef0e6', 10, 'stroke="#c9cdbd"')
    + rect(bx + 6, by + 181, ANCHO_PLACA - 12, 10, '#cfd5c6', 3);
  for (const [lado, filas] of Object.entries(Y_RIEL)) {
    for (const [signo, y] of Object.entries(filas)) {
      const color = signo === '+' ? '#d0433f' : '#2d63b0';
      const yl = y + (lado === 'sup' ? (signo === '+' ? -9 : 9) : (signo === '+' ? 9 : -9));
      s += rect(bx + 30, by + yl - 1, ANCHO_PLACA - 60, 2, color)
        + texto(bx + 12, by + y + 5, signo === '+' ? '+' : '−', color, 15, 'font-weight="700"');
      for (let k = 1; k <= 25; k++) {
        const cx = x(columnaRiel(k));
        if (lado === 'sup') puntos.set(`${nombre}.${signo}${k}`, [cx, by + y]);
        s += rect(cx - 4, by + y - 4, 8, 8, '#33423c', 2);
      }
    }
  }
  for (const [fila, y] of Object.entries(Y_FILA)) {
    s += texto(bx + 14, by + y + 4, fila, '#4c6158', 12) + texto(bx + ANCHO_PLACA - 24, by + y + 4, fila, '#4c6158', 12);
    for (let c = 1; c <= 30; c++) {
      puntos.set(`${nombre}.${fila}${c}`, [x(c), by + y]);
      s += rect(x(c) - 4, by + y - 4, 8, 8, '#33423c', 2);
    }
  }
  for (let c = 1; c <= 30; c += c === 1 ? 4 : 5) {
    s += texto(x(c), by + 63, c, '#4c6158', 11, 'text-anchor="middle"') + texto(x(c), by + 307, c, '#4c6158', 11, 'text-anchor="middle"');
  }
  if (conNombre) s += texto(bx + ANCHO_PLACA - 8, by - 8, `Protoboard ${nombre}`, '#9fb4aa', 14, 'text-anchor="end" font-weight="600"');
  return s;
}

function moduloLateral(capa, prefijo, x, y, nombre, pines, puntos, colorCuerpo, derecha = false) {
  const alto = 46 + pines.length * 30;
  let s = rect(x, y, 150, alto, colorCuerpo, 10) + texto(x + 14, y + 27, nombre, '#f2faf2', 15, 'font-weight="700"');
  pines.forEach((pin, i) => {
    const py = y + 52 + i * 30;
    const px = derecha ? x + 140 : x + 10;
    puntos.set(`${prefijo}.${pin}`, [px, py]);
    s += circulo(px, py, 5, '#f4c767') + texto(derecha ? x + 14 : x + 24, py + 5, pin === '-' ? '−' : pin);
  });
  return grupo(capa, s);
}

function espPinchado(m, puntos) {
  const [x1] = puntos.get(`A.j${m.esp.columna}`);
  const [x2, yA] = puntos.get(`A.j${m.esp.columna + 14}`);
  const [, yB] = puntos.get(`B.a${m.esp.columna}`);
  let s = rect(x1 - 70, yA - 16, x2 - x1 + 150, yB - yA + 32, '#1f3550', 12, 'opacity=".94"')
    + rect(x1 - 82, (yA + yB) / 2 - 22, 40, 44, '#b9c2c8', 4)
    + texto(x1 - 62, (yA + yB) / 2 + 4, 'USB', '#24313a', 11, 'text-anchor="middle" font-weight="700"')
    + rect(x2 + 26, yA - 6, 48, yB - yA + 12, '#2c4a6e', 6)
    + rect(x1 + 70, (yA + yB) / 2 - 26, 130, 52, '#a6b3bd', 4)
    + texto(x1 + 135, (yA + yB) / 2 + 5, 'ESP32 DevKit V1', '#1d2a33', 13, 'text-anchor="middle" font-weight="700"');
  pinesEsp32.superior.forEach((pin, i) => {
    const [px, py] = puntos.get(`A.j${m.esp.columna + i}`);
    s += circulo(px, py, 5, '#f4c767') + texto(px, py + 20, pin, '#dce8f2', 8.5, 'text-anchor="middle"');
  });
  pinesEsp32.inferior.forEach((pin, i) => {
    const [px, py] = puntos.get(`B.a${m.esp.columna + i}`);
    s += circulo(px, py, 5, '#f4c767') + texto(px, py - 12, pin, '#dce8f2', 8.5, 'text-anchor="middle"');
  });
  return grupo('pieza-esp', s);
}

function resistencia(a, b) {
  const [ax, ay] = a, [bx, by] = b;
  const mx = (ax + bx) / 2, my = (ay + by) / 2;
  const ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
  return grupo('pieza-r1', `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#8a948f" stroke-width="3"/>`
    + `<g transform="translate(${mx} ${my}) rotate(${ang})">${rect(-17, -7, 34, 14, '#d9b98a', 6)}`
    + ['#e07b2c', '#e07b2c', '#7b4f2e', '#c19b3e'].map((c, i) => rect(-11 + i * 7, -7, 3, 14, c)).join('') + '</g>');
}

function led(an, ca) {
  const mx = (an[0] + ca[0]) / 2;
  return grupo('pieza-led', `<line x1="${an[0]}" y1="${an[1]}" x2="${mx - 4}" y2="${an[1] - 16}" stroke="#8a948f" stroke-width="2.5"/>`
    + `<line x1="${ca[0]}" y1="${ca[1]}" x2="${mx + 4}" y2="${ca[1] - 16}" stroke="#8a948f" stroke-width="2.5"/>`
    + circulo(mx, an[1] - 22, 11, '#e2464a', 'stroke="#9b2023" stroke-width="2"')
    + texto(an[0] - 10, an[1] - 30, '+', '#b3262b', 14, 'font-weight="700"'));
}

function potenciometro(p1, p2, p3) {
  const w = p3[0] - p1[0];
  return grupo('pieza-pot', rect(p1[0] - 10, p1[1] - 34, w + 20, 30, '#2f6db0', 5)
    + [p1, p2, p3].map(p => `<line x1="${p[0]}" y1="${p[1]}" x2="${p[0]}" y2="${p[1] - 6}" stroke="#8a948f" stroke-width="3"/>`).join('')
    + circulo(p2[0], p1[1] - 19, 11, '#c3ccd0') + rect(p2[0] - 1.5, p1[1] - 29, 3, 10, '#24363a'));
}

function trazado([x1, y1], [x2, y2], i) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
  const curva = Math.min(60, 14 + d * 0.12) * (i % 2 ? 1 : -1);
  const cx = (x1 + x2) / 2 - dy / d * curva, cy = (y1 + y2) / 2 + dx / d * curva;
  return `M${x1} ${y1} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
}

export function esquemaMontaje({ montaje = 'una', guiado = false } = {}) {
  const m = montajes[montaje];
  if (!m) throw new RangeError(`Montaje desconocido: ${montaje}`);
  const puntos = new Map();
  const dos = m.placas.length > 1;
  const bx = dos ? 120 : 230;
  const ancho = bx + ANCHO_PLACA + 40 + 150 + 30;
  const altoPlacas = dos ? 2 * ALTO_PLACA + 8 : ALTO_PLACA;
  const by = 36;
  let fondo = placa('A', bx, by, puntos, dos);
  if (dos) fondo += placa('B', bx, by + ALTO_PLACA + 8, puntos, true);

  const piezas = [];
  if (dos) piezas.push(espPinchado(m, puntos));
  else {
    piezas.push(moduloLateral('pieza-esp', 'ESP32', 30, by, 'ESP32 DevKit',
      ['3V3', 'GND', 'D25', 'D34', 'D27', 'D21', 'D22'], puntos, '#1f3550', true));
  }
  const mx = bx + ANCHO_PLACA + 40;
  piezas.push(moduloLateral('pieza-dht', 'DHT', mx, by, 'DHT11', ['S', '+', '-'], puntos, '#2b6f93'));
  piezas.push(moduloLateral('pieza-oled', 'OLED', mx, by + 200, 'OLED I²C', ['GND', 'VCC', 'SCL', 'SDA'], puntos, '#22384f'));
  const pt = id => puntos.get(id);
  piezas.push(resistencia(...m.piezas.resistencia.map(pt)));
  piezas.push(led(...m.piezas.led.map(pt)));
  piezas.push(potenciometro(...m.piezas.potenciometro.map(pt)));

  const cables = [], extremos = [];
  m.cables.forEach(([color, desde, hasta], i) => {
    const a = pt(desde), b = pt(hasta);
    if (!a || !b) throw new Error(`Extremo sin posición: ${desde} → ${hasta}`);
    const d = trazado(a, b, i);
    cables.push(grupo(`cable-${i + 1}`,
      `<path d="${d}" fill="none" stroke="#0c1512" stroke-width="7.5" stroke-linecap="round" opacity=".55"/>`
      + `<path d="${d}" fill="none" stroke="${coloresCable[color]}" stroke-width="5" stroke-linecap="round"/>`
      + circulo(a[0], a[1], 4.5, coloresCable[color], 'stroke="#0c1512" stroke-width="1.5"')
      + circulo(b[0], b[1], 4.5, coloresCable[color], 'stroke="#0c1512" stroke-width="1.5"')));
    if (guiado) {
      extremos.push(`<g class="extremos" data-extremos="cable-${i + 1}">${[[a, desde], [b, hasta]].map(([[x, y], id]) =>
        circulo(x, y, 11, 'none', 'stroke="#5ff0d0" stroke-width="3"')
        + rect(x + 12, y - 30, 12 + etiquetaExtremo(id, m).length * 7.2, 20, '#0d1d19', 5, 'opacity=".9"')
        + texto(x + 18, y - 16, etiquetaExtremo(id, m), '#5ff0d0', 12, 'font-weight="700"')).join('')}</g>`);
    }
  });

  let tabla = '', alto = by + altoPlacas + 30;
  if (!guiado) {
    const filas = m.cables.map(([color, desde, hasta], i) => {
      const y = alto + 34 + i * 22;
      const agujeros = agujero(desde) && agujero(hasta);
      return rect(40, y - 12, 14, 14, coloresCable[color], 3)
        + texto(64, y, `${i + 1}. ${etiquetaExtremo(desde, m)} → ${etiquetaExtremo(hasta, m)}`, '#eaf3ee', 13)
        + texto(330, y, `${color} · ${agujeros ? 'macho–macho' : 'hembra–macho'}`, '#9fb4aa', 12)
        + texto(520, y, m.cables[i][3], '#9fb4aa', 12);
    }).join('');
    tabla = texto(40, alto + 8, `Cables (${m.cables.length}) · ${m.nombre}`, '#eaf3ee', 15, 'font-weight="700"') + filas;
    alto += 34 + m.cables.length * 22 + 10;
  }
  const anchoTotal = Math.max(ancho, guiado ? 0 : 1300);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${anchoTotal} ${alto}" font-family="Inter, system-ui, sans-serif" role="img" aria-label="Esquema de montaje SmartHuerta V1, ${esc(m.nombre)}">`
    + (guiado ? '' : rect(0, 0, anchoTotal, alto, '#101a17'))
    + fondo + piezas.join('') + cables.join('') + extremos.join('') + tabla + '</svg>';
}
