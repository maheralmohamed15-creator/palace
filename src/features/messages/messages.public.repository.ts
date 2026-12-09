import { addDoc, collection, serverTimestamp } from 'firebase/firestore/lite';
import { publicDb } from '@/src/app/config/firebase.public';
import { MessageStatus, type SupportedLang } from '@/src/domain/enums';
import { mapFirebaseError, OperationType } from '@/src/shared/errors/mapFirebaseError';
import { type ContactMessageInput } from './messages.schema';

export async function submitContactMessage(
  input: ContactMessageInput,
  lang: SupportedLang,
): Promise<void> {
  try {
    await addDoc(collection(publicDb, 'messages'), {
      name: input.name.trim().slice(0, 100),
      phone: input.phone.trim().slice(0, 30),
      email: input.email?.trim().slice(0, 120) ?? '',
      message: input.message.trim().slice(0, 2000),
      lang,
      status: MessageStatus.NEW,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw mapFirebaseError(error, { operationType: OperationType.CREATE, path: 'messages' });
  }
}
