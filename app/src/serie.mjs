function valida(m) {
  const numero = (v, min, max) => v === null || (Number.isFinite(v) && v >= min && v <= max);
  return m?.protocolo === 'smarthuerta' && m.version === 1 &&
    numero(m.tempInterior, -50, 80) && numero(m.humedadAire, 0, 100) &&
    numero(m.sueloSimulado, 0, 100) && typeof m.solicitudRiego === 'boolean';
}

export function crearDecodificadorSerie(recibir) {
  let linea = '', descartando = false;
  return { agregar(texto) {
    const segmentos = texto.split('\n');
    segmentos.forEach((s, i) => {
      if (!descartando && linea.length + s.length <= 2048) linea += s;
      else { linea = ''; descartando = true; }
      if (i === segmentos.length - 1) return;
      if (!descartando && linea.trimStart().startsWith('{')) {
        let muestra;
        try { muestra = JSON.parse(linea); } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
        if (valida(muestra)) recibir(muestra);
      }
      linea = '';
      descartando = false;
    });
  } };
}

export function muestraVigente(muestra, recibida, ahora = Date.now()) {
  return ahora - recibida < 8000 ? muestra : null;
}
