import { createHmac, timingSafeEqual } from 'node:crypto';
export function validSignature(raw:Buffer,signature:string|string[]|undefined,secret:string):boolean {
 const value = Array.isArray(signature) ? signature[0] : signature;
 if(!value?.startsWith('sha256=')) return false;
 const expected=Buffer.from(`sha256=${createHmac('sha256',secret).update(raw).digest('hex')}`);
 const received=Buffer.from(value);
 return expected.length===received.length && timingSafeEqual(expected,received);
}
