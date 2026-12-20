import type { Notification } from "@/types/api/notifications.types";

const asCleanString = (value: unknown): string | undefined => {
  if (value === null || value === undefined) return undefined;
  const v = String(value).trim();
  if (!v) return undefined;
  if (v.toLowerCase() === "undefined" || v.toLowerCase() === "null") {
    return undefined;
  }
  return v;
};

const normalizeSourceType = (value: unknown): string => {
  const raw = asCleanString(value) || "";
  if (!raw) return "";

  // Backend may send PHP model class names like: App\\Models\\Auction / app\\models\\offer
  // or URL/path-ish forms. We only care about the final segment.
  const lastSegment = raw
    .replace(/\\/g, "/")
    .split("/")
    .filter(Boolean)
    .pop();

  return (lastSegment || raw).toLowerCase().replace(/[\s_-]/g, "");
};

const normalizeAnimalType = (value: unknown): "camel" | undefined => {
  const v = (asCleanString(value) || "").toLowerCase();
  if (v === "camel") return v;
  return undefined;
};

const readField = (obj: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) return obj[key];
  }
  return undefined;
};

const extractNotificationModel = (notification: Notification) => {
  const root = notification as unknown as Record<string, unknown>;
  const merged: Record<string, unknown> = { ...root };

  const mergeObject = (value: unknown) => {
    if (value && typeof value === "object") {
      Object.assign(merged, value as Record<string, unknown>);
    }
  };

  const mergePayload = (value: unknown) => {
    if (!value) return;
    if (typeof value === "string") {
      try {
        mergePayload(JSON.parse(value));
      } catch {
        return;
      }
      return;
    }
    mergeObject(value);
    const nested = value as Record<string, unknown>;
    mergeObject(nested.dataModel);
    mergeObject(nested.data);
    mergeObject(nested.payload);
  };

  mergePayload(root.data);
  mergePayload(root.payload);
  mergePayload(root.meta);

  return merged;
};

export const buildNotificationHref = (
  notification: Notification,
  locale: string,
): string | undefined => {
  const n = extractNotificationModel(notification);
  const prefix = `/${locale}`;

  const templateKey = asCleanString(
    readField(n, ["template_key", "templateKey"]),
  );
  if (templateKey === "auction_won") {
    return `${prefix}/dashboard?tab=payments`;
  }
  if (templateKey === "auction_not_won_refund") {
    return `${prefix}/dashboard?tab=wallet`;
  }

  const sourceType = normalizeSourceType(
    readField(n, ["sourceType", "source_type"]),
  );
  const sourceId = asCleanString(readField(n, ["sourceId", "source_id"]));
  const navKey = asCleanString(readField(n, ["navKey", "nav_key"]));
  const actorType = (
    asCleanString(readField(n, ["actorType", "actor_type"])) || ""
  ).toLowerCase();
  const animalType = normalizeAnimalType(
    readField(n, ["animalType", "animal_type"]),
  );
  switch (sourceType) {
    case "offer": {
      if (navKey) {
        return `${prefix}/dashboard?tab=sales`;
      }
      if (sourceId) {
        return `${prefix}/dashboard?tab=listings`;
      }
      return `${prefix}/dashboard?tab=listings`;
    }
    case "singleauction": {
      if (sourceId) {
        return `${prefix}/annual-item/${encodeURIComponent(sourceId)}`;
      }
      return undefined;
    }
    case "financialtransaction": {
      return `${prefix}/dashboard?tab=payments&direction=company_to_user&date_filter_type=transaction_date`;
    }
    case "wallettopuprequest": {
      return `${prefix}/dashboard?tab=wallet-request`;
    }
    case "auction":
    default: {
      if (actorType === "buyer" || actorType === "seller") {
        const tab =
          actorType === "seller"
            ? "purchase-offers-seller"
            : "purchase-offers-buyer";
        const params = new URLSearchParams({ tab });
        if (sourceId) params.set("auction_id", sourceId);
        if (animalType) params.set("animal_type", animalType);
        return `${prefix}/dashboard?${params.toString()}`;
      }
      if (sourceId) {
        return `${prefix}/dashboard/auctions/${encodeURIComponent(sourceId)}/view?tab=auctions`;
      }
      return `${prefix}/dashboard?tab=notifications`;
    }
  }
};
