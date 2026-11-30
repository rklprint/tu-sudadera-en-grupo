"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { publicPage, recordPublicVisit, trackProductEvent } from "@/lib/analytics";
import { BUSINESS_WHATSAPP, CONTACT_EMAIL } from "@/lib/contact";

export function Observability() {
  const pathname = usePathname();

  useEffect(() => {
    recordPublicVisit();
  }, [pathname]);

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

    function onContact(event: MouseEvent) {
      if (event.defaultPrevented || event.button > 1 || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const destination = link.origin + link.pathname;
      const contactEvent = destination === BUSINESS_WHATSAPP
        ? "contact_whatsapp_clicked"
        : link.protocol === "mailto:" && link.pathname === CONTACT_EMAIL ? "contact_email_clicked" : null;
      if (!contactEvent) return;

      const page = publicPage(window.location.pathname);
      const source = link.dataset.contactSource || (link.closest("footer") ? "footer" : page === "home" ? "homepage" : "public_page");
      void trackProductEvent(contactEvent, { source, page });
    }

    document.addEventListener("click", onContact);
    document.addEventListener("auxclick", onContact);
    return () => {
      document.removeEventListener("click", onContact);
      document.removeEventListener("auxclick", onContact);
    };
  }, []);
  return null;
}
