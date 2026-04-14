import { useEffect, useRef, useCallback, useState } from "react";
import { toast } from "sonner";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

interface NewOrderEvent {
  id: number;
  customerName: string;
  customerPhone: string;
  total: string;
  itemCount: number;
  createdAt: string;
}

function playNotificationSound() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, ctx.currentTime);
    oscillator.frequency.setValueAtTime(1100, ctx.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(880, ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.5);
  } catch {
    // Audio not available
  }
}

function showDesktopNotification(order: NewOrderEvent) {
  if (Notification.permission !== "granted") return;
  const n = new Notification("🛒 New Order Received!", {
    body: `${order.customerName} • ₹${Number(order.total).toLocaleString("en-IN")} • ${order.itemCount} item${order.itemCount !== 1 ? "s" : ""}`,
    icon: "/favicon.ico",
    tag: `order-${order.id}`,
    requireInteraction: false,
  });
  n.onclick = () => {
    window.focus();
    window.location.hash = `/admin/orders`;
    n.close();
  };
}

export function useOrderNotifications() {
  const esRef = useRef<EventSource | null>(null);
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification !== "undefined" ? Notification.permission : "default"
  );
  const [newOrderCount, setNewOrderCount] = useState(0);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === "undefined") return;
    const result = await Notification.requestPermission();
    setPermission(result);
  }, []);

  useEffect(() => {
    const es = new EventSource(`${BASE}/api/admin/events`);
    esRef.current = es;

    es.addEventListener("new-order", (e: MessageEvent) => {
      try {
        const order: NewOrderEvent = JSON.parse(e.data);
        playNotificationSound();
        showDesktopNotification(order);
        setNewOrderCount((c) => c + 1);
        toast.success(`New order #${order.id} from ${order.customerName}`, {
          description: `₹${Number(order.total).toLocaleString("en-IN")} • ${order.itemCount} item${order.itemCount !== 1 ? "s" : ""}`,
          duration: 8000,
          action: {
            label: "View",
            onClick: () => { window.location.href = `${BASE}/admin/orders`; },
          },
        });
      } catch {
        // Ignore parse errors
      }
    });

    es.onerror = () => {
      // SSE will auto-reconnect
    };

    return () => {
      es.close();
    };
  }, []);

  const clearCount = useCallback(() => setNewOrderCount(0), []);

  return { permission, requestPermission, newOrderCount, clearCount };
}
