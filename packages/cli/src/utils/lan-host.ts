import net from "node:net";
import os from "node:os";
import type { NetworkInterfaceInfo } from "node:os";

/** Adapter name patterns that are usually not the LAN the phone shares. */
const VIRTUAL_IFACE =
  /vethernet|hyper-v|docker|vbox|vmware|wsl|virtualbox|virbr|br-|veth|tun|tap|loopback|npcap|wintun/i;

export type LanCandidate = {
  name: string;
  address: string;
};

export function isLinkLocalIpv4(address: string): boolean {
  return address.startsWith("169.254.");
}

export function isPrivateIpv4(address: string): boolean {
  const parts = address.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  return false;
}

function privateRank(address: string): number {
  const [a, b] = address.split(".").map(Number);
  // Prefer home/router LAN ranges (often 192.168.178.x), then 10., then 172.16–31.
  if (a === 192 && b === 168) return 0;
  if (a === 10) return 1;
  if (a === 172 && b >= 16 && b <= 31) return 2;
  return 9;
}

export function listLanCandidates(
  interfaces: NodeJS.Dict<NetworkInterfaceInfo[]> = os.networkInterfaces(),
): LanCandidate[] {
  const out: LanCandidate[] = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries || VIRTUAL_IFACE.test(name)) continue;
    for (const entry of entries) {
      const family = entry.family;
      const isV4 = family === "IPv4" || family === (4 as unknown as string);
      if (!isV4 || entry.internal) continue;
      if (isLinkLocalIpv4(entry.address) || !isPrivateIpv4(entry.address)) continue;
      out.push({ name, address: entry.address });
    }
  }

  out.sort((a, b) => {
    const rank = privateRank(a.address) - privateRank(b.address);
    if (rank !== 0) return rank;
    return a.address.localeCompare(b.address);
  });

  return out;
}

/** Prefer 192.168.x.x, then other private IPv4s; skip virtual adapters. */
export function pickLanIpv4(
  interfaces: NodeJS.Dict<NetworkInterfaceInfo[]> = os.networkInterfaces(),
): string | null {
  return listLanCandidates(interfaces)[0]?.address ?? null;
}

export function rewriteLoopbackUrl(configured: string, lanHost: string): string {
  const url = new URL(configured);
  url.hostname = lanHost;
  return url.toString();
}

export function isLoopbackHostname(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

export async function probeTcp(host: string, port: number, timeoutMs = 750): Promise<boolean> {
  return await new Promise<boolean>((resolve) => {
    const socket = net.connect({ host, port });
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

export async function resolveDevHostUrl(options: {
  configuredUrl: string | null | undefined;
  interfaces?: NodeJS.Dict<NetworkInterfaceInfo[]>;
  probePort?: number;
  probe?: (host: string, port: number) => Promise<boolean>;
}): Promise<{
  url: string | null;
  lanHost: string | null;
  portOpen: boolean;
  usedConfigured: boolean;
}> {
  const configured = options.configuredUrl ?? null;
  const probePort = options.probePort ?? 5173;
  const probe = options.probe ?? probeTcp;

  if (!configured) {
    return { url: null, lanHost: null, portOpen: false, usedConfigured: false };
  }

  let parsed: URL;
  try {
    parsed = new URL(configured);
  } catch {
    return { url: configured, lanHost: null, portOpen: false, usedConfigured: true };
  }

  if (!isLoopbackHostname(parsed.hostname)) {
    const port = parsed.port ? Number(parsed.port) : parsed.protocol === "https:" ? 443 : 80;
    const portOpen = await probe(parsed.hostname, port);
    return { url: configured, lanHost: parsed.hostname, portOpen, usedConfigured: true };
  }

  const lanHost = pickLanIpv4(options.interfaces ?? os.networkInterfaces());
  const port = parsed.port ? Number(parsed.port) : probePort;
  const loopbackOpen = await probe("127.0.0.1", port);
  const lanOpen = lanHost ? await probe(lanHost, port) : false;
  const portOpen = loopbackOpen || lanOpen;

  if (!lanHost) {
    return { url: configured, lanHost: null, portOpen, usedConfigured: false };
  }

  return {
    url: rewriteLoopbackUrl(configured, lanHost),
    lanHost,
    portOpen,
    usedConfigured: false,
  };
}
