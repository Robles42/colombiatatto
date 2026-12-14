export interface WhatsAppIncomingMessage {
  id: string;
  from: string;
  text: { body: string };
}

export function isIncomingMessage(value: unknown): value is WhatsAppIncomingMessage {
  if (!value || typeof value !== 'object') return false;
  const message = value as Record<string, unknown>;
  const text = message.text as Record<string, unknown> | undefined;
  return typeof message.id === 'string' && typeof message.from === 'string' && typeof text?.body === 'string';
}
