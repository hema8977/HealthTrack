export function formatUtcTimestamp(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function getSeverityMeta(severity) {
  if (severity <= 3) {
    return {
      label: 'Mild',
      badgeClass: 'bg-teal-50 text-[#0D9488] border-teal-200',
      barClass: 'bg-[#0D9488]',
      dotClass: 'bg-[#0D9488]',
    };
  }
  if (severity <= 6) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-blue-50 text-[#2563EB] border-blue-200',
      barClass: 'bg-[#2563EB]',
      dotClass: 'bg-[#2563EB]',
    };
  }
  return {
    label: 'High',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    barClass: 'bg-rose-600',
    dotClass: 'bg-rose-600',
  };
}

export function formatTrendLabel(trend) {
  switch (trend) {
    case 'increasing':
      return 'Increasing';
    case 'decreasing':
      return 'Decreasing';
    case 'stable':
      return 'Stable';
    default:
      return 'Insufficient Data';
  }
}
