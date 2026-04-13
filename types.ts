
export interface MaterialSample {
  id: string;
  name: string;
  description: string; // Used for AI prompting
  colorHex: string; // Visual representation
  previewUrl?: string; // If we generate a texture patch
  box2d?: number[]; // [ymin, xmin, ymax, xmax]
}

export interface SavedMaterialBoard {
  id: string;
  name: string;
  imageUrl: string;
  materials: MaterialSample[];
  createdAt: number;
}

export enum AppState {
  IDLE = 'IDLE',
  ANALYZING_BOARD = 'ANALYZING_BOARD',
  REMOVING_MATERIAL = 'REMOVING_MATERIAL',
  APPLYING_MATERIAL = 'APPLYING_MATERIAL',
  ERROR = 'ERROR'
}

export enum AppMode {
  REFERENCE_TO_DIFFUSE = 'REFERENCE_TO_DIFFUSE',
  DIFFUSE_TO_PBR = 'DIFFUSE_TO_PBR'
}

export enum ModelType {
  PRO = 'PRO',
  FLASH = 'FLASH'
}

export type MaterialType = 'Fabric' | 'Wood' | 'Stone' | 'Concrete' | 'Leather' | 'Metal' | 'Plaster' | 'Tile';
export type Language = 'EN' | 'VN';
export type Resolution = '1K' | '2K' | '4K';
export type Theme = 'blue' | 'orange';

export interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  temperature: number;
  offsetX: number;
  offsetY: number;
}

export interface PBRMap {
  id: string;
  name: string;
  nameVN: string;
  suffix: string;
  url: string | null;
  loading: boolean;
  error: string | null;
  selected: boolean;
  adjustments: ImageAdjustments;
}

export interface HistoryItem {
  id: string;
  name: string;
  timestamp: number;
  maps: PBRMap[];
}

export interface PBRState {
  isLanding: boolean;
  language: Language;
  theme: Theme;
  mode: AppMode;
  model: ModelType;
  resolution: Resolution;
  selectedMaterial: MaterialType;
  sourceImage: string | null;
  materialName: string;
  isGenerating: boolean;
  maps: PBRMap[];
  activeMapId: string;
  history: HistoryItem[];
}

export interface ProcessingHistory {
  original: string | null;
  removed: string | null;
  final: string | null;
}
