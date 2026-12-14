import type { WhatsAppProvider } from './WhatsAppProvider.js';
export class EvolutionQrWhatsAppProvider implements WhatsAppProvider {
 constructor(private readonly baseUrl:string,private readonly apiKey:string,private readonly instance:string) {}
 async sendMessage(to:string,text:string):Promise<{providerMessageId:string}> {
  const response=await fetch(`${this.baseUrl}/message/sendText/${encodeURIComponent(this.instance)}`,{method:'POST',headers:{apikey:this.apiKey,'Content-Type':'application/json'},body:JSON.stringify({number:to.replace('+',''),text})});
  const data=await response.json() as {key?:{id?:string};message?:string};
  if(!response.ok) throw new Error(data.message ?? `Evolution API respondió ${response.status}`);
  return {providerMessageId:data.key?.id ?? ''};
 }
}
