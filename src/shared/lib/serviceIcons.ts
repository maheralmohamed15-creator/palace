import {
  Wifi,
  Car,
  Coffee,
  ConciergeBell,
  ShieldCheck,
  Sparkles,
  Utensils,
  Dumbbell,
  Waves,
  Shirt,
  Plane,
  Briefcase,
  Wind,
  Tv,
  KeyRound,
  HeartHandshake,
  Clock,
  BedDouble,
  MapPin,
  PhoneCall,
  type LucideIcon,
} from 'lucide-react';

export const SERVICE_ICON_MAP = {
  wifi: Wifi,
  parking: Car,
  breakfast: Coffee,
  concierge: ConciergeBell,
  security: ShieldCheck,
  housekeeping: Sparkles,
  dining: Utensils,
  fitness: Dumbbell,
  pool: Waves,
  laundry: Shirt,
  transfer: Plane,
  business: Briefcase,
  ac: Wind,
  tv: Tv,
  checkin: KeyRound,
  hospitality: HeartHandshake,
  clock: Clock,
  room: BedDouble,
  location: MapPin,
  support: PhoneCall,
} as const satisfies Record<string, LucideIcon>;

export type ServiceIconKey = keyof typeof SERVICE_ICON_MAP;

export const ALLOWED_SERVICE_ICONS = Object.keys(SERVICE_ICON_MAP) as ServiceIconKey[];

export function getServiceIcon(key: string): LucideIcon {
  if (key in SERVICE_ICON_MAP) {
    return SERVICE_ICON_MAP[key as ServiceIconKey];
  }
  return ConciergeBell;
}
