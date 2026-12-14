import type { WhatsAppProvider } from './WhatsAppProvider.js';
export class CloudApiWhatsAppProvider implements WhatsAppProvider {
 constructor(private readonly phoneNumberId:string, private readonly accessToken:string) {}
 async sendMessage(to:string,text:string):Promise<{providerMessageId:string}> {
  if (!this.phoneNumberId || !this.accessToken) throw new Error('Falta configurar WhatsApp Cloud API');
  const response=await fetch(`https://graph.facebook.com/v21.0/${this.phoneNumberId}/messages`,{method:'POST',headers:{Authorization:`Bearer ${this.accessToken}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',to:to.replace('+',''),type:'text',text:{body:text}})});
  const data=await response.json() as {messages?:{id:string}[];error?:{message:string}};
  if(!response.ok) throw new Error(data.error?.message ?? `WhatsApp respondió ${response.status}`);
  return {providerMessageId:data.messages?.[0]?.id ?? ''};
 }
}
