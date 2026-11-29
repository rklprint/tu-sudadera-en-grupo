import type { Metadata } from "next";
import { LegalPage } from "../_components/legal-page";
import { legalIdentity } from "@/lib/launch";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Política de privacidad | Tu Sudadera en Grupo",
  robots: { index: false, follow: false },
};
export default function PrivacyPage() {
  const legal = legalIdentity();
  return (
    <LegalPage
      eyebrow="Privacidad"
      title="Política de privacidad"
      notice={
        !legal
          ? "Documento previo al lanzamiento. Falta completar la identidad fiscal del responsable; el formulario permanece desactivado."
          : undefined
      }
      sections={[
        {
          title: "Responsable y contacto",
          paragraphs: [
            legal
              ? `Responsable: ${legal.owner}. NIF: ${legal.taxId}. Domicilio: ${legal.address}. Marca comercial: Tu Sudadera en Grupo.`
              : "La identidad fiscal del titular de Tu Sudadera en Grupo está pendiente de incorporación.",
            "Contacto para cuestiones de privacidad: info@tusudaderaengrupo.es.",
          ],
        },
        {
          title: "Consultas y propuestas",
          paragraphs: [
            "Solicitamos tu nombre y un email o teléfono para responderte. El grupo, cantidad, fecha, destino, notas y diseño son opcionales. Tratamos estos datos para preparar la propuesta que solicitas. No suscribimos tu contacto a comunicaciones comerciales.",
            "La consulta no crea cuentas para participantes ni inicia pagos. No necesitamos datos personales de todos los integrantes del grupo.",
          ],
        },
        {
          title: "Borradores y copias compartidas",
          paragraphs: [
            "Guardar una idea conserva el diseño y el logo en este navegador durante 30 días. Puedes recuperarlo o eliminarlo desde el personalizador. No uses esta opción en un dispositivo compartido si no quieres que otras personas lo vean.",
            "Compartir crea una copia de solo lectura accesible durante 7 días a cualquiera que reciba el enlace. Incluye los nombres y el logo que hayas añadido, pero no el contacto del formulario. Comparte únicamente información que tengas autorización para mostrar. Puedes desactivar el enlace desde el navegador que lo creó.",
            "Los archivos adjuntos a una consulta se guardan en almacenamiento privado para que el equipo revise la propuesta.",
          ],
        },
        {
          title: "Conservación y proveedores",
          paragraphs: [
            "Las consultas se conservan durante su gestión y, cuando procede, durante los plazos legales aplicables. Puedes solicitar la eliminación de una idea o consulta que ya no sea necesaria. Las copias compartidas dejan de ser accesibles al caducar y se eliminan en la limpieza programada.",
            "El servicio utiliza alojamiento y seguridad de Cloudflare y correo de Resend cuando están configurados. La Preview se aloja en Vercel. Antes de activar servicios adicionales deben revisarse sus contratos, transferencias y la información facilitada aquí. La analítica opcional excluye textos del diseño, contactos y enlaces privados.",
          ],
        },
        {
          title: "Tus derechos",
          paragraphs: [
            "Puedes solicitar acceso, rectificación, supresión, oposición, limitación y portabilidad mediante el correo indicado. Puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es). No realizamos decisiones automatizadas con efectos jurídicos ni perfiles de marketing.",
          ],
        },
      ]}
    />
  );
}
