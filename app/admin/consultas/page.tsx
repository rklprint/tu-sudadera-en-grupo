import { requireAdminPage } from "@/lib/admin-auth";
import { LaunchHeader, LaunchFooter } from "../../_components/launch-shell";
import { ConsultationInbox } from "./inbox";
import s from "../../_components/launch.module.css";
export default async function ConsultationsAdmin() {
  const user = await requireAdminPage("/admin/consultas");
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={`${s.wrap} ${s.privateMain}`}>
        <div className={s.intro}>
          <span className={s.eyebrow}>Administración privada</span>
          <h1>Consultas del grupo.</h1>
        </div>
        {user ? (
          <ConsultationInbox />
        ) : (
          <p className={s.notice}>
            Acceso restringido. Entra a través del dominio protegido por
            Cloudflare Access con una cuenta autorizada.
          </p>
        )}
      </main>
      <LaunchFooter />
    </div>
  );
}
