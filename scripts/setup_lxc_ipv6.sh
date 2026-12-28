#!/bin/sh
# Enable IPv6 forwarding and NAT66 on the Docker LXC host so containers on the
# ULA network defined in docker-compose.yml can reach the IPv6 internet.
set -eu

: "${KIJK_IPV6_SUBNET:?set KIJK_IPV6_SUBNET to the IPv6 ULA subnet used by docker-compose.yml}"
SUBNET="$KIJK_IPV6_SUBNET"
IFACE="${KIJK_IPV6_UPSTREAM_IFACE:-eth0}"
SYSCTL_FILE="/etc/sysctl.d/99-kijk-ipv6.conf"
UNIT_FILE="/etc/systemd/system/kijk-ipv6-nat.service"

cat >"$SYSCTL_FILE" <<EOF
net.ipv6.conf.all.accept_ra=2
net.ipv6.conf.default.accept_ra=2
net.ipv6.conf.$IFACE.accept_ra=2
net.ipv6.conf.all.forwarding=1
EOF
sysctl -q -p "$SYSCTL_FILE"

cat >"$UNIT_FILE" <<EOF
[Unit]
Description=Kijk IPv6 forwarding and NAT66 for Docker containers
After=network-online.target docker.service
Wants=network-online.target

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/sbin/sysctl -q -p $SYSCTL_FILE
ExecStart=/bin/sh -c 'ip6tables -t nat -C POSTROUTING -s $SUBNET -o $IFACE -j MASQUERADE 2>/dev/null || ip6tables -t nat -A POSTROUTING -s $SUBNET -o $IFACE -j MASQUERADE'
ExecStop=/bin/sh -c 'ip6tables -t nat -D POSTROUTING -s $SUBNET -o $IFACE -j MASQUERADE 2>/dev/null || true'

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now kijk-ipv6-nat.service
