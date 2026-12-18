# Mockups de sudadera

La [colección v2 y su procedimiento](TSG-PREMIUM-MOTION.md) se aplican al catálogo público de referencia. Las [guías actuales de impresión](STUDIO-CALIBRATION-V2.md) corresponden al nuevo lienzo cuadrado.

## Registro histórico de la serie original

Los 18 WebP aportados por el titular (1139 × 1381) son la fuente del zoom. `hoodie-assets-provenance.json` conserva nombres y SHA-256. La portada, las fichas y el lienzo normal hasta 900 px utilizan copias WebP ligeras en `storefront` con el mismo encuadre. Al ampliar, el personalizador carga el original de esa vista y color. Cada color tiene frontal con lazo y espalda propios. El identificador `gris` corresponde a `gris-oscuro`.

El catálogo actualiza únicamente las rutas antiguas conocidas de Gildan 18500. Conserva nombres, valores de identidad, tarifas y configuraciones guardadas. Las muestras visuales del selector se obtienen del color medio del torso frontal (rectángulo x450/y630, 240 × 180); no cambian los valores usados para identificar la variante. Las fotografías administradas personalizadas y las camisetas mantienen su comportamiento.

La imagen completa se contiene en un lienzo cuadrado, sin estirar ni recortar. Los diseños predeterminados de espalda ocupan x36/y43, ancho28/alto34 % del lienzo, bajo la capucha; el nombre superior ampliado sigue intacto. Referencia visual: https://sudaderasparacolegios.com/crea-tu-sudadera (consultada el 18-09-2026). La comparación es proporcional, no una medición física de su impresión. El texto delantero se centra en y47 % y se reduce al 50 % en ambos ejes. Manga frontal x25/y49, trasera x75/y49, ancho4.5 %; misma manga física al girar.

Validación: 52 pruebas unitarias, 11 de integración/HTML, TypeScript, ESLint y build Vinext. Revisión de las 18 vistas en navegador, nombre y coordenadas delanteras a escala0.5, montaje de espalda en escritorio y a390px, sin desbordamiento horizontal. Configuración de25 sudaderas, nombreLAURA y diseño27 conservados al abrir presupuesto. Sin solicitudes ni pedidos reales.
