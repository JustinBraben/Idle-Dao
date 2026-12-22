import React from 'react';
import {
  Anvil,
  Award,
  Backpack,
  BarChart3,
  BookOpen,
  Bot,
  CircleDot,
  Compass,
  Crown,
  Droplets,
  Dumbbell,
  Eye,
  Fish,
  Flag,
  Flame,
  FlaskConical,
  Flower2,
  Footprints,
  Gem,
  Hand,
  Heart,
  Hexagon,
  Leaf,
  Map,
  Moon,
  Mountain,
  Orbit,
  PawPrint,
  Pickaxe,
  ScrollText,
  Settings,
  Shield,
  Shirt,
  Skull,
  Snowflake,
  Sparkles,
  Sprout,
  Stars,
  Store,
  Sun,
  Sword,
  Swords,
  Utensils,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { EquipmentSlot, QuestSpeakerId, SkillId, SkillLoadoutSlot, SpellIconId } from '../types/game';

const SLOT_ICONS = {
  head: Crown,
  talismanPouch: ScrollText,
  chest: Shirt,
  arrayPlate: Hexagon,
  mainHand: Sword,
  offHand: Shield,
  boots: Footprints,
  consumable: FlaskConical,
  companion: PawPrint,
  utility1: Settings,
  utility2: Settings,
  utility3: Settings,
  tool: Wrench,
  gloves: Hand,
};

export const EquipmentSlotIcon: React.FC<{
  slot: EquipmentSlot | SkillLoadoutSlot;
  size?: number;
  color?: string;
}> = ({ slot, size = 21, color = 'rgba(148, 163, 184, 0.52)' }) => {
  if (slot === 'legs') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 3h12l-1.5 18h-3.5l-1-9-1 9H7.5L6 3z" />
      </svg>
    );
  }
  const Icon = SLOT_ICONS[slot];
  return <Icon size={size} strokeWidth={1.7} color={color} />;
};

export const DaoEmblem: React.FC<{ size?: number }> = ({ size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M16 2.5C20 2.5 22.5 6 22.5 9.25C22.5 12.5 20 16 16 16C12 16 9.5 19.5 9.5 22.75C9.5 26 12 29.5 16 29.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <circle cx="16" cy="9.25" r="2.2" fill="currentColor" />
    <circle cx="16" cy="22.75" r="2.2" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const QuestPortrait: React.FC<{ speaker: QuestSpeakerId; size?: number }> = ({
  speaker,
  size = 44,
}) => {
  const palette: Record<
    QuestSpeakerId,
    { bg: string; robe: string; accent: string; hair: string; crest: string }
  > = {
    player: {
      bg: '#132630',
      robe: '#1f6f68',
      accent: '#2dd4bf',
      hair: '#1e293b',
      crest: '#f5c85c',
    },
    elder: {
      bg: '#231e16',
      robe: '#4b5563',
      accent: '#f5c85c',
      hair: '#e2e8f0',
      crest: '#fde68a',
    },
    companion: {
      bg: '#1c2420',
      robe: '#0f766e',
      accent: '#6ee7b7',
      hair: '#3b2418',
      crest: '#34d399',
    },
    sword_saint: {
      bg: '#131d2d',
      robe: '#1e3a5f',
      accent: '#60a5fa',
      hair: '#cbd5e1',
      crest: '#93c5fd',
    },
    emissary: {
      bg: '#241f14',
      robe: '#785a28',
      accent: '#fde68a',
      hair: '#f8fafc',
      crest: '#f5c85c',
    },
    arbiter: {
      bg: '#21142c',
      robe: '#581c87',
      accent: '#c084fc',
      hair: '#f3e8ff',
      crest: '#fb7185',
    },
  };

  const p = palette[speaker];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        borderRadius: 8,
        border: `1.5px solid ${p.accent}88`,
        background: p.bg,
        flexShrink: 0,
      }}
    >
      <circle cx="24" cy="24" r="22" fill={p.bg} />
      <circle cx="24" cy="18" r="13" stroke={p.accent} strokeOpacity="0.28" strokeWidth="1.5" />
      <path d="M8 46C10 35 16 31 24 31C32 31 38 35 40 46H8Z" fill={p.robe} />
      <path d="M18 32L24 41L30 32" stroke={p.accent} strokeWidth="2" strokeLinecap="round" />
      <circle cx="24" cy="20" r="8.5" fill="#e5c1a1" />
      <path
        d="M15.5 19C15.5 13.5 19.5 10.5 24 10.5C28.5 10.5 32.5 13.5 32.5 19C30 15.8 27 14.5 24 14.5C21 14.5 18 15.8 15.5 19Z"
        fill={p.hair}
      />
      <circle cx="24" cy="9.5" r="3" fill={p.hair} />
      <rect x="20.5" y="8.5" width="7" height="2" rx="1" fill={p.crest} />
      {speaker === 'elder' && (
        <path d="M19 25C20 30 22 32 24 33C26 32 28 30 29 25H19Z" fill={p.hair} />
      )}
      <circle cx="21" cy="20.5" r="1.1" fill="#1e293b" />
      <circle cx="27" cy="20.5" r="1.1" fill="#1e293b" />
    </svg>
  );
};

