export const appointmentStatuses = ['pending', 'reminded', 'confirmed', 'reschedule_requested', 'cancelled', 'completed'] as const;
export type AppointmentStatus = typeof appointmentStatuses[number];
const transitions: Record<AppointmentStatus, AppointmentStatus[]> = {
  pending: ['reminded', 'confirmed', 'reschedule_requested', 'cancelled', 'completed'],
  reminded: ['confirmed', 'reschedule_requested', 'cancelled', 'completed', 'pending'],
  confirmed: ['reschedule_requested', 'cancelled', 'completed', 'pending'],
  reschedule_requested: ['pending', 'cancelled', 'completed'], cancelled: [], completed: []
};
export function canTransition(from: AppointmentStatus, to: AppointmentStatus): boolean { return from === to || transitions[from].includes(to); }
export function parseReply(text: string): 'confirm' | 'reschedule' | 'unknown' {
  const value = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  if (value === '1' || /\b(si|confirmo|confirmar|confirmada|va|listo|ok)\b/.test(value)) return 'confirm';
  if (value === '2' || /\b(reagendar|cambiar|cambio|no puedo|mover)\b/.test(value)) return 'reschedule';
  return 'unknown';
}
export function reminderWindow(now: Date, hoursBefore: number): { start: Date; end: Date } {
  return { start: new Date(now.getTime() + (hoursBefore - 0.5) * 3600000), end: new Date(now.getTime() + (hoursBefore + 0.5) * 3600000) };
}
