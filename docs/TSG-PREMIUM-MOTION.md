# TSG Premium · Campaña y catálogo v2

La rama de revisión parte de `512cfc0`, que incorpora `e770fc3`. La intervención se limita a la experiencia de la tienda, Studio y sus pruebas. Los cambios no requieren migrar pedidos, sustituir tarifas, retocar precios, emitir consultas ni activar pagos.

## La primera visita

El título accesible conserva un único H1 estable. El texto gráfico avanza junto a la prenda. Un temporizador da paso a la siguiente escena tras dos segundos iniciales y después de 3,2 segundos por escena. Se espera a que se hayan decodificado las fotos de la siguiente composición. Pausar, elegir una escena, girar una prenda o seleccionar un color interrumpe el ciclo. El lector puede reanudarlo. El carrusel se suspende fuera de pantalla y en pestañas ocultas. La preferencia de movimiento reducido deja el control en manos del visitante.

| Escena | Variante | Propuesta en Studio |
|---|---|---|
| Clase | Azul marino | 27 |
| Graduación | Granate | X |
| Viaje | Azul cielo | Coordenadas de pecho y 27 en la espalda |
| Peña | Verde botella | Torredonjimeno |
| Equipo | Negro | 10 |
| Amigos | Rosa | Los colegas del pueblo |
| Grupo | Verde oliva | X |

Los adornos editoriales pertenecen a la portada. Las propuestas usan los diseños activos. Los nombres de demostración no se copian al pedido. La animación nunca escribe en el borrador. Si ya hay datos personales o tinta elegida, la portada permite continuar con el original o probar una copia. El selector mantiene las claves históricas, incluido el nombre interno Gris.

La cinta utiliza dos copias y una única secuencia navegable. El hilo de la conversación se desplaza con la página, muestra las cuatro etapas sin animación cuando el espacio es escaso y permite saltar a la galería. El ejemplo de 35 personas usa el cálculo del catálogo y respeta cantidades elegidas. Embla se conserva en la galería. CSS, IntersectionObserver, matchMedia y requestAnimationFrame cubren el resto del movimiento. No hace falta otro motor de animación.

## Procedencia y color

Los cuatro originales de TSG se identifican por ruta y SHA-256 en [el manifiesto](product-photography-v2.json). A partir de cada cara se creó una matriz transparente con retoque generativo asistido por ImageGen, seguida de registro, enmascarado y tratamiento tonal por código. No son fotografías oficiales del fabricante. Las matrices recibidas miden 1254 × 1254 px. Los PNG de producción se remuestrean a 2000 × 2000 px. La resolución de salida no aporta nuevos detalles ópticos. La etiqueta de la camiseta conserva la marca del original y prescinde de la línea de colección de aquella imagen. Los archivos generativos intermedios se conservan para reproducir el tratamiento, fuera de la tienda.

El lazo forma parte de una misma matriz en los nueve frontales. El registro ajusta la prenda a 1780 px de altura visible, con ancho nominal de 1750 px en sudadera y 1656 px en camiseta. El programa separa máscara, luces de baja frecuencia y relieve del punto. Modula sombras y reflejos en torno a un tono medio sRGB con realce local en el lazo. Cada muestra de selector se calcula en el torso del PNG frontal, x850–1149 e y860–1099. Los valores hexadecimales del manifiesto son muestras de trabajo para pantalla.

| Nombre de TSG | 18500 · confirmado por TSG | 2000 · candidato por verificar |
|---|---|---|
| Granate | Garnet 219 | Maroon 083 |
| Azul cielo | Light Blue 069 | Light Blue 069 |
| Rosa | Light Pink 020 | Light Pink 020 |
| Azul petróleo | Indigo Blue 080 | Indigo Blue 080 |
| Azul marino | Navy 032 | Navy 032 |
| Gris oscuro | Charcoal 042 | Charcoal 042 |
| Verde oliva | Military Green 106 | Military Green 106 |
| Verde botella | Forest Green 033 | Forest Green 033 |
| Negro | Black 036 | Black 036 |

Los tonos de ambos modelos requieren comparar una muestra física bajo iluminación neutra con una carta de referencia. Para el 2000 se ha combinado el color de trabajo con la muestra digital anterior de la camiseta, de forma independiente. La disponibilidad de cada combinación de talla y color queda pendiente de confirmación por el proveedor.

Fuentes de contraste digital y de construcción de la prenda

- [Gildan Europa, páginas 6](https://online.flippingbook.com/view/137657560/6/), [7](https://online.flippingbook.com/view/137657560/7/) y [8](https://online.flippingbook.com/view/137657560/8/).
- [Ficha de la 18500](https://www.t-shirtsdirect.co.uk/uploads/cms/18500.pdf) y [ficha de la 2000](https://www.pencarrie.com/catalogue/products/GD02/specsheet).
- [Guía digital del distribuidor ShirtSpace](https://www.shirtspace.com/gildan-color-guide). Referencia secundaria para pantalla.

## Reproducción del catálogo

1. Desde esta revisión, con Node 22.13 o superior y las dependencias de desarrollo instaladas, extraer la carpeta `masters` del archivo de maestros dentro de `outputs/motion`. Se puede indicar otra ubicación mediante `TSG_MASTER_DIR`. Las placas intermedias no se sirven desde la web.
2. Ejecutar `npm run photos:build -- --pilot` y `npm run photos:check -- --pilot`. Revisar los seis pilotos, las sombras de las mangas y la legibilidad del nudo. Los originales permanecen en sus rutas.
3. Ejecutar `npm run photos:build` y `npm run photos:check`. Sharp 0.35.5 se declara directamente como dependencia de desarrollo para fijar la versión disponible en el proyecto. El proceso genera PNG con perfil sRGB, capas en escala de grises, cuatro WebP por vista, muestras y manifiesto. En la web se usa 320 px en miniatura, 800 o 1200 px en visualización normal y 2000 px al ampliar.
4. El control coteja hashes, dimensiones y alfa decodificado completo por modelo, cara y tamaño. Calcula ΔE00 con iluminante D65 en cinco parches del torso comparando la mediana de cada canal entre cada PNG y sus cuatro derivados. El umbral es 2. La medición solo compara archivos digitales.
5. Para añadir un color hay que confirmar su identidad en el catálogo, añadir la referencia y el punto medio de trabajo a la paleta del script y actualizar los recuentos esperados y las pruebas. Conservar los identificadores existentes. Si cambia una matriz, volver a medir sus bordes y [las guías de personalización](STUDIO-CALIBRATION-V2.md).
6. Conservar los nuevos maestros y los antiguos junto al manifiesto. Si se publican en el futuro cambios de contenido en los archivos de la versión 2, usar un nuevo directorio versionado para no mezclar cachés.

## Validación y recuperación

Las pruebas de navegador de `tests/browser` están orientadas a un servidor compilado de staging en 127.0.0.1, puerto 4173. Las que usan WebKit requieren `QA_TLS_DIR` con certificado y clave locales de prueba y Playwright. `QA_TOOLS` apunta al directorio de dependencias de Lighthouse y axe-core. Las pruebas de navegador se guardan bajo `outputs/motion`. Solo se usan datos sintéticos, peticiones locales o servicios simulados en las pruebas que ejercitan operaciones de escritura.

Para revisar la versión anterior se puede abrir su Preview o crear otro directorio de trabajo con `git worktree add --detach ../tsg-512cfc0 512cfc0`. La vuelta al estado anterior no requiere cambios de base de datos. No promover la revisión a producción sin autorización. Los pedidos históricos, las rutas antiguas y los pares de fotos administrados que no coinciden con las parejas de referencia se mantienen intactos.
