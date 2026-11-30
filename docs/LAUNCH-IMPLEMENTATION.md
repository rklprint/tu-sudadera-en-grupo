# Implementación y operación · 30/11/2026

## Alcance

Se continúa el repositorio rklprint/tu-sudadera-en-grupo en audit/production-foundation, sin duplicar Sites ni cambiar la arquitectura de hosting. Vercel sirve una Preview de Next.js; el runtime persistente previsto es el Worker Cloudflare/Vinext con D1 y R2.

El proceso público es: elegir una idea, consultar con TSG, revisar presupuesto y maqueta, acordar pago y producción. No se publican pagos ni registro individual automáticos. Se mantienen tarifas, inclusiones y fotografías del titular; no se añaden reseñas o pedidos ficticios.

## Diseño y datos

DesignDraft v2 conserva producto, color, tinta, composición, nombre, año, nombres, detalle frontal, logo y extras. Las configuraciones y snapshots anteriores no se reescriben. Los enlaces antiguos se interpretan como referencias cuando contienen sus campos de diseño; conservan colores de tinta y banderas.

El motor distribuye nombres completos dentro de X/10/27, sin cortar un listado. Si no cabe de forma legible conserva el texto íntegro, muestra la silueta y avisa de revisión en maqueta. Las ilustraciones aportadas siguen siendo referencias originales, sin convertirlas automáticamente en SVG editable.

El logo se prepara localmente como raster acotado; el servidor valida tipo, firma, dimensiones y límites antes de almacenarlo de forma privada. SVG/PDF/AI no se aceptan como logos de esta versión. No existe URL pública del archivo de una consulta. Las copias compartidas sí incluyen el logo/nombres seleccionados y requieren aceptación explícita antes de crear el enlace.

## Recepción

POST /api/consultas requiere nombre, un email o teléfono, aceptación de privacidad, origen válido y Turnstile con action/hostname exactos. Cantidad y diseño son opcionales. Una transacción D1 guarda la consulta y su notificación pendiente; solo entonces responde received=true y una referencia.

La clave idempotente y el hash del contenido permiten reenviar tras perder conexión sin duplicar. Un reenvío con datos distintos devuelve conflicto. R2 no comparte transacción con D1: ante un resultado ambiguo de D1 se conserva el archivo para no romper una consulta posiblemente guardada. Puede quedar un archivo huérfano; debe revisarse en la rutina de conservación, no borrarse basándose solo en un error de red.

