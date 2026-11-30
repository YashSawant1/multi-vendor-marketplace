
import { AnalyticsQuery } from "./analytics.types.js";

export function getDateRange(query: AnalyticsQuery) {
  const now = new Date();

  const from = query.from
    ? new Date(query.from)
    : new Date(now.getFullYear(), now.getMonth(), 1);

  const to = query.to
    ? new Date(query.to)
    : now;

  if (
    Number.isNaN(from.getTime()) ||
    Number.isNaN(to.getTime())
  ) {
    throw new Error("Invalid analytics date range.");
  }

  if (from > to) {
    throw new Error("'from' date cannot be after 'to' date.");
  }

  if (to > now) {
    throw new Error("'to' date cannot be in the future.");
  }

  const maximumRangeDays = 366;
  const rangeDays =
    (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24);

  if (rangeDays > maximumRangeDays) {
    throw new Error("Analytics date range cannot exceed 366 days.");
  }

  return { from, to };
}

export function getLimit(value?: string): number {
  const parsed = Number(value ?? 10);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
    throw new Error("Limit must be an integer between 1 and 100.");
  }

  return parsed;
}
