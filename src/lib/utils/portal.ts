/**
 * The address to open for a portal host. A `*.localhost` portal (development) is served on the same
 * port as this console; a real domain is served by the reverse proxy over https, so it takes no port.
 * Browser only.
 */
export function portalUrl(hostname: string) {
  if (/(^|\.)localhost$/i.test(hostname)) {
    const { port } = window.location;
    return `http://${hostname}${port ? `:${port}` : ""}`;
  }
  return `https://${hostname}`;
}
