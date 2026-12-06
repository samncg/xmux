import {
  GraduationCap, BedDouble, Utensils, Trophy, Building2, Landmark, DoorOpen, Bus, Store,
  Cpu, Code2, Music, Mountain, Camera, Heart, Mic, Globe, Sparkles, type LucideIcon,
} from 'lucide-react';
import type { Category } from '../data/places';

export const CATEGORY_ICON: Record<Category, LucideIcon> = {
  academic: GraduationCap,
  residential: BedDouble,
  food: Utensils,
  sports: Trophy,
  facility: Building2,
  landmark: Landmark,
  gate: DoorOpen,
  transport: Bus,
  offcampus: Store,
};

export const CLUB_ICON: Record<string, LucideIcon> = {
  cpu: Cpu, code: Code2, music: Music, trophy: Trophy, mountain: Mountain, camera: Camera, heart: Heart, mic: Mic, globe: Globe, sparkles: Sparkles,
};
