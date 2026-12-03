import { describe, expect, test } from "bun:test";
import type { NetworkInterfaceInfo } from "node:os";
import {
  isPrivateIpv4,
  listLanCandidates,
  pickLanIpv4,
  resolveDevHostUrl,
  rewriteLoopbackUrl,
} from "./lan-host";

function iface(address: string, extras: { internal?: boolean } = {}): NetworkInterfaceInfo {
  return {
    address,
    netmask: "255.255.255.0",
    family: "IPv4",
    mac: "00:00:00:00:00:00",
    internal: extras.internal ?? false,
    cidr: `${address}/24`,
  };
}

describe("lan-host", () => {
  test("isPrivateIpv4 covers home and RFC1918 ranges", () => {
    expect(isPrivateIpv4("192.168.178.42")).toBe(true);
    expect(isPrivateIpv4("10.0.0.5")).toBe(true);
    expect(isPrivateIpv4("172.16.1.2")).toBe(true);
    expect(isPrivateIpv4("8.8.8.8")).toBe(false);
    expect(isPrivateIpv4("169.254.1.1")).toBe(false);
  });

  test("pickLanIpv4 prefers 192.168 and skips virtual adapters", () => {
    const interfaces: NodeJS.Dict<NetworkInterfaceInfo[]> = {
      "vEthernet (WSL)": [iface("172.28.80.1")],
      "Ethernet 2": [iface("10.0.0.20")],
      WiFi: [iface("192.168.178.55")],
      Loopback: [iface("127.0.0.1", { internal: true })],
    };

    expect(pickLanIpv4(interfaces)).toBe("192.168.178.55");
    expect(listLanCandidates(interfaces).map((c) => c.address)).toEqual([
      "192.168.178.55",
      "10.0.0.20",
    ]);
  });

  test("rewriteLoopbackUrl keeps port and path", () => {
    expect(rewriteLoopbackUrl("http://localhost:5173/", "192.168.178.10")).toBe(
      "http://192.168.178.10:5173/",
    );
  });

  test("resolveDevHostUrl rewrites loopback when LAN is present", async () => {
    const interfaces: NodeJS.Dict<NetworkInterfaceInfo[]> = {
      WiFi: [iface("192.168.178.42")],
    };
    const probed: string[] = [];
    const result = await resolveDevHostUrl({
      configuredUrl: "http://localhost:5173",
      interfaces,
      probe: async (host, port) => {
        probed.push(`${host}:${port}`);
        return host === "127.0.0.1";
      },
    });

    expect(result.url).toBe("http://192.168.178.42:5173/");
    expect(result.lanHost).toBe("192.168.178.42");
    expect(result.portOpen).toBe(true);
    expect(result.usedConfigured).toBe(false);
    expect(probed).toContain("127.0.0.1:5173");
    expect(probed).toContain("192.168.178.42:5173");
  });

  test("resolveDevHostUrl keeps explicit non-loopback android.url", async () => {
    const result = await resolveDevHostUrl({
      configuredUrl: "http://10.0.0.9:5173",
      interfaces: { WiFi: [iface("192.168.178.42")] },
      probe: async () => true,
    });
    expect(result.url).toBe("http://10.0.0.9:5173");
    expect(result.usedConfigured).toBe(true);
  });
});