El cron toma una concesión de dos minutos por aviso, reintenta con backoff y usa la misma Idempotency-Key de Resend. Ocho fallos o una antigüedad de primer intento de 23 h marcan fallo visible. No se garantiza entrega del email al mostrar el recibo de consulta. La implementación respeta la ventana de deduplicación de 24 h documentada por [Resend](https://resend.com/docs/dashboard/emails/idempotency-keys).

Las copias /d/token son snapshots de diseño y catálogo: no cambian si después cambia el catálogo. Acceso limitado a siete días, revocación mediante clave distinta almacenada solo en el navegador creador y hash en D1. Respuestas no-store/noindex/no-referrer. El cron elimina registros caducados o revocados y contadores expirados.

## Acceso administrativo

Configurar una aplicación Cloudflare Access que cubra tanto /admin* como /api/admin/*. El Worker verifica el JWT firmado contra las claves públicas oficiales y compara el email con ADMIN_EMAIL. Las cabeceras de email sin JWT no autorizan. TRUST_OPENAI_IDENTITY_HEADERS queda false fuera del hosting histórico de Sites.

La bandeja muestra contacto, información del grupo, todos los nombres, maqueta congelada, precio guardado y estado del aviso. El cambio de estado se autentica en servidor. No se ha verificado todavía la política real de Cloudflare ni MFA: requiere conexión de la cuenta.

## Despliegue Cloudflare

1. Completar autorización oficial de Wrangler desde la cuenta del titular, sin copiar claves en el chat.
2. Crear/identificar recursos exclusivos de staging, manteniendo buckets privados.
3. Copiar wrangler.staging.example.jsonc a wrangler.staging.local.json (ignorado por Git). Sustituir IDs, origen, audiencia Access, email administrador y datos legales reales; mantener flags false durante la configuración.
4. Compilar con npm run build. La configuración apunta a dist/server/index.js y dist/client, no al TS sin compilar. No desplegar el wrangler generado con los IDs ficticios de Sites.
5. Aplicar explícitamente drizzle/0000…0012 en D1 mediante wrangler d1 migrations apply --remote con la configuración de staging. Las peticiones no ejecutan DDL.
6. Configurar TURNSTILE_SECRET_KEY y RESEND_API_KEY como secretos del Worker; validar Turnstile, remitente y destinatario.
7. Activar las dos flags de consulta/compartir, desplegar y probar el circuito completo con datos sintéticos. ENABLE_GROUP_ORDERS permanece false.
8. Comprobar cron, correo, revocación y denegación administrativa; validar restauración antes de copiar esta configuración a producción.

La migración 0012 añade cuatro tablas. El historial usa migraciones SQL manuales a partir de 0010; no regenerar migraciones desde un snapshot Drizzle anterior sin reconciliar primero el esquema. db/schema.ts documenta las tablas nuevas.

## Privacidad y medición

Sentry no captura request URL, cuerpo, cabeceras, cookies, usuario, breadcrumbs ni contexto extra; trazas y replay permanecen desactivados. PostHog solo captura eventos explícitos y elimina URLs/referrers/rutas, sin persistencia ni autocaptura. Las claves de ambos servicios siguen sin activar en Preview. La revisión legal final y los acuerdos de proveedores permanecen pendientes; derechos contrastados con [AEPD](https://www.aepd.es/derechos-y-deberes/conoce-tus-derechos).

La actualización a Sentry 11 configura explícitamente las categorías de dataCollection, bloquea logs/métricas y conserva el saneamiento de errores, según su [guía de migración](https://docs.sentry.io/platforms/javascript/guides/nextjs/migration/v10-to-v11/). No depende de sus valores por defecto.

## Comprobaciones de implementación

En una copia aislada con el package-lock actualizado: TypeScript y ESLint pasan; 52 pruebas unitarias y 20 de rutas/flujo compilado pasan. Compilan tanto Next.js 16.4.6 para Vercel como Vinext/Cloudflare. Las pruebas usan SQLite local y proveedores simulados: no acreditan entrega real de correo ni acceso al Cloudflare del titular.

Los estilos históricos se cargan únicamente al abrir las pantallas antiguas. El CSS principal de la compilación Vinext queda en 17,44 kB (4,31 kB gzip), frente a 230,9 kB antes de separarlos; esto es una medida de artefacto, no una puntuación Lighthouse ni un Core Web Vital medido.

La instalación local de node_modules es un enlace a otro proyecto y no se ha modificado; las versiones nuevas se comprobaron con una instalación independiente. En un checkout nuevo, usar npm ci con el lock del repositorio. No ejecutar una limpieza recursiva sobre el enlace compartido.

El 30/11 se revisó en navegador el recorrido móvil de un grupo de 25 personas, desde el color y la lista de nombres hasta el resumen de 26 € por sudadera. La ampliación permite examinar la impresión y volver a la prenda completa. GitHub Actions conserva las capturas y los informes Lighthouse de cada revisión. Los datos fiscales siguen pendientes por decisión del titular. Mientras tanto, el presupuesto ofrece contacto directo por WhatsApp o correo.

## Referencia competitiva

Se consultó la selección guiada de prenda, diseño, tinta, manga y cantidad de Sudaderas para Colegios. La escala de la espalda toma como referencia la proporción visible entre la impresión y el torso. Las fotografías, tarifas y plantillas del personalizador corresponden a TSG. [Personalizador de referencia](https://sudaderasparacolegios.com/crea-tu-sudadera)
