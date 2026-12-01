import {
  Baby,
  Bath,
  BedDouble,
  Briefcase,
  Building2,
  Car,
  Cctv,
  CircleDot,
  Coffee,
  ConciergeBell,
  Dumbbell,
  Flame,
  Flower2,
  Footprints,
  Shield,
  Shirt,
  Sofa,
  Sparkles,
  Sun,
  Trees,
  Trophy,
  Users,
  UtensilsCrossed,
  Waves,
  Wifi,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import type { FC } from 'react'

/** Lucide has no dedicated volleyball glyph in all versions — use a clean circle-dot sports mark. */
const iconMap: Record<string, LucideIcon> = {
  waves: Waves,
  flame: Flame,
  coffee: Coffee,
  bath: Bath,
  shirt: Shirt,
  dumbbell: Dumbbell,
  trophy: Trophy,
  trees: Trees,
  sparkles: Sparkles,
  car: Car,
  shield: Shield,
  building2: Building2,
  utensilscrossed: UtensilsCrossed,
  utensils: UtensilsCrossed,
  beddouble: BedDouble,
  bed: BedDouble,
  wifi: Wifi,
  conciergebell: ConciergeBell,
  bell: ConciergeBell,
  users: Users,
  meeting: Users,
  wind: Wind,
  airconditioning: Wind,
  showerhead: Bath,
  shower: Bath,
  cctv: Cctv,
  security: Cctv,
  circledot: CircleDot,
  basketball: CircleDot,
  tennis: Trophy,
  volleyball: CircleDot,
  footprints: Footprints,
  walking: Footprints,
  flower2: Flower2,
  landscaped: Flower2,
  baby: Baby,
  children: Baby,
  sofa: Sofa,
  lounge: Sofa,
  sun: Sun,
  outdoor: Sun,
  briefcase: Briefcase,
  business: Briefcase,
}

export const SERVICE_ICON_OPTIONS = [
  'UtensilsCrossed',
  'BedDouble',
  'Car',
  'Wifi',
  'ConciergeBell',
  'Users',
  'Wind',
  'Bath',
  'Cctv',
  'Trophy',
  'CircleDot',
  'Footprints',
  'Flower2',
  'Baby',
  'Sofa',
  'Trees',
  'Sun',
  'Briefcase',
  'Waves',
  'Flame',
  'Coffee',
  'Shirt',
  'Dumbbell',
  'Shield',
  'Sparkles',
  'Building2',
] as const

export type ServiceIconName = (typeof SERVICE_ICON_OPTIONS)[number]

interface ServiceIconProps {
  name?: string | null
  className?: string
}

const ServiceIcon: FC<ServiceIconProps> = ({ name, className = 'h-6 w-6' }) => {
  const key = (name ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
  const Icon = iconMap[key] ?? Sparkles
  return <Icon className={className} aria-hidden="true" />
}

export default ServiceIcon
