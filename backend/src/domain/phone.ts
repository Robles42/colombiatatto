export function normalizePhone(input: string, defaultCountryCode = '+52'): string {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 13 && digits.startsWith('521')) return `+52${digits.slice(3)}`;
  if (/^\+\d{8,15}$/.test(trimmed)) return trimmed;
  if (digits.length === 10) return `${defaultCountryCode}${digits}`;
  if (digits.length >= 11 && digits.length <= 15) return `+${digits}`;
  throw new Error('El teléfono debe tener 10 dígitos o estar en formato internacional E.164');
}
