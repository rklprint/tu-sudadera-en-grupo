# Lanzamiento · consultas y WhatsApp

Actualizado el 10/12/2026. La fecha objetivo para publicar el formulario y WhatsApp en el dominio de la marca es el 28 de diciembre, tras la revisión de la Preview y las pruebas de recepción en el entorno privado.

## Implementado

- [x] Portada y páginas de públicos con el mismo sistema visual y proceso comercial.
- [x] Personalizador independiente, cinco pasos y dos prendas; nueve parejas de color por prenda conservadas.
- [x] Composiciones X, 10 y 27 con nombres/año; ilustraciones originales de referencia.
- [x] Texto y logo frontal pequeño; banderas y suplementos; tarifas aprobadas y overrides del catálogo.
- [x] Borrador local 30 días y copia compartida de solo lectura 7 días, con revocación.
- [x] Consulta mínima, cantidad opcional, recepción persistente e idempotencia.
- [x] Bandeja privada, logo privado, estado comercial, snapshot de prenda y tarifas.
- [x] Notificaciones con reintentos, exclusión mutua y clave estable; límite antes de 24 h para evitar reenvíos tras perder la deduplicación del proveedor.
- [x] JWT de Cloudflare Access validado con firma, issuer, audience y expiración; denegación por defecto.
- [x] Pagos y registro individual desactivados por defecto. Históricos conservados y cubiertos por tests explícitos.
- [x] Metadatos, páginas SSR, sitemap, noindex privado y tarjeta social horizontal.
- [x] Comparativa de precios por cantidad en `/precios`, calculada a partir del mismo catálogo que el personalizador.
- [x] Acceso desde las fichas y la galería al editor con la prenda, el color y la plantilla seleccionados.

## Antes de activar el formulario

- [ ] Recibir titular fiscal, NIF y domicilio; revisar los textos legales definitivos. El titular ha decidido facilitarlos más adelante (30/11); la recepción sigue desactivada.
- [ ] Autorizar la cuenta de Cloudflare para staging. El 30/11 Wrangler indicó que no había sesión y expiró la verificación de dispositivo.
- [ ] Crear/identificar D1 y R2 de staging; aplicar migraciones y probar lectura/escritura persistente real.
- [ ] Configurar Cloudflare Access para /admin* y /api/admin/*, MFA/identidad autorizada, comprobar denegación con usuario ajeno.
- [ ] Configurar Turnstile para el dominio exacto y verificar el challenge real.
- [ ] Verificar dominio remitente y envío de Resend; activar cron de cinco minutos y comprobar reintento real.
- [x] Ensayar copia y restauración con Wrangler local. Tras las 13 migraciones se verificaron 20 tablas, la relación consulta-aviso y los bytes del logo de prueba en R2. El empaquetado de staging pasa `wrangler deploy --dry-run`.
- [ ] Repetir en los recursos remotos la prueba de recuperación y comprobar retención y borrado operativo, incluidos archivos huérfanos de escrituras ambiguas.
- [ ] Activar ENABLE_CONSULTATIONS y ENABLE_DESIGN_SHARING únicamente en el Worker validado.

## Antes de publicar el dominio

- [x] Poner en CI la revisión de 320, 375, 390, 430, 768, 1280 y 1440 px en Chromium y WebKit. La ejecución «Revisión de lanzamiento» de cada revisión conserva capturas, anchos y mediciones.
- [x] Probar en Chromium las 36 combinaciones de prenda, color y cara, la carga de originales al ampliar, el logo transparente, el cierre por teclado y la vuelta del foco. Revisar en navegador una configuración de grupo hasta el precio y el contacto.
- [ ] Completar la revisión en dispositivos físicos con VoiceOver/Safari en iPhone y TalkBack/Chrome en Android.
- [x] Medir la portada y el editor con Lighthouse móvil en CI. Contrastar las mediciones de laboratorio con tráfico real tras publicar.
- [ ] Decidir el cambio de dominio. El 30/11 el dominio canónico respondió por HTTPS con HTTP 200 desde Hostinger Horizons. Validar rutas y certificados en el destino antes del cambio.
- [ ] Activar y verificar Search Console; enviar sitemap después de publicar.
- [ ] CI verde y Preview revisada por el titular. No promover automáticamente a producción.

## Calendario operativo

1. **10–15 de diciembre.** Revisar la Preview en móvil y escritorio. Desde el selector, seguir un pedido de 31 camisetas a 9,50 € por unidad, cambiar el color, revisar ambas caras y comprobar los 294,50 € con IVA antes de extras.
2. **16–21 de diciembre.** Incorporar los datos fiscales del titular y conectar el entorno privado de Cloudflare, el dominio y el remitente autorizado. Aplicar las migraciones a D1 y enlazar R2, Turnstile, Access y Resend según [la guía de despliegue de consultas](./LAUNCH-IMPLEMENTATION.md#despliegue-cloudflare).
3. **Antes del 28 de diciembre.** Enviar una consulta de prueba con un logo y un destinatario de prueba autorizado. Comprobar la referencia tras dos pulsaciones, el registro y el logo en la bandeja privada, el reintento del aviso y la alternativa de WhatsApp cuando falla el envío. Revisar la navegación en iPhone y Android. Anotar los resultados y el destino DNS anterior.
4. **28 de diciembre.** Tras la revisión del titular y las pruebas remotas satisfactorias, conectar el dominio, verificar HTTPS, el formulario y WhatsApp, y comprobar la canónica, robots y sitemap en producción. Conservar el destino DNS anterior para poder restaurarlo.
5. **29–30 de diciembre.** Comprobar las primeras entregas de correo y Search Console. Si el día 28 siguen pendientes pruebas de recepción, usar estos días para completarlas antes de publicar.

Fuera del primer lanzamiento: cobros Redsys/Bizum, participantes, exportación de producción, CRM nuevo y publicaciones en Instagram. El código histórico permanece detrás de ENABLE_GROUP_ORDERS=false.
