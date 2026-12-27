import ipaddr from 'ipaddr.js';
import { Request } from 'express';

export function getClientIp(req: Request): string {
  const rawIp = req.ip || req.socket.remoteAddress || '';
  return normalizeIp(rawIp);
}

export function normalizeIp(ip: string): string {
  const trimmed = ip.trim();
  if (!trimmed) return '';
  try {
    const parsed = ipaddr.parse(trimmed);
    if (parsed.kind() === 'ipv6' && (parsed as ipaddr.IPv6).isIPv4MappedAddress()) {
      return (parsed as ipaddr.IPv6).toIPv4Address().toString();
    }
    return parsed.toNormalizedString();
  } catch {
    return trimmed;
  }
}

export function isValidIpOrCidr(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.includes('/')) {
    try {
      ipaddr.parseCIDR(trimmed);
      return true;
    } catch {
      return false;
    }
  }
  return ipaddr.isValid(trimmed);
}

export function ipMatchesRule(clientIp: string, cidrOrIp: string): boolean {
  const normalizedClient = normalizeIp(clientIp);
  if (!normalizedClient || !ipaddr.isValid(normalizedClient)) return false;

  const parsedClient = ipaddr.parse(normalizedClient);
  const rule = cidrOrIp.trim();

  if (rule.includes('/')) {
    try {
      const [range, prefixLen] = ipaddr.parseCIDR(rule);
      if (parsedClient.kind() !== range.kind()) return false;
      return parsedClient.match(range, prefixLen);
    } catch {
      return false;
    }
  }

  return normalizeIp(rule) === normalizedClient;
}
