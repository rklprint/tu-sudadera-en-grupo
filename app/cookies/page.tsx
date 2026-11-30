import type { Metadata } from "next";
import { LegalPage } from "@/app/_components/legal-page";

export const metadata: Metadata = { title: "Política de cookies | Tu Sudadera en Grupo", robots: { index: false, follow: false } };

export default function CookiesPage() {
  return <LegalPage eyebrow="Cookies" title="Política de cookies" notice="Se revisará contra la configuración final de dominio, proveedores y consentimiento antes del lanzamiento." sections={[
    { title: "Medición de la web", paragraphs: ["Cuando se habilita la medición, enviamos a PostHog acciones como abrir el personalizador o pulsar el enlace de contacto. Un identificador aleatorio en memoria relaciona los pasos de la visita y se renueva al recargar. La medición respeta las señales Do Not Track y Global Privacy Control del navegador."] },
    { title: "Tecnologías necesarias", paragraphs: ["El alojamiento y la protección antiabuso pueden utilizar almacenamiento o cookies estrictamente necesarios para seguridad, continuidad de sesión o ejecución del servicio solicitado. Cloudflare Turnstile se carga únicamente cuando la protección del formulario está configurada."] },
    { title: "Almacenamiento que solicitas", paragraphs: ["La función Guardar conserva un borrador local durante 30 días. Al pasar a la consulta, la configuración se mantiene en la sesión de la pestaña. La creación de un enlace compartido guarda en este navegador el permiso para desactivarlo hasta su caducidad de 7 días. Puedes borrar estos datos desde el navegador o desde el personalizador."] },
    { title: "Preferencias", paragraphs: ["Si antes del lanzamiento se activa una tecnología no necesaria o cambia la finalidad de la analítica, se incorporará un mecanismo de consentimiento que permita aceptar, rechazar y modificar preferencias con la misma facilidad."] },
  ]} />;
}
