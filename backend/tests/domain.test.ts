import { describe,it,expect } from 'vitest';
import { normalizePhone } from '../src/domain/phone.js'; import { reminderWindow,parseReply } from '../src/domain/appointment.js';
describe('dominio de citas',()=>{
 it('normaliza 10 dígitos a +52 y acepta E.164',()=>{expect(normalizePhone('6671234567')).toBe('+526671234567');expect(normalizePhone('+14155552671')).toBe('+14155552671');});
 it('rechaza teléfonos inválidos',()=>{expect(()=>normalizePhone('12345')).toThrow();});
 it('calcula ventana simétrica de una hora desde el instante actual',()=>{const now=new Date('2026-12-14T12:00:00.000Z');const window=reminderWindow(now,24);expect(window.start.toISOString()).toBe('2026-12-15T11:30:00.000Z');expect(window.end.toISOString()).toBe('2026-12-15T12:30:00.000Z');});
 it('reconoce confirmación y solicitud de reagenda',()=>{expect(parseReply('Confirmo!')).toBe('confirm');expect(parseReply('necesito reagendar')).toBe('reschedule');});
});
