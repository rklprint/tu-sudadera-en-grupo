import type { Metadata } from "next";
import { LegalPage } from "../_components/legal-page";
import { legalIdentity } from "@/lib/launch";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Condiciones y aviso legal | Tu Sudadera en Grupo",
  robots: { index: false, follow: false },
};
export default function TermsPage() {
  const legal = legalIdentity();
  return (
    <LegalPage
      eyebrow="Servicio y titularidad"
      title="Condiciones y aviso legal"
      notice={
        !legal
          ? "Documento previo al lanzamiento. Faltan los datos fiscales del titular y la revisión final de contratación y reclamaciones."
          : undefined
      }
      sections={[
        {
          title: "Titular y contacto",
          paragraphs: [
            legal
              ? `Titular: ${legal.owner}. NIF: ${legal.taxId}. Domicilio: ${legal.address}.`
              : "La identidad fiscal del titular está pendiente de incorporación.",
            "Marca: Tu Sudadera en Grupo. Email: info@tusudaderaengrupo.es. Teléfono: +34 641 228 861. Utiliza estos canales para cualquier consulta o reclamación.",
          ],
        },
        {
          title: "Consulta y aprobación",
          paragraphs: [
            "El personalizador muestra una vista orientativa. Enviar una consulta no confirma un pedido ni inicia un pago. Concretaremos contigo el presupuesto, cantidades, tallas, acabados, destino y fecha. Antes de producir debes aprobar la maqueta y el presupuesto final.",
          ],
        },
        {
          title: "Precios y pago",
          paragraphs: [
            "Las tarifas publicadas incluyen IVA. Los extras seleccionados se detallan por separado; los acabados a consultar se valoran en la propuesta. El pago y sus condiciones se concretan con el equipo en el presupuesto aceptado. Esta versión de la web no procesa pagos online ni registros individuales de participantes.",
          ],
        },
        {
          title: "Producción y cambios",
          paragraphs: [
            "El plazo habitual es de 10 a 15 días laborables desde la aprobación del diseño y el pago completo, salvo acuerdo escrito distinto. Los cambios se revisan con el equipo según el estado del trabajo.",
          ],
        },
        {
          title: "Envío",
          paragraphs: [
            "El precio incluye un envío conjunto del pedido a una dirección en Península. Baleares, Canarias, destinos internacionales y entregas múltiples se cotizan aparte. Confirmaremos contigo el destino y la fecha antes de aceptar el pedido.",
          ],
        },
        {
          title: "Archivos y conformidad",
          paragraphs: [
            "Aporta únicamente diseños, logotipos y nombres que tengas autorización para utilizar. La maqueta permite comprobar textos, colores y colocación antes de producir. Si existe un defecto o una diferencia respecto a lo aprobado, contacta con el equipo para revisar la incidencia. Las condiciones definitivas del pedido deben respetar los derechos que correspondan conforme a la normativa de consumo.",
          ],
        },
      ]}
    />
  );
}
