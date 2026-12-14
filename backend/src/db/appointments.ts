import type Database from 'better-sqlite3';
import { randomUUID } from 'node:crypto';
import type { AppointmentStatus } from '../domain/appointment.js';
export interface Appointment {
 id: string; client_name: string; phone_e164: string; appointment_at_utc: string; concept: string; deposit_amount: number;
 status: AppointmentStatus; reminder_sent_at_utc: string | null; reminder_lock_until_utc: string | null; reminder_attempts: number;
 last_reminder_error: string | null; confirmed_at_utc: string | null; reschedule_requested_at_utc: string | null;
 client_last_reply: string | null; created_at_utc: string; updated_at_utc: string;
}
export class AppointmentRepository {
 constructor(private readonly db: Database.Database) {}
 create(input: {client_name:string;phone_e164:string;appointment_at_utc:string;concept:string;deposit_amount:number}): Appointment {
  const now = new Date().toISOString(), id = randomUUID();
  this.db.prepare(`INSERT INTO appointments(id,client_name,phone_e164,appointment_at_utc,concept,deposit_amount,status,created_at_utc,updated_at_utc) VALUES(?,?,?,?,?,?,'pending',?,?)`).run(id,input.client_name,input.phone_e164,input.appointment_at_utc,input.concept,input.deposit_amount,now,now);
  return this.get(id)!;
 }
 get(id: string): Appointment | undefined { return this.db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as Appointment | undefined; }
 list(filter: string, timezone = 'UTC'): Appointment[] {
  if (filter === 'today') {
   const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
   return (this.db.prepare('SELECT * FROM appointments ORDER BY appointment_at_utc').all() as Appointment[]).filter((appointment) => new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(appointment.appointment_at_utc)) === today);
  }
  if (filter === 'needs_attention') return this.db.prepare("SELECT * FROM appointments WHERE status IN ('reschedule_requested','pending') ORDER BY appointment_at_utc").all() as Appointment[];
  if (filter === 'upcoming') return this.db.prepare("SELECT * FROM appointments WHERE status NOT IN ('cancelled','completed') AND appointment_at_utc >= ? ORDER BY appointment_at_utc").all(new Date().toISOString()) as Appointment[];
  return this.db.prepare('SELECT * FROM appointments ORDER BY appointment_at_utc').all() as Appointment[];
 }
 update(id:string, fields:Partial<Pick<Appointment,'client_name'|'phone_e164'|'appointment_at_utc'|'concept'|'deposit_amount'|'status'|'reminder_sent_at_utc'|'confirmed_at_utc'|'reschedule_requested_at_utc'|'client_last_reply'>>): Appointment | undefined {
  const allowed = Object.keys(fields) as (keyof typeof fields)[];
  if (allowed.length) { const assignments=allowed.map(k=>`${k}=@${k}`).join(','); this.db.prepare(`UPDATE appointments SET ${assignments}, updated_at_utc=@updated_at_utc WHERE id=@id`).run({...fields,id,updated_at_utc:new Date().toISOString()}); }
  return this.get(id);
 }
 claimReminder(id:string, now:Date, lockMs:number): boolean {
  const lockUntil=new Date(now.getTime()+lockMs).toISOString();
  return this.db.prepare(`UPDATE appointments SET reminder_lock_until_utc=?, reminder_attempts=reminder_attempts+1, updated_at_utc=? WHERE id=? AND status='pending' AND reminder_sent_at_utc IS NULL AND reminder_attempts<3 AND (reminder_lock_until_utc IS NULL OR reminder_lock_until_utc<=?)`).run(lockUntil,now.toISOString(),id,now.toISOString()).changes===1;
 }
 eligibleReminders(start:Date,end:Date,now:Date): Appointment[] {
  return this.db.prepare(`SELECT * FROM appointments WHERE status='pending' AND reminder_sent_at_utc IS NULL AND reminder_attempts<3 AND appointment_at_utc BETWEEN ? AND ? AND (reminder_lock_until_utc IS NULL OR reminder_lock_until_utc<=?)`).all(start.toISOString(),end.toISOString(),now.toISOString()) as Appointment[];
 }
}
