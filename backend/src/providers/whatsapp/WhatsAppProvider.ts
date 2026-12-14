export interface WhatsAppProvider {
 sendMessage(to: string, text: string): Promise<{ providerMessageId: string }>;
}
