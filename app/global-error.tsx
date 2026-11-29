"use client";
import './base.css';

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="es">
      <body>
        <main style={{maxWidth:640,margin:'80px auto',padding:24}}>
          <span aria-hidden="true">TSG</span>
          <h1>Algo no ha salido bien.</h1>
          <p>No se ha podido cargar esta página. Puedes volver a intentarlo.</p>
          <button type="button" onClick={reset}>Reintentar</button>
        </main>
      </body>
    </html>
  );
}
