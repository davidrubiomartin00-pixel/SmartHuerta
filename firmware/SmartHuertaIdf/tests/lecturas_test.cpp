#include "../main/lecturas.h"
#include "../../SmartHuertaV1/logica_riego.h"

constexpr auto normal = maqueta::decodificarDht11({60, 3, 22, 4, 89});
static_assert(normal.ok && normal.humedad > 60.29f && normal.humedad < 60.31f);
static_assert(normal.temperatura > 22.39f && normal.temperatura < 22.41f);
static_assert(!maqueta::decodificarDht11({60, 3, 22, 4, 88}).ok);
static_assert(!maqueta::decodificarDht11({101, 0, 22, 0, 123}).ok);
static_assert(!maqueta::decodificarDht11({60, 10, 22, 0, 92}).ok);
static_assert(!maqueta::decodificarDht11({0, 0, 0, 0, 0}).ok);
static_assert(maqueta::decodificarDht11({60, 0, 3, 0x84, 195}).temperatura < -3.39f);

static_assert(riego::evaluar({true, 22, 60, 34}, false).led);
static_assert(!riego::evaluar({true, 22, 60, 35}, false).led);
static_assert(riego::evaluar({true, 22, 60, 44}, true).led);
static_assert(!riego::evaluar({true, 22, 60, 45}, true).led);
static_assert(riego::evaluar({true, 30, 60, 40}, false).led);
static_assert(!riego::evaluar({true, 5, 60, 0}, true).led);
static_assert(!riego::evaluar({normal.ok, normal.temperatura, normal.humedad, 50}, false).led);
static_assert(!riego::evaluar({false, 22, 60, 0}, true).led);
