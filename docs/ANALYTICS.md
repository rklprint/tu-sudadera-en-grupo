# Medición del lanzamiento

El proyecto europeo «Tu Sudadera en Grupo» cuenta con un [panel privado de visitas, diseños y consultas](https://eu.posthog.com/project/249425/dashboard/1163565). La instrumentación se habilita en cada compilación mediante `NEXT_PUBLIC_POSTHOG_KEY`. En la entrega del 30/11/2026 el proyecto aún no había recibido eventos. Una vista previa usa el simulador de red de pruebas para comprobar el recorrido sin sumar tráfico a las cifras del negocio.

## Qué cuenta el panel

| Acción | Evento | Interpretación |
| --- | --- | --- |
| Entrar por una página pública | `site_visit` | Una vez por documento abierto. Incluye accesos directos al editor, a la galería y a las páginas de público. |
| Abrir el editor | `personalizador_started` | Inicio de la configuración. `personalizador_step` indica el paso visitado. |
| Pasar el diseño a la consulta | `personalizador_completed` | El diseño está preparado para consultar al equipo. |
| Abrir la consulta | `presupuesto_started` | Cuenta también cuando el contacto disponible es WhatsApp. |
| Abrir WhatsApp con TSG | `contact_whatsapp_clicked` | Cuenta el clic en el número comercial. El usuario todavía puede cerrar WhatsApp antes de enviar el mensaje. |
| Mostrar confirmación del formulario | `presupuesto_submitted` | El navegador ha recibido la referencia de la consulta. Es el último paso del embudo del formulario. |
| Registrar una consulta en el servidor | `presupuesto_recorded` | Alta persistida. En el formulario de lanzamiento los reintentos de la misma solicitud no duplican el alta. |
| Compartir la idea con el grupo | `design_share_whatsapp_clicked` | Abre el selector de destinatario de WhatsApp para amigos. |
| Abrir correo con TSG | `contact_email_clicked` | Abre la aplicación de correo del visitante. |

El canal de entrada se clasifica a partir de una campaña de Instagram o de un dominio de referencia conocido. Para búsqueda orgánica se reconocen Google España, Google.com, Bing y DuckDuckGo y se excluyen las campañas de pago identificadas. El resto se agrupa como acceso directo u otros orígenes. Los eventos conservan únicamente la etiqueta del canal y, cuando procede, la página pública.

Los embudos usan un identificador aleatorio en memoria. Una recarga o una nueva pestaña inicia otra visita. Para el volumen operativo de consultas, la bandeja privada es la fuente de referencia. La medición del navegador puede faltar cuando se bloquea el servicio, se cierra la página o el visitante usa protecciones de privacidad.

## Configuración y comprobación

1. Revisar la configuración definitiva de privacidad y consentimiento antes de activar la recogida. Para probar sin clientes, ejecutar las pruebas locales de `tests/analytics.test.ts`.
2. Configurar la clave pública del proyecto para el entorno que corresponda y el servidor de ingestión europeo `https://eu.i.posthog.com`. Una clave vacía desactiva la recogida. Para un staging con captura real, usar un proyecto de pruebas independiente.
3. Comprobar un recorrido por Instagram o una página de grupo, abrir una prenda, pasar a consulta y pulsar WhatsApp. La red solo debe mostrar los eventos descritos y sus etiquetas aprobadas. La prueba del envío por formulario requiere que la recepción esté habilitada.
4. Contrastar las consultas recibidas en la bandeja con la confirmación en el navegador. Mantener separados los clics a WhatsApp, las conversaciones atendidas y las consultas registradas.

Los eventos se envían mediante la [API de captura de PostHog](https://posthog.com/docs/product-analytics/capture-events). El cliente omite credenciales, URL y referrer en la solicitud. Los nombres, fechas de eventos del grupo, logotipos, referencias, teléfonos y correos permanecen fuera de las propiedades permitidas. Do Not Track y Global Privacy Control desactivan los eventos del navegador. El formulario respeta también las cabeceras equivalentes antes de enviar el evento de alta.

## Search Console

El sitemap destinado al dominio de lanzamiento está en `https://tusudaderaengrupo.es/sitemap.xml`. La propiedad de dominio se verifica con el registro DNS que proporciona Google. Como alternativa, una propiedad con prefijo `https://tusudaderaengrupo.es/` admite el valor de la metaetiqueta en `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` antes de compilar. Tras publicar, comprobar que la portada pública responde y que permite la indexación, verificar la propiedad desde la cuenta titular y enviar el sitemap. [Verificación de propiedad en Google](https://support.google.com/webmasters/answer/9008080?hl=es).
