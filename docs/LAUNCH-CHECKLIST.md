# Lanzamiento · consultas y WhatsApp

Actualizado el 30/11/2026. Objetivo acordado: 22/12, condicionado a las comprobaciones pendientes. Este documento sustituye el alcance anterior de registro y pagos individuales para el primer lanzamiento.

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

## Antes de activar el formulario

- [ ] Recibir titular fiscal, NIF y domicilio; revisar los textos legales definitivos. El titular ha decidido facilitarlos más adelante (30/11); la recepción sigue desactivada.
- [ ] Autorizar Cloudflare (Wrangler no tiene sesión; el enlace OAuth inicial caducó sin completar).
- [ ] Crear/identificar D1 y R2 de staging; aplicar migraciones y probar lectura/escritura persistente real.
- [ ] Configurar Cloudflare Access para /admin* y /api/admin/*, MFA/identidad autorizada, comprobar denegación con usuario ajeno.
- [ ] Configurar Turnstile para el dominio exacto y verificar el challenge real.
- [ ] Verificar dominio remitente y envío de Resend; activar cron de cinco minutos y comprobar reintento real.
- [ ] Probar copia/recuperación de D1 y retención/borrado operativo, incluidos archivos huérfanos de escrituras ambiguas.
- [ ] Activar ENABLE_CONSULTATIONS y ENABLE_DESIGN_SHARING únicamente en el Worker validado.

## Antes de publicar el dominio

- [ ] Habilitar el navegador de Work y revisar móvil/escritorio: 320, 375, 390, 430, 768, 1280 y 1440 px.
- [ ] Revisar teclado, foco, contraste, VoiceOver/TalkBack y safari iOS/Chrome Android.
- [ ] Probar visualmente los 18 colores/vistas por prenda, diseños largos, logo transparente y front/back.
- [ ] Medir Lighthouse y Core Web Vitals; no hay puntuaciones medidas en esta entrega.
- [ ] Confirmar DNS/SSL, dominio canónico y rutas de contacto. El dominio no se ha transferido ni modificado.
- [ ] Activar y verificar Search Console; enviar sitemap después de publicar.
- [ ] CI verde y Preview revisada por el titular. No promover automáticamente a producción.

## Calendario operativo

1. Semana 1: revisión visual de esta Preview y conexión del staging con datos sintéticos.
2. Semana 2: pruebas de contacto, correo, seguridad administrativa, recuperación y dispositivos reales.
3. Semana 3: revisión comercial/legal, DNS, SEO y validación final de la maqueta.
4. 22/12: decisión de publicar solo con todos los bloqueantes cerrados. Si no, mantener Preview y contacto manual.

Fuera del primer lanzamiento: cobros Redsys/Bizum, participantes, exportación de producción, CRM nuevo y publicaciones en Instagram. El código histórico permanece detrás de ENABLE_GROUP_ORDERS=false.
