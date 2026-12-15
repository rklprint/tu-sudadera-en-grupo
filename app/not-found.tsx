import Link from "next/link";
import { LaunchHeader, LaunchFooter } from "./_components/launch-shell";
import s from "./_components/launch.module.css";
export default function NotFound() {
  return (
    <div className={s.site}>
      <LaunchHeader />
      <main id="contenido" className={s.wrap}>
        <section className={s.intro}>
          <span className={s.eyebrow}>404 · Página no encontrada</span>
          <h1>Esta ruta no lleva al grupo.</h1>
          <p>
            Puede que el enlace haya cambiado, haya caducado o esté incompleto.
          </p>
          <div className={s.actions}>
            <Link className={s.button} href="/">
              Volver al inicio
            </Link>
            <Link className={s.secondary} href="/presupuesto">
              Consultar presupuesto
            </Link>
          </div>
        </section>
      </main>
      <LaunchFooter />
    </div>
  );
}
