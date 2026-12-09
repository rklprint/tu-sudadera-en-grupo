# Lanzamiento · consultas y WhatsApp

Actualizado el 09/12/2026. El objetivo acordado es el 22/12, condicionado a las comprobaciones pendientes. Este documento sustituye el alcance anterior de registro y pagos individuales para el primer lanzamiento.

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

1. Semana 1: revisión visual de esta Preview y conexión del staging con datos sintéticos.
2. Semana 2: pruebas de contacto, correo, seguridad administrativa, recuperación y dispositivos reales.
3. Semana 3: revisión comercial/legal, DNS, SEO y validación final de la maqueta.
4. 22/12: decisión de publicar solo con todos los bloqueantes cerrados. Si no, mantener Preview y contacto manual.

Fuera del primer lanzamiento: cobros Redsys/Bizum, participantes, exportación de producción, CRM nuevo y publicaciones en Instagram. El código histórico permanece detrás de ENABLE_GROUP_ORDERS=false.
