import {
  Camera,
  Clapperboard,
  Gamepad2,
  Hash,
  Languages,
  Lightbulb,
  PlaySquare,
  ScrollText,
  Type,
  Video,
} from 'lucide-react';
import type { ToolDefinition } from '../types/reelboost';

interface ToolIconProps {
  name: ToolDefinition['iconName'];
  className?: string;
}

export function ToolIcon({ name, className = 'h-5 w-5' }: ToolIconProps) {
  switch (name) {
    case 'instagram':
      return <Camera className={className} />;
    case 'facebook':
      return <Clapperboard className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'hash':
      return <Hash className={className} />;
    case 'scroll':
      return <ScrollText className={className} />;
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'type':
      return <Type className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'youtube':
      return <PlaySquare className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    default:
      return <Clapperboard className={className} />;
  }
}
