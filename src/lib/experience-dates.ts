const MONTH_PATTERN = /^\d{4}-\d{2}$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function toExperienceDateValue(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  if (MONTH_PATTERN.test(value)) {
    return `${value}-01`;
  }

  if (DATE_PATTERN.test(value)) {
    return value;
  }

  return value.slice(0, 10);
}

export function parseExperienceDate(value: string) {
  const normalized = toExperienceDateValue(value.trim());
  if (!DATE_PATTERN.test(normalized)) {
    return null;
  }

  const [year, month, day] = normalized.split("-").map(Number);
  const parsed = new Date(year, (month ?? 1) - 1, day ?? 1);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== (month ?? 1) - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return normalized;
}

export function formatMonthYear(value: string) {
  const normalized = toExperienceDateValue(value);
  const [year, month] = normalized.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });
}

export function formatExperienceRange(
  startDate: string,
  endDate: string | null,
  isOngoing: boolean,
) {
  const startLabel = formatMonthYear(startDate);

  if (isOngoing) {
    return `${startLabel} - Present`;
  }

  if (!endDate) {
    return startLabel;
  }

  const endLabel = formatMonthYear(endDate);
  return startLabel === endLabel ? startLabel : `${startLabel} - ${endLabel}`;
}
