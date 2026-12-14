import cron from 'node-cron';
import type { AppointmentRepository } from '../db/appointments.js';
import type { WhatsAppProvider } from '../providers/whatsapp/WhatsAppProvider.js';
import type { Environment } from '../config/env.js';
import { reminderWindow } from '../domain/appointment.js';
import { formatStudioDate } from '../utils/date.js';
import type Database from 'better-sqlite3';
export function reminderText(a:{client_name:string;appointment_at_utc:string;concept:string},env:Environment):string {
 return `Hola ${a.client_name}, te recordamos tu cita en ${env.STUDIO_NAME} el ${formatStudioDate(a.appointment_at_utc,env.STUDIO_TIMEZONE)}. Concepto: ${a.concept}. Responde 1 para confirmar o 2 para reagendar.`;
}
export async function runReminderBatch(repo:AppointmentRepository,provider:WhatsAppProvider,env:Environment,db:Database.Database,now=new Date()):Promise<number> {
 const window=reminderWindow(now,env.REMINDER_HOURS_BEFORE); let sent=0;
 for(const appointment of repo.eligibleReminders(window.start,window.end,now)) {
  const claimed=db.transaction(()=>repo.claimReminder(appointment.id,now,10*60*1000))(); if(!claimed) continue;
  try {
   const result=await provider.sendMessage(appointment.phone_e164,reminderText(appointment,env));
   db.transaction(()=>{repo.update(appointment.id,{status:'reminded',reminder_sent_at_utc:new Date().toISOString()});db.prepare("UPDATE appointments SET reminder_lock_until_utc=NULL,last_reminder_error=NULL WHERE id=?").run(appointment.id);db.prepare("INSERT INTO message_logs(id,appointment_id,direction,message_type,status,provider_message_id,created_at_utc) VALUES(lower(hex(randomblob(16))),?,'outbound','reminder','sent',?,?)").run(appointment.id,result.providerMessageId,new Date().toISOString());})(); sent++;
  } catch(error) {
   const retryAt = new Date(now.getTime() + (2 ** appointment.reminder_attempts) * 15 * 60 * 1000).toISOString();
   db.prepare('UPDATE appointments SET reminder_lock_until_utc=?,last_reminder_error=?,updated_at_utc=? WHERE id=?').run(retryAt,error instanceof Error?error.message:'Error de envío',new Date().toISOString(),appointment.id);
   db.prepare("INSERT INTO message_logs(id,appointment_id,direction,message_type,status,error_detail,created_at_utc) VALUES(lower(hex(randomblob(16))),?,'outbound','reminder','failed',?,?)").run(appointment.id,error instanceof Error?error.message:'Error de envío',new Date().toISOString());
   if (appointment.reminder_attempts+1 >= 3 && env.STUDIO_OWNER_PHONE) await provider.sendMessage(env.STUDIO_OWNER_PHONE,`No se pudo enviar el recordatorio tras 3 intentos para ${appointment.client_name}, ${appointment.phone_e164}, cita ${appointment.appointment_at_utc}.`).catch(()=>undefined);
  }
 }
 return sent;
}
export function startReminderScheduler(repo:AppointmentRepository,provider:WhatsAppProvider,env:Environment,db:Database.Database):void {
 cron.schedule('*/15 * * * *',()=>{void runReminderBatch(repo,provider,env,db);},{timezone:env.STUDIO_TIMEZONE});
}
