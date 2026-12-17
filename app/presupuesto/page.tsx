import { publicCatalog } from "@/lib/public-catalog";
import { Consultation } from "./consultation";

export const dynamic = "force-dynamic";

export default async function ConsultationPage() {
  const { products, reference } = await publicCatalog();
  return <Consultation products={products.filter(product => product.active)} catalogReference={reference} />;
}
