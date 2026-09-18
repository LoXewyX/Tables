import {
  Building2,
  ChefHat,
  Heart,
  Martini,
  Music,
  PartyPopper,
  Star,
  Users,
  Utensils,
  Wine,
} from "lucide-preact";

import type { RoomIconName } from "./types";

const ROOM_ICONS = {
  users: Users,
  utensils: Utensils,
  wine: Wine,
  martini: Martini,
  party: PartyPopper,
  music: Music,
  building: Building2,
  chef: ChefHat,
  heart: Heart,
  star: Star,
} satisfies Record<RoomIconName, typeof Users>;

export const ROOM_ICON_ENTRIES = Object.entries(ROOM_ICONS) as [
  RoomIconName,
  (typeof ROOM_ICONS)[RoomIconName],
][];

export function getIconComponent(icon: RoomIconName) {
  return ROOM_ICONS[icon];
}
