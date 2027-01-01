import unittest

from asesor import asesorar


class PruebasAsesor(unittest.TestCase):
    def test_desactivado_sin_modelo(self):
        with self.assertRaisesRegex(ValueError, "desactivado"):
            asesorar({}, None)

    def test_modelo_recibe_solo_contexto_y_avisos(self):
        def responder(modelo, mensajes):
            self.assertEqual(modelo, "local")
            self.assertNotIn("clave_privada", str(mensajes))
            self.assertIn("Vigilar ventilación", str(mensajes))
            return "Resumen"

        self.assertEqual(asesorar({"contexto": {"modo": "simulacion", "clave_privada": "no"},
                                   "recomendaciones": [{"titulo": "Vigilar ventilación"}]}, "local", responder), "Resumen")
