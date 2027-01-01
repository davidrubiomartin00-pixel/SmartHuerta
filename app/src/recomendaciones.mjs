import { evaluarRango, perfiles } from './cultivos.mjs';

const tareas = {
  tomate: {
    crecimiento: ['Comprueba el entutorado y, si el tomate es indeterminado, revisa los brotes laterales antes de podar.'],
    produccion: ['Revisa el soporte de los racimos y retira solo hojas dañadas o en contacto con el suelo si procede.'],
  },
  cebolla: {
    crecimiento: ['Vigila las malas hierbas y evita dañar las raíces superficiales.'],
    produccion: ['Vigila el engorde del bulbo y ajusta el riego al acercarse la maduración.'],
  },
  pimiento: {
    crecimiento: ['Comprueba que los tallos tengan soporte si empiezan a inclinarse.'],
    produccion: ['Vigila el cuajado y comprueba que las ramas soportan el peso de los frutos.'],
  },
};

export function recomendar({ cultivos, modo, lecturas, estado = {} }) {
  const resultados = [];
  for (const { id, etapa } of cultivos) {
    const perfil = perfiles[id];
    if (!perfil) continue;
    const anadir = (tipo, titulo, motivo) => resultados.push({ cultivo: id, tipo, titulo, motivo });
    if (modo === 'simulacion' && estado.riego === true) {
      anadir('riego', 'Revisar el riego en la simulación', perfil.suelo);
    }
    if (modo === 'simulacion' && estado.alertaDeposito === true) {
      anadir('vigilancia', 'Comprobar el depósito simulado', 'El nivel bajo bloquea el goteo.');
    }
    if (modo === 'simulacion' && lecturas.helada) {
      anadir('vigilancia', 'Preparar protección contra helada', 'La helada simulada bloquea ventilación y goteo. Comprueba la protección térmica.');
    }
    if (Number.isFinite(lecturas.tempInterior) && evaluarRango(lecturas.tempInterior, perfil.temperatura) !== 'en-rango') {
      anadir('vigilancia', 'Vigilar la temperatura interior',
        `${perfil.temperatura.contexto} Contrasta la lectura con la hora y etapa antes de actuar.`);
    }
    if (lecturas.humedadAire >= 85) {
      anadir('vigilancia', 'Revisar si hay condensación', 'La humedad del aire es elevada; inspecciona el follaje y comprueba la ventilación.');
    }
    const revision = tareas[id]?.[etapa]?.[0];
    if (revision) {
      const poda = id === 'tomate';
      anadir(poda ? 'poda' : 'vigilancia', poda ? 'Revisar tutorado y poda' : 'Revisar el cultivo', revision);
      anadir('abono', 'Revisar el plan de abonado', 'Comprueba la fecha del último aporte y contrasta con un análisis o el plan de cultivo. No apliques abono solo por un aviso.');
    }
  }
  return resultados;
}
