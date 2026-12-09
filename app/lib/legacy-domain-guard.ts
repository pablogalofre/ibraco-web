export const LEGACY_DOMAIN_NOTICE = "/sitio-anterior-no-disponible";

export function isBlockedLegacyUrl(value: string, base = "https://ibraco-web.vercel.app"): boolean {
  try {
    const url = new URL(value, base);
    const hostname = url.hostname.toLowerCase().replace(/\.+$/, "");
    return hostname === "ibraco.org.co" || hostname.endsWith(".ibraco.org.co");
  } catch {
    return false;
  }
}

// También cubre enlaces publicados previamente en campañas y otros contenidos.
export function installLegacyDomainGuard(doc: Document): () => void {
  const blocked = new WeakSet<Element>();
  function sanitize(element: Element) {
    const attribute = element.matches("a[href],area[href]") ? "href" :
      element.matches("form[action]") ? "action" :
      element.matches("button[formaction],input[formaction]") ? "formaction" : null;
    if (!attribute) return;
    const raw = element.getAttribute(attribute) || "";
    if (isBlockedLegacyUrl(raw, doc.baseURI)) {
      blocked.add(element);
      element.setAttribute(attribute, LEGACY_DOMAIN_NOTICE);
      if (attribute === "href") element.setAttribute("title", "Sitio anterior temporalmente no disponible");
    } else if (raw !== LEGACY_DOMAIN_NOTICE) {
      blocked.delete(element);
    }
  }
  function scan(root: Element | Document) {
    if (root.nodeType === 1) sanitize(root as Element);
    root.querySelectorAll("a[href],area[href],form[action],button[formaction],input[formaction]").forEach(sanitize);
  }
  function intercept(event: Event) {
    const target = event.target as Node | null;
    const element = target?.nodeType === 1 ? target as Element : target?.parentElement;
    const link = event.type === "submit" ? element?.closest("form") :
      element?.closest("a[href],area[href],button[formaction],input[formaction]");
    if (!link) return;
    sanitize(link);
    if (!blocked.has(link)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    // Una solicitud bloqueada nunca se reenvía, ni siquiera a una URL local.
    if (event.type !== "submit") doc.defaultView?.location.assign(LEGACY_DOMAIN_NOTICE);
  }
  scan(doc);
  const Observer = doc.defaultView?.MutationObserver;
  const observer = Observer ? new Observer(records => {
    for (const record of records) {
      if (record.type === "attributes") sanitize(record.target as Element);
      else record.addedNodes.forEach(node => { if (node.nodeType === 1) scan(node as Element); });
    }
  }) : null;
  observer?.observe(doc.documentElement, { childList: true, subtree: true, attributes: true,
    attributeFilter: ["href", "action", "formaction"] });
  doc.addEventListener("click", intercept, true);
  doc.addEventListener("auxclick", intercept, true);
  doc.addEventListener("submit", intercept, true);
  return () => {
    observer?.disconnect();
    doc.removeEventListener("click", intercept, true);
    doc.removeEventListener("auxclick", intercept, true);
    doc.removeEventListener("submit", intercept, true);
  };
}
