import { z } from 'zod';
import { Role } from '@/src/domain/enums';
import { toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export const createUserFormSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email('errors:validation.invalidEmail').max(120),
  password: z.string().min(8).max(100),
  role: z.nativeEnum(Role),
});

export type CreateUserInput = z.infer<typeof createUserFormSchema>;

export interface StaffUser {
  uid: string;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export function parseStaffUser(uid: string, raw: Record<string, unknown>): StaffUser {
  const role = Object.values(Role).includes(raw.role as Role) ? (raw.role as Role) : Role.RECEPTION;
  return {
    uid,
    email: typeof raw.email === 'string' ? raw.email : '',
    name: typeof raw.name === 'string' ? raw.name : '',
    role,
    active: raw.active === true,
    createdAt: toDateSafe(raw.createdAt),
    updatedAt: toDateSafe(raw.updatedAt),
  };
}
