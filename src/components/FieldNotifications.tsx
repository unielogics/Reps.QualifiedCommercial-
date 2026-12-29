"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { CheckCheck, ChevronRight, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { api, ApiError } from "@/lib/api";

type Notice = {
  id: string;
  title: string;
  body: string;
  deep_link: string | null;
  created_at: string;
};
type NotificationList = { unread_count: number; items: Notice[] };

const scope = "scope=field_desk";
const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

function localDestination(link: string | null) {
  if (!link) return null;
  try {
    const url = new URL(link, window.location.origin);
    if (url.origin !== window.location.origin || url.username || url.password) return null;
    url.pathname = url.pathname.replace(/^\/contacts(?=\/|$)/, "/marketing");
    if (!/^\/(?:account|settings|calendar|applications|files|inbox|phonebook|marketing)(?:\/|$)/.test(url.pathname)) return null;
    return url.href;
  } catch {
    return null;
  }
}

export default function FieldNotifications({ placement, icon }: {
  placement: "sidebar" | "mobile";
  icon: ReactNode;
}) {
  const { getToken, userId } = useAuth();
  const path = usePathname();
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");
  const notifications = useQuery({
    queryKey: ["field-notifications", userId, scope],
    queryFn: async ({ signal }) => api<NotificationList>("/notifications?status=unread&limit=50&" + scope, {
      authToken: (await getToken()) ?? undefined,
      signal,
    }),
    enabled: Boolean(userId),
    refetchInterval: 45_000,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const data = notifications.isError ? undefined : notifications.data;
  const count = data?.unread_count ?? 0;
  const label = data ? count + (count === 1 ? " unread notification" : " unread notifications") : "Notifications";

  function dismiss() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useEffect(() => { setOpen(false); }, [path, userId]);
  useEffect(() => {
    if (!open) return;
    panel.current?.focus({ preventScroll: true });
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  async function markRead(row?: Notice) {
    if (pending) return;
    setError("");
    setPending(row?.id ?? "all");
    try {
      const endpoint = row ? encodeURIComponent(row.id) + "/read" : "read-all";
      const result = await api<Notice | undefined>("/notifications/" + endpoint + "?" + scope, {
        method: "POST",
        authToken: (await getToken()) ?? undefined,
      });
      // Refresh the scoped total, including unread items beyond the first page.
      await notifications.refetch();
      if (!panel.current) return;
      // The destination can change between delivery and the authorization check.
      const link = row && result?.id === row.id ? result.deep_link : null;
      const destination = localDestination(link);
      if (destination) window.location.assign(destination);
      else if (link) setError("Marked as read. This link is unavailable in Field Desk.");
      else panel.current.focus({ preventScroll: true });
    } catch (cause) {
      if (row && cause instanceof ApiError && (cause.status === 403 || cause.status === 404)) {
        // A file may have changed hands since the bell was opened.
        await notifications.refetch();
        setError("This notification is no longer available.");
        return;
      }
      setError(row ? "Couldn’t mark this notification as read. Try again." : "Couldn’t mark all as read. Try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div ref={root} className={"popwrap notificationWrap " + placement}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          dismiss();
        }
      }}
    >
      <button ref={trigger} type="button"
        className={placement === "sidebar" ? "sidebarNotificationButton" : "btn sm mobileNotificationButton"}
        aria-label={label} aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (open) return dismiss();
          setError("");
          setOpen(true);
          void notifications.refetch();
        }}
      >
        {icon}
        {placement === "sidebar" && <span className="sidebarUtilityLabel">Notifications</span>}
        {count > 0 && <span className="navbadge">{count > 99 ? "99+" : count}</span>}
      </button>
      {open && (
        <section id={panelId} ref={panel} className="notificationMenu" role="dialog"
          aria-label="Notifications" tabIndex={-1}>
          <div className="notificationMenuHead">
            <h2>Notifications{count > 0 && <span>{count}</span>}</h2>
            <button type="button" className="notificationClose" aria-label="Close notifications" onClick={dismiss}>
              <X size={18} aria-hidden />
            </button>
          </div>
          <div className="notificationTools">
            <span>Your account and files</span>
            {count > 0 && (
              <button type="button" disabled={!!pending} onClick={() => void markRead()}>
                <CheckCheck size={16} aria-hidden />{pending === "all" ? "Marking…" : "Mark all as read"}
              </button>
            )}
          </div>
          <div className="notificationScroll" aria-busy={!!pending}>
            {error && <div role="alert" className="notificationError">{error}</div>}
            {notifications.isError ? (
              <div className="notificationEmpty" role="alert">
                Couldn’t load notifications.
                <button className="btn sm" disabled={notifications.isFetching} onClick={() => void notifications.refetch()}>Retry</button>
              </div>
            ) : !data ? (
              <div className="notificationEmpty" role="status">Loading notifications…</div>
            ) : count === 0 ? (
              <div className="notificationEmpty" role="status">You’re all caught up.</div>
            ) : (
              <>
                <ul aria-label="Unread notifications">
                  {data.items.map(row => {
                    const date = new Date(row.created_at);
                    return (
                      <li key={row.id}>
                        <button type="button" className="notificationItem" disabled={!!pending}
                          onClick={() => void markRead(row)}>
                          <span className="notificationCopy">
                            <strong>{row.title}</strong>
                            {row.body && <span>{row.body}</span>}
                            {Number.isFinite(date.getTime()) && <time dateTime={row.created_at}>{dateFormat.format(date)}</time>}
                          </span>
                          {row.deep_link && <ChevronRight size={16} aria-hidden />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {count > data.items.length && <p>Showing the latest {data.items.length} of {count} unread.</p>}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
