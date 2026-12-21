import { QiMeditationTheme } from '../types/game';

export const STARTER_QI_MANUAL_ID = 'manual_qi_azure_cloud';

export const QI_MANUAL_IDS: string[] = [
  'manual_qi_azure_cloud',
  'manual_qi_five_elements',
  'manual_qi_core_lotus',
  'manual_qi_void_refinement',
  'manual_qi_nine_heavens',
  'manual_qi_emperor_radiance',
  'manual_qi_star_sea',
  'manual_qi_creation_origin',
];

export const QI_MANUAL_BY_ACTION_ID: Record<string, string> = {
  med_azure_cloud: 'manual_qi_azure_cloud',
  med_five_elements: 'manual_qi_five_elements',
  med_foundation_lotus: 'manual_qi_core_lotus',
  med_void_refinement: 'manual_qi_void_refinement',
  med_starlight_sutra: 'manual_qi_nine_heavens',
  med_golden_sun: 'manual_qi_emperor_radiance',
  med_void_sovereign: 'manual_qi_star_sea',
  med_dao_ancestor: 'manual_qi_creation_origin',
};

export const QI_ACTION_BY_MANUAL_ID: Record<string, string> = {
  manual_qi_azure_cloud: 'med_azure_cloud',
  manual_qi_five_elements: 'med_five_elements',
  manual_qi_core_lotus: 'med_foundation_lotus',
  manual_qi_void_refinement: 'med_void_refinement',
  manual_qi_nine_heavens: 'med_starlight_sutra',
  manual_qi_emperor_radiance: 'med_golden_sun',
  manual_qi_star_sea: 'med_void_sovereign',
  manual_qi_creation_origin: 'med_dao_ancestor',
};

export const QI_MEDITATION_THEME_META: Record<
  QiMeditationTheme,
  { label: string; primary: string; secondary: string; glow: string }
> = {
  azure_mist: {
    label: 'Azure Mist Flow',
    primary: '#2dd4bf',
    secondary: '#5eead4',
    glow: 'rgba(45, 212, 191, 0.34)',
  },
  five_elements: {
    label: 'Five-Element Orbit',
    primary: '#34d399',
    secondary: '#f59e0b',
    glow: 'rgba(52, 211, 153, 0.34)',
  },
  golden_lotus: {
    label: 'Golden Core Lotus',
    primary: '#f5c85c',
    secondary: '#fbbf24',
    glow: 'rgba(245, 200, 92, 0.38)',
  },
  void_vortex: {
    label: 'Spatial Void Vortex',
    primary: '#a78bfa',
    secondary: '#6366f1',
    glow: 'rgba(167, 139, 250, 0.38)',
  },
  celestial_thunder: {
    label: 'Nine-Heavens Thunder',
    primary: '#38bdf8',
    secondary: '#7dd3fc',
    glow: 'rgba(56, 189, 248, 0.4)',
  },
  imperial_sun: {
    label: 'Imperial Solar Corona',
    primary: '#fb923c',
    secondary: '#f5c85c',
    glow: 'rgba(251, 146, 60, 0.42)',
  },
  star_sea: {
    label: 'Primordial Star Sea',
    primary: '#818cf8',
    secondary: '#38bdf8',
    glow: 'rgba(129, 140, 248, 0.42)',
  },
  creation_dao: {
    label: 'Genesis Dao Wheel',
    primary: '#f472b6',
    secondary: '#f5c85c',
    glow: 'rgba(244, 114, 182, 0.42)',
  },
};

export function getQiManualIdForAction(actionId: string): string | null {
  return QI_MANUAL_BY_ACTION_ID[actionId] ?? null;
}

export function getQiActionIdForManual(manualId: string): string {
  return QI_ACTION_BY_MANUAL_ID[manualId] ?? 'med_azure_cloud';
}