export const SkillIcon: React.FC<{ skill: SkillId; size?: number; color?: string }> = ({
  skill,
  size = 16,
  color,
}) => {
  const props = { size, color };
  switch (skill) {
    case 'vitality':
      return <Heart {...props} />;
    case 'might':
      return <Sword {...props} />;
    case 'fortitude':
      return <Shield {...props} />;
    case 'qiArts':
      return <Flame {...props} />;
    case 'invocation':
      return <Zap {...props} />;
    case 'combatArrays':
      return <Hexagon {...props} />;
    case 'slaughterPath':
      return <Skull {...props} />;
    case 'qiCultivation':
      return <Wind {...props} />;
    case 'bodyCultivation':
      return <Dumbbell {...props} />;
    case 'soulCultivation':
      return <Eye {...props} />;
    case 'farming':
      return <Sprout {...props} />;
    case 'beastTaming':
      return <PawPrint {...props} />;
    case 'herbalism':
      return <Leaf {...props} />;
    case 'fishing':
      return <Fish {...props} />;
    case 'cooking':
      return <Utensils {...props} />;
    case 'mining':
      return <Pickaxe {...props} />;
    case 'forging':
      return <Anvil {...props} />;
    case 'alchemy':
      return <FlaskConical {...props} />;
    case 'inscription':
      return <ScrollText {...props} />;
    case 'arrays':
      return <Hexagon {...props} />;
    case 'puppetry':
      return <Bot {...props} />;
    case 'divination':
      return <Stars {...props} />;
  }
};

export const ItemGlyph: React.FC<{ icon: string; size?: number; color?: string }> = ({
  icon,
  size = 18,
  color,
}) => {
  const props = { size, color };
  switch (icon) {
    case 'herb':
    case 'vine':
      return <Leaf {...props} />;
    case 'seed':
      return <Sprout {...props} />;
    case 'fish':
      return <Fish {...props} />;
    case 'food':
      return <Utensils {...props} />;
    case 'array':
      return <Hexagon {...props} />;
    case 'flag':
      return <Flag {...props} />;
    case 'puppet':
      return <Bot {...props} />;
    case 'divination':
      return <Stars {...props} />;
    case 'tame':
      return <PawPrint {...props} />;
    case 'map':
      return <Map {...props} />;
    case 'lotus':
    case 'flower':
    case 'fruit':
      return <Flower2 {...props} />;
    case 'root':
    case 'mushroom':
      return <Sparkles {...props} />;
    case 'flame_herb':
    case 'incense':
      return <Flame {...props} />;
    case 'ore':
      return <Mountain {...props} />;
    case 'jade':
    case 'crystal':
    case 'gem':
      return <Gem {...props} />;
    case 'ingot':
      return <Anvil {...props} />;
    case 'mote':
    case 'orb':
    case 'core':
    case 'cushion':
      return <CircleDot {...props} />;
    case 'pill_heal':
      return <Heart {...props} />;
    case 'pill_qi':
      return <Sparkles {...props} />;
    case 'pill_bt':
      return <Award {...props} />;
    case 'flask':
      return <FlaskConical {...props} />;
    case 'talisman':
      return <ScrollText {...props} />;
    case 'talisman_ward':
      return <Zap {...props} />;
    case 'sword':
      return <Sword {...props} />;
    case 'robe':
      return <Shield {...props} />;
    case 'crown':
      return <Crown {...props} />;
    case 'boots':
      return <Footprints {...props} />;
    case 'ring':
      return <CircleDot {...props} />;
    default:
      return <Sparkles {...props} />;
  }
};

export const SpellGlyph: React.FC<{ icon: SpellIconId; size?: number; color?: string }> = ({
  icon,
  size = 20,
  color,
}) => {
  const props = { size, color };
  switch (icon) {
    case 'wind':
      return <Wind {...props} />;
    case 'water':
      return <Droplets {...props} />;
    case 'earth':
      return <Mountain {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'lightning':
      return <Zap {...props} />;
    case 'ice':
      return <Snowflake {...props} />;
    case 'sword':
      return <Sword {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'star':
      return <Stars {...props} />;
    case 'void':
      return <Orbit {...props} />;
    case 'blood':
      return <Droplets {...props} />;
    case 'skull':
      return <Skull {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'lotus':
      return <Flower2 {...props} />;
    case 'cosmos':
      return <Sparkles {...props} />;
  }
};

export const NavIcons = {
  BookOpen,
  Compass,
  Shirt,
  Backpack,
  Store,
  Swords,
  Settings,
  BarChart3,
};
