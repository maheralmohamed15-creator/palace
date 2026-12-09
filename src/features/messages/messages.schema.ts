import { z } from 'zod';
import { MessageStatus, type SupportedLang } from '@/src/domain/enums';
import { toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export const contactMessageFormSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(5).max(30),
  email: z
    .string()
    .trim()
    .max(120)
    .refine((v) => v === '' || z.string().email().safeParse(v).success, {
      message: 'errors:validation.invalidEmail',
    }),
  message: z.string().trim().min(5).max(2000),
  honeypot: z.string().max(200),
});

export type ContactMessageInput = z.infer<typeof contactMessageFormSchema>;

export interface GuestMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  lang: SupportedLang;
  status: MessageStatus;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseGuestMessage(id: string, raw: Record<string, unknown>): GuestMessage {
  const status = Object.values(MessageStatus).includes(raw.status as MessageStatus)
    ? (raw.status as MessageStatus)
    : MessageStatus.NEW;
  return {
    id,
    name: typeof raw.name === 'string' ? raw.name : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    message: typeof raw.message === 'string' ? raw.message : '',
    lang: raw.lang === 'en' ? 'en' : 'ar',
    status,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}
