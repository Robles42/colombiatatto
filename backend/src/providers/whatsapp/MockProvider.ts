import { randomUUID } from 'node:crypto';
import type { WhatsAppProvider } from './WhatsAppProvider.js';
export class MockWhatsAppProvider implements WhatsAppProvider {
 readonly sent:{to:string;text:string}[]=[];
 async sendMessage(to:string,text:string):Promise<{providerMessageId:string}> { this.sent.push({to,text}); return {providerMessageId:randomUUID()}; }
}
