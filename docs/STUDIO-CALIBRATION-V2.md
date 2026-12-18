# Calibración de las prendas de Studio

La versión 2 parte de los archivos registrados en [el manifiesto fotográfico](product-photography-v2.json). Las posiciones se miden en porcentaje del lienzo cuadrado completo, con el origen en la esquina superior izquierda. El borde transparente forma parte del encuadre. `lib/garment-profile.ts` aplica las mismas guías al catálogo, la portada, Studio, las comparaciones y las consultas que usan estas fotografías.

## Guías

| Zona | Gildan 18500 | Gildan 2000 |
|---|---|---|
| Espalda, esquina superior izquierda | 35,75 / 34 | 35 / 24 |
| Espalda, ancho × alto máximo | 28,5 × 40 | 30 × 42 |
| Pecho, centro | 50 / 40 | 50 / 36 |
| Ancho de coordenadas | 20 | 21 |
| Ancho de texto | 19 | 20 |
| Lado de la caja del logo | 12 | 13 |
| Manga, centro de frente | 20,5 / 42 | 19,8 / 32 |
| Manga, centro de espaldas | 79,5 / 42 | 80,2 / 32 |
| Ancho de bandera | 5,7 | 5,5 |
| Ángulo de frente y de espaldas | +14° y −14° | +30° y −30° |

El nombre, la cifra o X y la promoción se ajustan dentro de la misma caja de espalda. La manga cambia de lado en pantalla al girar y mantiene la misma posición física. En la sudadera el bajo de la capucha está aproximadamente en el 29 % del lienzo. Las puntas de los cordones llegan al 32,3 % y el bolsillo empieza alrededor del 64,5 %. Incluso el logo ocupa la franja libre entre esas dos referencias.

## Escala orientativa

Para comparar proporciones se usa la talla S de [la guía de tallas](../lib/size-guides.ts). En las fotografías, el ancho del torso mide aproximadamente el 49 % del lienzo de la sudadera y el 47 % del de la camiseta. La escala estimada por punto porcentual se calcula dividiendo el ancho de la talla entre esos valores.

| Modelo | Ancho en plano | Caja de espalda estimada | Ancho máximo del pecho |
|---|---|---|---|
| 18500 | 51 cm | 29,7 × 41,6 cm | 20,8 cm |
| 2000 | 46 cm | 29,4 × 41,1 cm | 20,6 cm |

El cálculo permite contrastar visualmente los límites de A3 en espalda y A5 en pecho. La web muestra una talla ilustrativa para todo el grupo. La proporción final cambia con la talla, la posición de las costuras y el acabado. El equipo debe comprobarla en la maqueta antes de producir.

## Compatibilidad

La fotografía canónica termina en `-2000.webp`. El resumen usa 320 px, la vista habitual 800 px y las pantallas de 1024 px en adelante 1200 px. La ampliación solicita 2000 px. Si falla un derivado, se intenta otra resolución de la misma variante y cara.

Solo se actualizan las parejas reconocidas de la colección pública cuando coinciden modelo, variante y ambas rutas. La administración mantiene sus archivos. Las propuestas históricas conservan las fotos y coordenadas de su versión guardada. Las rutas de `definitive` y los pares numerados siguen disponibles. En las fotos antiguas de sudadera de `definitive`, los centros de manga vigentes son 27 / 49 y 73 / 49.

El identificador interno de Gris oscuro en la sudadera sigue siendo `gris` y el nombre persistido sigue siendo `Gris`. Las muestras digitales proceden de `lib/product-swatches-v2.json`. La confirmación del tono físico requiere contrastar con tejido real.

## Comprobación reproducible

1. Ejecuta las pruebas de `tests/garment-profile.test.ts`, `tests/product-assets.test.ts`, `tests/sleeve-preview.test.ts` y `tests/design-session.test.ts` con el resto de la batería de pruebas unitarias.
2. Con la compilación local iniciada y `QA_TLS_DIR` apuntando a la carpeta de certificados de prueba, ejecuta `node tests/browser/print-matrix.mjs http://127.0.0.1:4173`. El entorno debe disponer de Playwright con Chrome y WebKit.
3. Revisa los mosaicos y los JSON de `outputs/motion/estampados/`. La matriz combina ambos modelos, nueve tonos y seis diseños. La prueba de nombres compara cada línea con las entradas originales y comprueba la maqueta vacía con nombres de ejemplo. Las ráfagas fuerzan respuestas fuera de orden en las dos caras de cada modelo.
