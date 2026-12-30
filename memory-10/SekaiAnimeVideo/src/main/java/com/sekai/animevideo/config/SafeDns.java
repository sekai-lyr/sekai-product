package com.sekai.animevideo.config;

import okhttp3.Dns;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;

/**
 * OkHttp DNS implementation that refuses private / loopback / link-local
 * addresses. This also protects redirects, because OkHttp resolves every
 * connection through this Dns instance.
 */
public final class SafeDns implements Dns {

    @Override
    public List<InetAddress> lookup(String hostname) throws UnknownHostException {
        List<InetAddress> addresses = Dns.SYSTEM.lookup(hostname);
        if (addresses.isEmpty()) {
            throw new UnknownHostException("Unable to resolve " + hostname);
        }
        for (InetAddress address : addresses) {
            if (ProxyTargetValidator.isBlockedAddress(address)) {
                throw new UnknownHostException("Blocked address for " + hostname);
            }
        }
        return addresses;
    }
}
