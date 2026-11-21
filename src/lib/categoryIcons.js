// One icon per report category (see CATEGORIES in mockData.js), so the picker is quick to scan.
import {
  Accessibility, CircleHelp, Droplets, Hammer, HardHat, Monitor, Presentation, SprayCan, Wifi, Wind, Zap,
} from 'lucide-react';

export const CATEGORY_ICONS = {
  'Facility Damage': Hammer,
  'Electrical Issue': Zap,
  'Plumbing Issue': Droplets,
  'Sanitation Concern': SprayCan,
  'Classroom Equipment': Presentation,
  'IT Equipment': Monitor,
  'Internet or Network': Wifi,
  'Air Conditioning or Ventilation': Wind,
  'Safety Concern': HardHat,
  'Accessibility Concern': Accessibility,
  Other: CircleHelp,
};

export function categoryIcon(category) {
  return CATEGORY_ICONS[category] || CircleHelp;
}
