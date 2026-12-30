import React from 'react'
import {
  Briefcase,
  Compass,
  GraduationCap,
  Hammer,
  HeartHandshake,
  Landmark,
  Rocket,
  ShieldPlus,
  Sprout,
} from 'lucide-react'

interface Props {
  name: string
  className?: string
  style?: React.CSSProperties
}

export const PersonaIcon: React.FC<Props> = ({ name, className = 'w-5 h-5', style }) => {
  switch (name) {
    case 'graduation-cap':
    case 'student':
      return <GraduationCap className={className} style={style} />
    case 'sprout':
    case 'farmer':
      return <Sprout className={className} style={style} />
    case 'rocket':
    case 'skills':
      return <Rocket className={className} style={style} />
    case 'landmark':
    case 'finance':
      return <Landmark className={className} style={style} />
    case 'heart-handshake':
    case 'women':
      return <HeartHandshake className={className} style={style} />
    case 'briefcase':
    case 'msme':
      return <Briefcase className={className} style={style} />
    case 'hammer':
    case 'worker':
      return <Hammer className={className} style={style} />
    case 'shield-plus':
    case 'senior':
      return <ShieldPlus className={className} style={style} />
    default:
      return <Compass className={className} style={style} />
  }
}
