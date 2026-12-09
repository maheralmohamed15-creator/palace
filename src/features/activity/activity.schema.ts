import { ActivityAction, EntityType } from '@/src/domain/enums';
import { toDateSafe } from '@/src/shared/lib/schemaPrimitives';

export interface ActivityActor {
  uid: string;
  userName: string;
}

export interface ActivityLogEntry {
  id: string;
  uid: string;
  userName: string;
  action: ActivityAction;
  entity: EntityType;
  entityId: string;
  summary: string;
  createdAt: Date | null;
}

export function parseActivityLogEntry(id: string, raw: Record<string, unknown>): ActivityLogEntry {
  const action = Object.values(ActivityAction).includes(raw.action as ActivityAction)
    ? (raw.action as ActivityAction)
    : ActivityAction.UPDATE;
  const entity = Object.values(EntityType).includes(raw.entity as EntityType)
    ? (raw.entity as EntityType)
    : EntityType.SETTINGS;

  return {
    id,
    uid: typeof raw.uid === 'string' ? raw.uid : '',
    userName: typeof raw.userName === 'string' ? raw.userName : '',
    action,
    entity,
    entityId: typeof raw.entityId === 'string' ? raw.entityId : '',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    createdAt: toDateSafe(raw.createdAt),
  };
}
