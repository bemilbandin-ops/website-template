export const canonicalizeCallbackUrl = (
  requestUrl: string,
  configuredUrl?: string,
) => {
  if (!configuredUrl) return requestUrl;
  const incoming = new URL(requestUrl);
  const canonical = new URL(configuredUrl);
  canonical.search = incoming.search;
  canonical.hash = '';
  return canonical.toString();
};

export const getCallbackIp = (request: Request) =>
  request.headers.get('cf-connecting-ip') ??
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
  null;

export const isCallbackIpAllowed = (
  requestIp: string | null,
  allowedIps: readonly string[],
) => Boolean(requestIp && allowedIps.includes(requestIp));
