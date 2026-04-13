
import React, { useState, useRef, useEffect, MouseEvent, useCallback } from 'react';
import { Upload, X, Check, Image as ImageIcon, Layers, RefreshCw, Wand2, ArrowRight, History, Save, Edit2, PenTool, Eraser, Download, Maximize, Minimize, Square, MousePointer2, PlusCircle, LayoutGrid, Circle } from 'lucide-react';
import { 
  Square3Stack3DIcon, 
  PhotoIcon, 
  ArrowDownTrayIcon, 
  SparklesIcon,
  TrashIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  ArrowRightIcon as ArrowRightHero,
  BeakerIcon,
  CloudArrowUpIcon,
  AdjustmentsHorizontalIcon,
  SunIcon,
  ArrowPathIcon,
  SwatchIcon,
  PaintBrushIcon,
  ClockIcon,
  ScissorsIcon,
  XMarkIcon,
  ArrowsRightLeftIcon,
  ArrowsUpDownIcon
} from '@heroicons/react/24/outline';
import { MATERIAL_TYPES, LOCATION_TYPES } from './constants';
import { removeMaterialFromImage, analyzeMaterialBoard, applyMaterialToImage, generatePBRMap, GeminiService } from './services/geminiService';
import { MaterialSample, AppState, ProcessingHistory, SavedMaterialBoard, AppMode, ModelType, MaterialType, PBRMap, Language, Resolution, ImageAdjustments, Theme, HistoryItem, PBRState } from './types';
import { LoadingSpinner } from './components/LoadingSpinner';

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  temperature: 0,
  offsetX: 0,
  offsetY: 0,
};

const INITIAL_MAPS: PBRMap[] = [
  { id: 'albedo', name: 'Albedo', nameVN: 'Albedo', suffix: 'albedo', url: null, loading: false, error: null, selected: true, adjustments: { ...DEFAULT_ADJUSTMENTS } },
  { id: 'roughness', name: 'Roughness', nameVN: 'Độ Nhám', suffix: 'roughness', url: null, loading: false, error: null, selected: true, adjustments: { ...DEFAULT_ADJUSTMENTS } },
  { id: 'normal', name: 'Normal', nameVN: 'Pháp Tuyến', suffix: 'normal', url: null, loading: false, error: null, selected: true, adjustments: { ...DEFAULT_ADJUSTMENTS } },
  { id: 'height', name: 'Height', nameVN: 'Gồ Ghề', suffix: 'height', url: null, loading: false, error: null, selected: true, adjustments: { ...DEFAULT_ADJUSTMENTS } },
  { id: 'ao', name: 'AO', nameVN: 'Bóng Kẽ', suffix: 'ao', url: null, loading: false, error: null, selected: true, adjustments: { ...DEFAULT_ADJUSTMENTS } },
  { id: 'metalness', name: 'Metalness', nameVN: 'Kim Loại', suffix: 'metalness', url: null, loading: false, error: null, selected: false, adjustments: { ...DEFAULT_ADJUSTMENTS } },
];

const MATERIAL_OPTIONS: MaterialType[] = ['Fabric', 'Wood', 'Stone', 'Concrete', 'Leather', 'Metal', 'Plaster', 'Tile'];

const TRANSLATIONS = {
  EN: {
    heroTitle: "TEXTURE LAB",
    heroSubtitle: "KAI-STUDIO INTERNAL DISTRIBUTION",
    heroTag: "AI-POWERED ARCHITECTURAL RENDERING SYSTEM V1.0",
    getStarted: "START EXPERIENCE",
    copyright: "© 2026 KAI-Studio TextureLab. All Rights Reserved.",
    sidebarTitle: "TEXTURE LAB",
    processMode: "Process Mode",
    aiModel: "AI Neural Engine",
    bananaPro: "Banana Pro (High Qual)",
    bananaFree: "Banana Free (Fast)",
    materialCat: "Material Category",
    inputAsset: "Input Asset",
    clickToUpload: "Click to upload / Drop image here",
    matName: "Material Name",
    generateAlbedo: "Generate Master Albedo",
    generatePBR: "Generate PBR Maps",
    generateSelected: "Generate Secondary Maps",
    prodGrid: "TEXTURE VIEWPORT",
    reviewDesc: "Fine-tune and export your seamless maps",
    downloadAll: "Export Full Project",
    awaiting: "Awaiting Albedo Master",
    ready: "Ready",
    processing: "Processing...",
    step1: "Step 1: Albedo",
    step2: "Step 2: PBR Maps",
    adjustments: "Color Adjust",
    brightness: "Brightness",
    contrast: "Contrast",
    saturation: "Saturation",
    temperature: "Temp / WB",
    resolution: "Resolution",
    reset: "Reset All",
    download: "Export Map",
    history: "Production History",
    historyEmpty: "No textures generated yet.",
    historyClear: "Clear History",
    cropTitle: "Adjust Texture Area",
    cropConfirm: "Apply Crop",
    cropCancel: "Use Original",
    dragHint: "Drag to move • Corner to resize",
    offsetTitle: "Seamless Check (Offset)",
    offsetX: "Horizontal Shift",
    offsetY: "Vertical Shift",
    resetOffset: "Reset Offset",
    safetyError: "Engine Filter",
    safetyAction: "Pattern generation failed or safety triggered. Try a different crop or material."
  },
  VN: {
    heroTitle: "TEXTURE LAB",
    heroSubtitle: "LƯU HÀNH NỘI BỘ KAI-STUDIO",
    heroTag: "AI-POWERED ARCHITECTURAL RENDERING SYSTEM V1.0",
    getStarted: "BẮT ĐẦU TRẢI NGHIỆM",
    copyright: "© 2026 KAI-Studio TextureLab. Bản quyền thuộc về KAI-STUDIO.",
    sidebarTitle: "TEXTURE LAB",
    processMode: "Chế Độ Xử Lý",
    aiModel: "Mô Hình AI",
    bananaPro: "Banana Pro (Chất lượng)",
    bananaFree: "Banana Free (Tốc độ)",
    materialCat: "Loại Vật Liệu",
    inputAsset: "Dữ Liệu Đầu Vào",
    clickToUpload: "Bấm để tải / Kéo thả ảnh vào đây",
    matName: "Tên Vật Liệu",
    generateAlbedo: "Khởi Tạo Albedo Gốc",
    generatePBR: "Khởi Tạo PBR Maps",
    generateSelected: "Tạo Map PBR Đã Chọn",
    prodGrid: "KHUNG XEM TEXTURE",
    reviewDesc: "Hiệu chỉnh và xuất các bản đồ seamless",
    downloadAll: "Xuất Toàn Bộ Dự Án",
    awaiting: "Đang chờ Albedo gốc",
    ready: "Sẵn Sàng",
    processing: "Đang xử lý...",
    step1: "Bước 1: Albedo",
    step2: "Bước 2: PBR Maps",
    adjustments: "Chỉnh Màu",
    brightness: "Độ Sáng",
    contrast: "Tương Phản",
    saturation: "Bão Hòa",
    temperature: "Cân Bằng",
    resolution: "Độ Phân Giải",
    reset: "Đặt Lại",
    download: "Xuất Ảnh",
    history: "Lịch Sử Khởi Tạo",
    historyEmpty: "Chưa có texture nào được tạo.",
    historyClear: "Xóa Lịch Sử",
    cropTitle: "Căn Chỉnh Vùng Texture",
    cropConfirm: "Xác Nhận Cắt",
    cropCancel: "Dùng Ảnh Gốc",
    dragHint: "Kéo để di chuyển • Góc để thay đổi kích thước",
    offsetTitle: "Kiểm Tra Seamless (Offset)",
    offsetX: "Dịch Ngang",
    offsetY: "Dịch Dọc",
    resetOffset: "Đặt Lại Vị Trí",
    safetyError: "Lỗi Xử Lý AI",
    safetyAction: "Không thể tạo pattern hoặc bộ lọc an toàn đã kích hoạt. Hãy thử vùng cắt khác."
  }
};

interface CropState {
  x: number;
  y: number;
  width: number;
  height: number;
}

const App: React.FC = () => {
  // Navigation
  const [activeTab, setActiveTab] = useState<'selection' | 'creation'>('selection');

  // Application State
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Images - Selection Tab
  const [history, setHistory] = useState<ProcessingHistory>({
    original: null,
    removed: null,
    final: null,
  });

  // Settings - Selection Tab
  const [selectedRemoveType, setSelectedRemoveType] = useState<string>(MATERIAL_TYPES[0].id);
  const [selectedLocation, setSelectedLocation] = useState<string>(LOCATION_TYPES[0].id);
  
  // Custom Inputs - Selection Tab
  const [customMaterialText, setCustomMaterialText] = useState('');
  const [customLocationText, setCustomLocationText] = useState('');
  
  // Drawing State - Selection Tab
  const [polygonPoints, setPolygonPoints] = useState<{x: number, y: number}[]>([]);
  
  // Material Board Logic - Selection Tab
  const [savedBoards, setSavedBoards] = useState<SavedMaterialBoard[]>([]);
  const [currentBoardId, setCurrentBoardId] = useState<string | null>(null);
  
  // Renaming State - Selection Tab
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState('');

  const [selectedMaterialSample, setSelectedMaterialSample] = useState<MaterialSample | null>(null);

  // --- PBR Tab State (from snippet) ---
  const [pbrState, setPbrState] = useState<PBRState>(() => {
    const savedHistory = localStorage.getItem('kai_studio_history');
    let history: HistoryItem[] = [];
    if (savedHistory) {
      try { history = JSON.parse(savedHistory); } catch (e) { console.error(e); }
    }

    return {
      isLanding: true,
      language: 'VN',
      theme: 'blue',
      mode: AppMode.REFERENCE_TO_DIFFUSE,
      model: ModelType.FLASH,
      resolution: '1K',
      selectedMaterial: 'Fabric',
      sourceImage: null,
      materialName: 'kai_texture_01',
      isGenerating: false,
      maps: INITIAL_MAPS,
      activeMapId: 'albedo',
      history: history
    };
  });

  const [isDraggingPBR, setIsDraggingPBR] = useState(false);
  const [cropModalOpenPBR, setCropModalOpenPBR] = useState(false);
  const [tempImagePBR, setTempImagePBR] = useState<string | null>(null);
  const [cropPBR, setCropPBR] = useState<CropState>({ x: 0, y: 0, width: 0, height: 0 });
  const [isResizingCropPBR, setIsResizingCropPBR] = useState(false);
  const [isMovingCropPBR, setIsMovingCropPBR] = useState(false);
  const [viewportSizePBR, setViewportSizePBR] = useState({ width: 0, height: 0 });
  const [genProgressPBR, setGenProgressPBR] = useState<{current: number, total: number} | null>(null);
  
  const fileInputRefPBR = useRef<HTMLInputElement>(null);
  const cropContainerRefPBR = useRef<HTMLDivElement>(null);
  const viewportRefPBR = useRef<HTMLDivElement>(null);
  const tPBR = TRANSLATIONS[pbrState.language];

  // --- PBR Effects ---
  useEffect(() => {
    const updateSize = () => {
      if (viewportRefPBR.current) {
        setViewportSizePBR({
          width: viewportRefPBR.current.clientWidth,
          height: viewportRefPBR.current.clientHeight
        });
      }
    };
    if (!pbrState.isLanding && activeTab === 'creation') {
      updateSize();
      const resizeObserver = new ResizeObserver(() => updateSize());
      resizeObserver.observe(viewportRefPBR.current!);
      return () => resizeObserver.disconnect();
    }
  }, [pbrState.isLanding, pbrState.activeMapId, activeTab]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      localStorage.setItem('kai_studio_history', JSON.stringify(pbrState.history));
    }, 1000);
    return () => clearTimeout(timeoutId);
  }, [pbrState.history]);

  useEffect(() => {
    const handleGlobalMouseMove = (e: any) => {
      if ((!isMovingCropPBR && !isResizingCropPBR) || !cropContainerRefPBR.current || !tempImagePBR) return;
      const container = cropContainerRefPBR.current;
      const rect = container.getBoundingClientRect();
      const img = new Image(); img.src = tempImagePBR;
      const containerRatio = rect.width / rect.height;
      const imgRatio = img.width / img.height;
      let actualWidth, actualHeight, offsetX, offsetY;
      if (imgRatio > containerRatio) { actualWidth = rect.width; actualHeight = rect.width / imgRatio; offsetX = 0; offsetY = (rect.height - actualHeight) / 2; }
      else { actualHeight = rect.height; actualWidth = rect.height * imgRatio; offsetX = (rect.width - actualWidth) / 2; offsetY = 0; }
      const scale = img.width / actualWidth;
      const deltaX = e.movementX * scale;
      const deltaY = e.movementY * scale;
      if (isMovingCropPBR) {
        setCropPBR(prev => ({ 
          ...prev, 
          x: Math.max(0, Math.min(img.width - prev.width, prev.x + deltaX)),
          y: Math.max(0, Math.min(img.height - prev.height, prev.y + deltaY))
        }));
      } else if (isResizingCropPBR) {
        setCropPBR(prev => ({ 
          ...prev, 
          width: Math.max(50, Math.min(img.width - prev.x, prev.width + deltaX)),
          height: Math.max(50, Math.min(img.height - prev.y, prev.height + deltaY))
        }));
      }
    };
    const handleGlobalMouseUp = () => { setIsMovingCropPBR(false); setIsResizingCropPBR(false); };
    if (isMovingCropPBR || isResizingCropPBR) {
      window.addEventListener('mousemove', handleGlobalMouseMove);
      window.addEventListener('mouseup', handleGlobalMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [isMovingCropPBR, isResizingCropPBR, tempImagePBR]);

  // --- PBR Handlers ---
  const updatePBRState = (updates: Partial<PBRState>) => setPbrState(prev => ({ ...prev, ...updates }));

  const updatePBRMap = (id: string, updates: Partial<PBRMap>) => {
    setPbrState(prev => ({
      ...prev,
      maps: prev.maps.map(m => m.id === id ? { ...m, ...updates } : m)
    }));
  };

  const togglePBRLanguage = (lang: Language) => updatePBRState({ language: lang });


  const processPBRFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        const img = new Image();
        img.onload = () => {
          setTempImagePBR(result);
          const size = Math.min(img.width, img.height) * 0.8;
          setCropPBR({ 
            x: (img.width - size) / 2, 
            y: (img.height - size) / 2, 
            width: size,
            height: size 
          });
          setCropModalOpenPBR(true);
        };
        img.src = result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePBRFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processPBRFile(file);
  };

  const syncCurrentToHistoryPBR = (updatedMaps: PBRMap[]) => {
    setPbrState(prev => {
      const lastHistoryItem = prev.history[0];
      const now = Date.now();
      if (lastHistoryItem && lastHistoryItem.name === prev.materialName && (now - lastHistoryItem.timestamp < 300000)) {
        const newHistory = [...prev.history];
        newHistory[0] = { ...lastHistoryItem, maps: updatedMaps, timestamp: now };
        return { ...prev, history: newHistory };
      } else {
        const newItem: HistoryItem = { id: now.toString(), name: prev.materialName, timestamp: now, maps: updatedMaps };
        return { ...prev, history: [newItem, ...prev.history].slice(0, 20) };
      }
    });
  };

  const generateAlbedoPBR = async () => {
    updatePBRState({ isGenerating: true });
    updatePBRMap('albedo', { loading: true, error: null, url: null });
    try {
      const prompt = GeminiService.buildAlbedoPrompt(pbrState.selectedMaterial);
      const resultUrl = await GeminiService.generateTexture(pbrState.model, pbrState.sourceImage, prompt, pbrState.resolution);
      const newMaps = pbrState.maps.map(m => m.id === 'albedo' ? { ...m, url: resultUrl, loading: false } : m);
      updatePBRState({ maps: newMaps, activeMapId: 'albedo', isGenerating: false });
      syncCurrentToHistoryPBR(newMaps);
    } catch (err: any) {
      updatePBRMap('albedo', { error: err.message, loading: false });
      updatePBRState({ isGenerating: false });
    }
  };

  const generateSelectedPBRPBR = async () => {
    const albedoUrl = pbrState.maps.find(m => m.id === 'albedo')?.url;
    if (!albedoUrl) return;

    const selectedMaps = pbrState.maps.filter(m => m.selected && m.id !== 'albedo');
    if (selectedMaps.length === 0) return;

    updatePBRState({
      isGenerating: true,
      maps: pbrState.maps.map(m => (m.selected && m.id !== 'albedo') ? { ...m, loading: true, error: null } : m)
    });
    setGenProgressPBR({ current: 0, total: selectedMaps.length });

    let currentMapsState = [...pbrState.maps];

    for (let i = 0; i < selectedMaps.length; i++) {
      const map = selectedMaps[i];
      setGenProgressPBR({ current: i + 1, total: selectedMaps.length });
      
      await new Promise(resolve => setTimeout(resolve, 150));

      try {
        const prompt = GeminiService.buildPBRMapPrompt(map.name, pbrState.selectedMaterial);
        const resultUrl = await GeminiService.generateTexture(pbrState.model, albedoUrl, prompt, pbrState.resolution);
        
        currentMapsState = currentMapsState.map(m => m.id === map.id ? { ...m, url: resultUrl, loading: false } : m);
        updatePBRState({ maps: currentMapsState });
        
      } catch (err: any) {
        console.error(`Error generating ${map.id}:`, err);
        currentMapsState = currentMapsState.map(m => m.id === map.id ? { ...m, error: err.message, loading: false } : m);
        updatePBRState({ maps: currentMapsState });
      }
    }

    updatePBRState({ isGenerating: false });
    setGenProgressPBR(null);
    syncCurrentToHistoryPBR(currentMapsState);
  };

  const activeMapPBR = pbrState.maps.find(m => m.id === pbrState.activeMapId)!;

  const downloadAdjustedImagePBR = () => {
    if (!activeMapPBR.url) return;
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.width = img.width;
      canvas.height = img.height;
      const { brightness, contrast, saturation, temperature, offsetX, offsetY } = activeMapPBR.adjustments;
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${temperature}deg)`;
      
      const sX = ((offsetX % 100 + 100) % 100 / 100) * img.width;
      const sY = ((offsetY % 100 + 100) % 100 / 100) * img.height;
      
      ctx.drawImage(img, img.width - sX, img.height - sY, sX, sY, 0, 0, sX, sY);
      ctx.drawImage(img, 0, img.height - sY, img.width - sX, sY, sX, 0, img.width - sX, sY);
      ctx.drawImage(img, img.width - sX, 0, sX, img.height - sY, 0, sY, sX, img.height - sY);
      ctx.drawImage(img, 0, 0, img.width - sX, img.height - sY, sX, sY, img.width - sX, img.height - sY);
      
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `${pbrState.materialName}_${activeMapPBR.suffix}_final.png`;
      link.click();
    };
    img.src = activeMapPBR.url;
  };

  const downloadAllPBR = () => {
    pbrState.maps.forEach(map => {
      if (map.url) {
        const link = document.createElement('a');
        link.href = map.url;
        link.download = `${pbrState.materialName}_${map.suffix}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });
  };

  const updateAdjustmentsPBR = (key: keyof ImageAdjustments, value: number) => {
    updatePBRMap(pbrState.activeMapId, { adjustments: { ...activeMapPBR.adjustments, [key]: value } });
  };

  const loadFromHistoryPBR = (item: HistoryItem) => {
    updatePBRState({ maps: item.maps, materialName: item.name, activeMapId: 'albedo' });
  };

  const clearHistoryPBR = () => {
    if (confirm(pbrState.language === 'VN' ? 'Xóa toàn bộ lịch sử?' : 'Clear all history?')) {
      updatePBRState({ history: [] });
      localStorage.removeItem('nbox_texturelab_history');
    localStorage.removeItem('kai_studio_history');
    }
  };

  const handleApplyCropPBR = () => {
    if (!tempImagePBR) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      canvas.width = 1024;
      canvas.height = 1024;
      ctx.drawImage(img, cropPBR.x, cropPBR.y, cropPBR.width, cropPBR.height, 0, 0, 1024, 1024);
      const croppedImage = canvas.toDataURL('image/jpeg', 0.9);
      
      const updates: Partial<PBRState> = { sourceImage: croppedImage };
      if (pbrState.mode === AppMode.DIFFUSE_TO_PBR) {
        updates.maps = pbrState.maps.map(m => m.id === 'albedo' ? { ...m, url: croppedImage, loading: false, error: null } : m);
        updates.activeMapId = 'albedo';
      }
      
      updatePBRState(updates);
      setCropModalOpenPBR(false);
    };
    img.src = tempImagePBR;
  };

  const handleSkipCropPBR = () => {
    if (!tempImagePBR) return;
    const updates: Partial<PBRState> = { sourceImage: tempImagePBR };
    if (pbrState.mode === AppMode.DIFFUSE_TO_PBR) {
      updates.maps = pbrState.maps.map(m => m.id === 'albedo' ? { ...m, url: tempImagePBR, loading: false, error: null } : m);
      updates.activeMapId = 'albedo';
    }
    updatePBRState(updates);
    setCropModalOpenPBR(false);
  };

  const getCropBoxStylesPBR = () => {
    if (!tempImagePBR || !cropContainerRefPBR.current) return {};
    const img = new Image(); img.src = tempImagePBR;
    const rect = cropContainerRefPBR.current.getBoundingClientRect();
    const containerRatio = rect.width / rect.height;
    const imgRatio = img.width / img.height;
    let actualWidth, actualHeight, offsetX, offsetY;
    if (imgRatio > containerRatio) { actualWidth = rect.width; actualHeight = rect.width / imgRatio; offsetX = 0; offsetY = (rect.height - actualHeight) / 2; }
    else { actualHeight = rect.height; actualWidth = rect.height * imgRatio; offsetX = (rect.width - actualWidth) / 2; offsetY = 0; }
    const scale = actualWidth / img.width;
    return { left: `${offsetX + cropPBR.x * scale}px`, top: `${offsetY + cropPBR.y * scale}px`, width: `${cropPBR.width * scale}px`, height: `${cropPBR.height * scale}px` };
  };

  // Download & Zoom State
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [downloadConfig, setDownloadConfig] = useState({ size: '2K', dpi: '300' });
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // --- Creation Tab State ---
  const [creationSource, setCreationSource] = useState<string | null>(null);
  const [creationPrompt, setCreationPrompt] = useState('');
  const [creationResults, setCreationResults] = useState<{name: string, url: string, type: string}[]>([]);
  const [isSelectionModalOpen, setIsSelectionModalOpen] = useState(false);
  const [creationPoints, setCreationPoints] = useState<{x: number, y: number}[]>([]);
  const [selectionMode, setSelectionMode] = useState<'square' | 'poly'>('square');
  const [selectedMapTypes, setSelectedMapTypes] = useState<string[]>(['base_color', 'normal', 'height', 'roughness', 'metallic']);

  const MAP_TYPES_OPTS = [
    { id: 'base_color', label: 'Base Color (Albedo)' },
    { id: 'normal', label: 'Normal Map (OpenGL)' },
    { id: 'height', label: 'Height / Displacement' },
    { id: 'roughness', label: 'Roughness Map' },
    { id: 'metallic', label: 'Metallic Map' },
    { id: 'ambient_occlusion', label: 'Ambient Occlusion' },
  ];

  // Refs
  const mainInputRef = useRef<HTMLInputElement>(null);
  const boardInputRef = useRef<HTMLInputElement>(null);
  const creationInputRef = useRef<HTMLInputElement>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const selectionCanvasRef = useRef<HTMLDivElement>(null);

  // Derived Values
  const currentBoard = savedBoards.find(b => b.id === currentBoardId);
  const extractedMaterials = currentBoard ? currentBoard.materials : [];
  const materialBoardImg = currentBoard ? currentBoard.imageUrl : null;
  const isCustomLocation = selectedLocation === 'custom';

  // --- Handlers - Selection Tab ---

  const handleMainImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setHistory({ original: reader.result as string, removed: null, final: null });
        setAppState(AppState.IDLE);
        setErrorMsg(null);
        setPolygonPoints([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBoardUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        setAppState(AppState.ANALYZING_BOARD);
        try {
          const materials = await analyzeMaterialBoard(base64);
          const newBoard: SavedMaterialBoard = {
            id: Date.now().toString(),
            name: `Bảng mẫu ${savedBoards.length + 1}`,
            imageUrl: base64,
            materials: materials,
            createdAt: Date.now()
          };
          setSavedBoards(prev => [newBoard, ...prev]);
          setCurrentBoardId(newBoard.id);
          setAppState(AppState.IDLE);
        } catch (err) {
          setErrorMsg("Không thể phân tích bảng vật liệu.");
          setAppState(AppState.ERROR);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveName = () => {
    if (currentBoardId && newName.trim()) {
      setSavedBoards(prev => prev.map(b => b.id === currentBoardId ? { ...b, name: newName.trim() } : b));
      setIsRenaming(false);
      setNewName('');
    }
  };

  const startRenaming = () => {
    if (currentBoard) {
      setNewName(currentBoard.name);
      setIsRenaming(true);
    }
  };

  const handleImageClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!isCustomLocation || !history.original || appState !== AppState.IDLE || history.removed) return;
    if (!imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setPolygonPoints(prev => [...prev, { x, y }]);
  };

  const generateMask = async (): Promise<string | undefined> => {
    if (polygonPoints.length < 3 || !imageContainerRef.current) return undefined;
    const imgElement = imageContainerRef.current.querySelector('img');
    if (!imgElement) return undefined;
    const canvas = document.createElement('canvas');
    canvas.width = imgElement.naturalWidth;
    canvas.height = imgElement.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.moveTo(polygonPoints[0].x * canvas.width, polygonPoints[0].y * canvas.height);
    for (let i = 1; i < polygonPoints.length; i++) {
      ctx.lineTo(polygonPoints[i].x * canvas.width, polygonPoints[i].y * canvas.height);
    }
    ctx.closePath();
    ctx.fillStyle = 'white';
    ctx.fill();
    return canvas.toDataURL('image/png');
  };

  const handleRemoveMaterial = async () => {
    if (!history.original) return;
    let maskBase64: string | undefined = undefined;
    if (isCustomLocation) {
      if (polygonPoints.length < 3) {
        setErrorMsg("Vui lòng vẽ vùng chọn (ít nhất 3 điểm).");
        return;
      }
      maskBase64 = await generateMask();
    }
    setAppState(AppState.REMOVING_MATERIAL);
    setErrorMsg(null);
    try {
      const matLabel = selectedRemoveType === 'other' ? (customMaterialText || "Vật liệu") : (MATERIAL_TYPES.find(m => m.id === selectedRemoveType)?.label || "Vật liệu");
      const locLabel = selectedLocation === 'other' ? (customLocationText || "Vị trí") : (LOCATION_TYPES.find(l => l.id === selectedLocation)?.label || "Vị trí");
      const result = await removeMaterialFromImage(history.original, matLabel, locLabel, maskBase64);
      setHistory(prev => ({ ...prev, removed: result, final: null }));
      setAppState(AppState.IDLE);
      setPolygonPoints([]);
    } catch (err) {
      setErrorMsg("Lỗi khi xóa vật liệu.");
      setAppState(AppState.ERROR);
    }
  };

  const handleApplyMaterial = async () => {
    if (!history.removed || !selectedMaterialSample) return;
    setAppState(AppState.APPLYING_MATERIAL);
    setErrorMsg(null);
    try {
      const targetTypeLabel = selectedRemoveType === 'other' ? (customMaterialText || "material") : (MATERIAL_TYPES.find(m => m.id === selectedRemoveType)?.label || "material");
      const targetLocLabel = selectedLocation === 'other' ? (customLocationText || "location") : (LOCATION_TYPES.find(l => l.id === selectedLocation)?.label || "location");
      const result = await applyMaterialToImage(history.removed, selectedMaterialSample.description, targetTypeLabel, targetLocLabel);
      setHistory(prev => ({ ...prev, final: result }));
      setAppState(AppState.IDLE);
    } catch (err) {
      setErrorMsg("Lỗi khi áp dụng vật liệu mới.");
      setAppState(AppState.ERROR);
    }
  };

  // --- Handlers - Creation Tab ---

  const handleCreationUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCreationSource(reader.result as string);
        setCreationResults([]);
        setCreationPoints([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectionCanvasClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!selectionCanvasRef.current) return;
    const rect = selectionCanvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    if (selectionMode === 'square') {
      if (creationPoints.length >= 2) setCreationPoints([{ x, y }]);
      else setCreationPoints(prev => [...prev, { x, y }]);
    } else {
      setCreationPoints(prev => [...prev, { x, y }]);
    }
  };

  const cropSelection = async (): Promise<string | null> => {
    if (!creationSource || creationPoints.length < 1) return null;
    
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(null); return; }

        let sx, sy, sw, sh;

        if (selectionMode === 'square' && creationPoints.length === 2) {
          const xmin = Math.min(creationPoints[0].x, creationPoints[1].x);
          const xmax = Math.max(creationPoints[0].x, creationPoints[1].x);
          const ymin = Math.min(creationPoints[0].y, creationPoints[1].y);
          const ymax = Math.max(creationPoints[0].y, creationPoints[1].y);
          sx = xmin * img.naturalWidth;
          sy = ymin * img.naturalHeight;
          sw = (xmax - xmin) * img.naturalWidth;
          sh = (ymax - ymin) * img.naturalHeight;
        } else if (selectionMode === 'poly' && creationPoints.length >= 3) {
          const xmin = Math.min(...creationPoints.map(p => p.x));
          const xmax = Math.max(...creationPoints.map(p => p.x));
          const ymin = Math.min(...creationPoints.map(p => p.y));
          const ymax = Math.max(...creationPoints.map(p => p.y));
          sx = xmin * img.naturalWidth;
          sy = ymin * img.naturalHeight;
          sw = (xmax - xmin) * img.naturalWidth;
          sh = (ymax - ymin) * img.naturalHeight;
        } else {
          resolve(creationSource);
          return;
        }

        canvas.width = 1024;
        canvas.height = 1024;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1024, 1024);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = creationSource!;
    });
  };

  const handleCreateMaterial = async () => {
    if (!creationSource) return;
    if (isSelectionModalOpen) {
       setErrorMsg("Vui lòng hoàn thành vùng chọn trước.");
       return;
    }
    if (selectedMapTypes.length === 0) {
      setErrorMsg("Vui lòng chọn ít nhất một loại map.");
      return;
    }

    setAppState(AppState.ANALYZING_BOARD); 
    setErrorMsg(null);

    try {
      const croppedSample = await cropSelection();
      const sourceToProcess = croppedSample || creationSource;

      const newResults = [...creationResults];

      for (const mapType of selectedMapTypes) {
        const mapMeta = MAP_TYPES_OPTS.find(m => m.id === mapType);
        if (!mapMeta) continue;
        
        const result = await generatePBRMap(sourceToProcess, creationPrompt, mapMeta.id, mapMeta.label);
        
        // Update existing or add new
        const index = newResults.findIndex(r => r.type === mapType);
        if (index > -1) {
          newResults[index] = { name: mapMeta.label, url: result, type: mapType };
        } else {
          newResults.push({ name: mapMeta.label, url: result, type: mapType });
        }
      }
      
      setCreationResults(newResults);
      setAppState(AppState.IDLE);
    } catch (err) {
      setErrorMsg("Lỗi khi tạo vật liệu. Hãy thử lại.");
      setAppState(AppState.ERROR);
    }
  };

  const toggleMapType = (id: string) => {
    setSelectedMapTypes(prev => 
      prev.includes(id) ? prev.filter(t => t !== id) : [...prev, id]
    );
  };

  // Helper
  const getCurrentDisplayImage = () => {
    if (activeTab === 'selection') {
      if (history.final) return history.final;
      if (history.removed) return history.removed;
      return history.original;
    } else {
      return creationSource;
    }
  };

  const handleDownloadClick = (img?: string) => {
    const target = img || (activeTab === 'selection' ? history.final : creationResults[creationResults.length-1]?.url);
    if (target) {
      setZoomedImage(target);
      setShowDownloadModal(true);
    }
  };

  const executeDownload = () => {
    if (!zoomedImage) return;
    const img = new Image();
    img.src = zoomedImage;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      let targetWidth = img.naturalWidth;
      switch(downloadConfig.size) {
        case '1K': targetWidth = 1024; break;
        case '2K': targetWidth = 2048; break;
        case '4K': targetWidth = 4096; break;
      }
      const aspect = img.naturalHeight / img.naturalWidth;
      canvas.width = targetWidth;
      canvas.height = targetWidth * aspect;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png', 1.0);
      link.download = `kai-studio-pbr-${downloadConfig.size}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setShowDownloadModal(false);
    };
  };

  return (
    <div className={`min-h-screen ${activeTab === 'creation' ? 'bg-[#0a0a0e]' : 'bg-gray-50'} font-sans transition-colors duration-500`}>
      {activeTab === 'creation' && pbrState.isLanding ? (
        <div className="min-h-screen bg-[#0a0a0e] text-white flex flex-col font-sans relative overflow-hidden">
          <div className="absolute inset-0 z-0">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse delay-700"></div>
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-10"></div>
          </div>

          <header className="relative z-10 p-8 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="bg-blue-600 px-4 py-2 rounded-xl shadow-2xl shadow-blue-500/20"><span className="text-white font-black text-sm tracking-tighter">KAI-STUDIO</span></div>
              <div className="h-4 w-[1px] bg-white/20"></div>
              <span className="text-[10px] font-black tracking-[0.3em] text-slate-500 uppercase">{tPBR.heroTag}</span>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex bg-white/5 rounded-full p-1 border border-white/10">
                <button onClick={() => togglePBRLanguage('VN')} className={`px-4 py-1.5 rounded-full text-[10px] font-bold transition-all ${pbrState.language === 'VN' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}>VN</button>
                <button onClick={() => togglePBRLanguage('EN')} className={`px-4 py-1.5 rounded-full text-[10px] font-bold transition-all ${pbrState.language === 'EN' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}>EN</button>
              </div>
              <button onClick={() => setActiveTab('selection')} className="px-6 py-2 bg-white/5 rounded-full border border-white/10 text-xs font-bold text-slate-400 hover:text-white transition-all">Selection Tab</button>
            </div>
          </header>

          <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-8 duration-1000">
              <h1 className="text-[12vw] lg:text-[150px] font-black leading-[0.85] tracking-tighter mb-8 italic">
                {tPBR.heroTitle}<span className="text-blue-600">.</span>
              </h1>
              <p className="text-lg lg:text-2xl font-bold text-slate-400 uppercase tracking-[0.5em] mb-12">{tPBR.heroSubtitle}</p>
              <button onClick={() => updatePBRState({ isLanding: false })} className="group relative px-12 py-6 rounded-full overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-2xl shadow-blue-500/20">
                <div className="absolute inset-0 bg-blue-600 transition-transform group-hover:scale-110"></div>
                <div className="relative flex items-center gap-4 text-white font-black uppercase tracking-widest text-sm">
                  {tPBR.getStarted}
                  <ArrowRightHero className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
                </div>
              </button>
            </div>
          </main>

          <footer className="relative z-10 p-12 flex justify-between items-end">
            <div className="text-[10px] font-bold text-slate-600 tracking-widest uppercase">{tPBR.copyright}</div>
            <div className="flex gap-8">
              {['INSTAGRAM', 'BEHANCE', 'DRIBBBLE'].map(social => (
                <a key={social} href="#" className="text-[10px] font-black text-slate-600 hover:text-white transition-colors tracking-widest">{social}</a>
              ))}
            </div>
          </footer>
        </div>
      ) : (
        <>
          <nav className={`${activeTab === 'creation' ? 'bg-[#0f0f13] border-white/5' : 'bg-white border-gray-100'} border-b px-8 py-4 flex items-center justify-between sticky top-0 z-50 backdrop-blur-xl transition-colors duration-500`}>
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-3">
                <div className="bg-blue-600 p-2 rounded-xl shadow-lg"><Layers className="w-6 h-6 text-white" /></div>
                <span className={`text-xl font-black tracking-tighter ${activeTab === 'creation' ? 'text-white' : 'text-gray-900'}`}>KAI-STUDIO <span className={activeTab === 'creation' ? 'text-blue-500' : 'text-blue-600'}>AI</span></span>
              </div>
              <div className={`flex ${activeTab === 'creation' ? 'bg-white/5' : 'bg-gray-100'} p-1 rounded-2xl border ${activeTab === 'creation' ? 'border-white/5' : 'border-gray-200'}`}>
                <button onClick={() => setActiveTab('selection')} className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'selection' ? 'bg-white shadow-xl text-blue-600' : 'text-slate-500 hover:text-slate-300'}`}>Lựa chọn vật liệu</button>
                <button onClick={() => setActiveTab('creation')} className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === 'creation' ? 'bg-blue-600 shadow-xl text-white' : 'text-slate-500 hover:text-slate-700'}`}>Tạo vật liệu PBR</button>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {activeTab === 'creation' && (
                <div className="flex bg-white/5 rounded-full p-1 border border-white/10 mr-4">
                  <button onClick={() => togglePBRLanguage('VN')} className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all ${pbrState.language === 'VN' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}>VN</button>
                  <button onClick={() => togglePBRLanguage('EN')} className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all ${pbrState.language === 'EN' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-white'}`}>EN</button>
                </div>
              )}
              <div className={`flex items-center gap-2 px-4 py-2 ${activeTab === 'creation' ? 'bg-white/5 border-white/10' : 'bg-blue-50 border-blue-100'} border rounded-full`}>
                <div className={`w-2 h-2 rounded-full ${activeTab === 'creation' ? 'bg-blue-500' : 'bg-blue-500'} animate-pulse`}></div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${activeTab === 'creation' ? 'text-slate-400' : 'text-blue-600'}`}>Hệ thống sẵn sàng</span>
              </div>
            </div>
          </nav>

          <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 max-w-[1920px] mx-auto w-full">
            <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-2xl p-1 shadow-sm border border-gray-100 flex overflow-hidden">
            <button 
              onClick={() => setActiveTab('selection')}
              className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'selection' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <MousePointer2 className="w-4 h-4" /> Lựa chọn vật liệu
            </button>
            <button 
              onClick={() => setActiveTab('creation')}
              className={`flex-1 py-3 px-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${activeTab === 'creation' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <PlusCircle className="w-4 h-4" /> Tạo vật liệu PBR
            </button>
          </div>

          {activeTab === 'selection' ? (
            <>
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">Ảnh gốc & Cấu hình</h2>
                <div className="space-y-4">
                  <div onClick={() => mainInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-gray-50 transition-colors group">
                    <input type="file" accept="image/*" ref={mainInputRef} className="hidden" onChange={handleMainImageUpload} />
                    <div className="bg-blue-50 p-3 rounded-full mb-3 group-hover:scale-110 transition-transform"><Upload className="w-5 h-5 text-blue-600" /></div>
                    <span className="text-sm font-medium text-gray-700">Tải ảnh nội thất lên</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-700">Loại vật liệu</label>
                      <select value={selectedRemoveType} onChange={(e) => setSelectedRemoveType(e.target.value)} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                        {MATERIAL_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-gray-700">Vị trí</label>
                      <select value={selectedLocation} onChange={(e) => { setSelectedLocation(e.target.value); setPolygonPoints([]); }} className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none">
                        {LOCATION_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
                      </select>
                    </div>
                  </div>
                  {isCustomLocation && (
                    <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded flex items-start gap-1">
                      <PenTool className="w-3 h-3 mt-0.5" /> Vẽ vùng chọn trên ảnh (cần ≥3 điểm).
                      {polygonPoints.length > 0 && <button onClick={() => setPolygonPoints([])} className="ml-auto text-red-500 font-semibold underline">Xóa</button>}
                    </div>
                  )}
                  <button onClick={handleRemoveMaterial} disabled={!history.original || appState !== AppState.IDLE} className="w-full py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 font-medium transition-all bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:bg-gray-200 disabled:text-gray-400">
                    {appState === AppState.REMOVING_MATERIAL ? <LoadingSpinner /> : <Wand2 className="w-4 h-4" />}
                    {appState === AppState.REMOVING_MATERIAL ? 'Đang xử lý...' : 'Xóa Vật Liệu'}
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex-1 flex flex-col">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">Mẫu Vật Liệu</h2>
                {savedBoards.length > 0 && (
                  <div className="mb-4 bg-gray-50 p-2 rounded-lg border border-gray-200">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-semibold text-gray-500 uppercase flex items-center gap-1"><History className="w-3 h-3" /> Lịch sử bảng</label>
                      <button onClick={startRenaming} className="text-blue-600 hover:text-blue-700 p-0.5 rounded hover:bg-blue-50"><Edit2 className="w-3 h-3" /></button>
                    </div>
                    {isRenaming ? (
                      <div className="flex gap-2">
                        <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} className="flex-1 text-xs p-1 border border-blue-300 rounded focus:outline-none" autoFocus />
                        <button onClick={handleSaveName} className="bg-blue-600 text-white p-1 rounded"><Save className="w-3 h-3" /></button>
                      </div>
                    ) : (
                      <select value={currentBoardId || ''} onChange={(e) => setCurrentBoardId(e.target.value)} className="w-full text-sm border-gray-300 rounded p-1 bg-white outline-none">
                        {savedBoards.map(board => <option key={board.id} value={board.id}>{board.name}</option>)}
                      </select>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div onClick={() => boardInputRef.current?.click()} className="border border-dashed border-gray-300 rounded-lg p-2 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 h-24 text-center">
                    <input type="file" accept="image/*" ref={boardInputRef} className="hidden" onChange={handleBoardUpload} />
                    <div className="bg-blue-50 p-1.5 rounded-lg mb-1"><ImageIcon className="w-4 h-4 text-blue-500" /></div>
                    <span className="text-xs font-semibold text-gray-700">Tải Bảng Mẫu</span>
                  </div>
                  <div className="h-24 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden relative">
                    {materialBoardImg ? <img src={materialBoardImg} alt="Board" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-300"><ImageIcon className="w-6 h-6" /></div>}
                  </div>
                </div>
                <div className="flex flex-col gap-2 flex-1 min-h-0">
                  <button onClick={handleApplyMaterial} disabled={!history.removed || !selectedMaterialSample || appState !== AppState.IDLE} className="w-full py-2.5 rounded-lg text-xs font-bold uppercase tracking-wide transition-all flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white shadow-md disabled:bg-gray-100 disabled:text-gray-400">
                    {appState === AppState.APPLYING_MATERIAL ? <LoadingSpinner /> : <ArrowRight className="w-4 h-4" />}
                    {appState === AppState.APPLYING_MATERIAL ? 'Đang xử lý...' : 'Áp Dụng Vật Liệu'}
                  </button>
                  <div className="overflow-y-auto scrollbar-thin max-h-[300px] pr-1">
                    {extractedMaterials.length === 0 ? <div className="text-center py-8 text-gray-400 text-xs italic">Chưa có mẫu nào.</div> : (
                      <div className="flex flex-col gap-2">
                        {extractedMaterials.map((mat) => (
                          <div key={mat.id} onClick={() => setSelectedMaterialSample(mat)} className={`cursor-pointer rounded-lg p-2 border transition-all flex items-center gap-3 ${selectedMaterialSample?.id === mat.id ? 'border-blue-500 bg-blue-50' : 'border-gray-100 hover:border-gray-200 bg-gray-50'}`}>
                            <div className="w-10 h-10 rounded shadow-sm flex-shrink-0 bg-cover bg-center border border-gray-200" style={{ backgroundColor: mat.colorHex, backgroundImage: mat.previewUrl ? `url(${mat.previewUrl})` : undefined }}></div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-gray-800 truncate">{mat.name}</p>
                              <p className="text-[10px] text-gray-500 truncate">{mat.description}</p>
                            </div>
                            {selectedMaterialSample?.id === mat.id && <Check className="w-4 h-4 text-blue-500" />}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-[#0f0f13] rounded-2xl p-6 shadow-sm border border-white/5 flex flex-col gap-8 overflow-y-auto max-h-[calc(100vh-200px)] no-scrollbar">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-600 px-3 py-1.5 rounded-lg"><span className="text-white font-black text-xs tracking-tighter">KAI-STUDIO</span></div>
                  <h1 className="text-xl font-black text-white uppercase">{tPBR.sidebarTitle}</h1>
                </div>
              </div>

              <div className="flex gap-2 p-1 bg-white/5 rounded-2xl border border-white/5">
                <button onClick={() => updatePBRState({ mode: AppMode.REFERENCE_TO_DIFFUSE })} className={`flex-1 flex flex-col items-center py-3 rounded-xl transition-all ${pbrState.mode === AppMode.REFERENCE_TO_DIFFUSE ? 'bg-blue-600 shadow-xl' : 'opacity-40 hover:opacity-100'}`}><CloudArrowUpIcon className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase tracking-tighter">{tPBR.step1}</span></button>
                <button onClick={() => updatePBRState({ mode: AppMode.DIFFUSE_TO_PBR })} className={`flex-1 flex flex-col items-center py-3 rounded-xl transition-all ${pbrState.mode === AppMode.DIFFUSE_TO_PBR ? 'bg-blue-600 shadow-xl' : 'opacity-40 hover:opacity-100'}`}><BeakerIcon className="w-5 h-5 mb-1" /><span className="text-[10px] font-bold uppercase tracking-tighter">{tPBR.step2}</span></button>
              </div>

              <section>
                <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4 block">{tPBR.aiModel}</label>
                <div className="grid grid-cols-1 gap-2">
                  <button onClick={() => updatePBRState({ model: ModelType.PRO })} className={`p-4 rounded-2xl border text-left transition-all ${pbrState.model === ModelType.PRO ? 'bg-blue-600/10 border-blue-500/50 text-white' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}><div className="text-sm font-bold tracking-tight">{tPBR.bananaPro}</div></button>
                  <button onClick={() => updatePBRState({ model: ModelType.FLASH })} className={`p-4 rounded-2xl border text-left transition-all ${pbrState.model === ModelType.FLASH ? 'bg-blue-600/10 border-blue-500/50 text-white' : 'bg-white/5 border-transparent text-slate-500 hover:bg-white/10'}`}><div className="text-sm font-bold tracking-tight">{tPBR.bananaFree}</div></button>
                </div>
                {pbrState.model === ModelType.PRO && (
                  <div className="mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 block">{tPBR.resolution}</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['1K', '2K', '4K'] as Resolution[]).map(res => (
                        <button key={res} onClick={() => updatePBRState({ resolution: res })} className={`py-2 rounded-xl text-xs font-bold border transition-all ${pbrState.resolution === res ? 'bg-blue-600 border-white/20 text-white shadow-lg' : 'bg-white/5 border-transparent text-slate-500 hover:text-slate-300'}`}>{res}</button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section>
                <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4 block">{tPBR.materialCat}</label>
                <div className="grid grid-cols-2 gap-2">
                  {MATERIAL_OPTIONS.map(mat => (
                    <button key={mat} onClick={() => updatePBRState({ selectedMaterial: mat })} className={`py-2 px-3 text-[11px] font-bold rounded-xl border transition-all ${pbrState.selectedMaterial === mat ? 'bg-white/10 border-blue-500/30 text-white' : 'bg-white/5 border-transparent text-slate-500 hover:text-slate-300'}`}>{mat.toUpperCase()}</button>
                  ))}
                </div>
              </section>

              <section>
                <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-4 block">{tPBR.inputAsset}</label>
                <div 
                  onDragOver={(e) => { e.preventDefault(); setIsDraggingPBR(true); }} 
                  onDragLeave={(e) => { e.preventDefault(); setIsDraggingPBR(false); }} 
                  onDrop={(e) => { e.preventDefault(); setIsDraggingPBR(false); const file = e.dataTransfer.files?.[0]; if (file) processPBRFile(file); }} 
                  onClick={() => fileInputRefPBR.current?.click()} 
                  className={`aspect-video rounded-3xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden group ${pbrState.sourceImage ? 'border-blue-500 p-0' : 'border-white/10 hover:border-blue-500/50 bg-white/5'} ${isDraggingPBR ? 'bg-blue-500/10 border-blue-500 scale-[1.02]' : ''}`}
                >
                  <input type="file" className="hidden" ref={fileInputRefPBR} onChange={handlePBRFileUpload} accept="image/*" />
                  {pbrState.sourceImage ? (
                    <>
                      <img src={pbrState.sourceImage} className="w-full h-full object-cover" alt="Source" />
                      <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md p-3 rounded-full border border-white/10 text-white opacity-0 group-hover:opacity-100 transition-opacity"><ScissorsIcon className="w-5 h-5" /></div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center p-4 text-center">
                      <PhotoIcon className={`w-12 h-12 ${isDraggingPBR ? 'text-blue-500' : 'text-slate-700'} mb-3 transition-colors`} />
                      <span className="text-[11px] text-slate-500 font-black uppercase tracking-widest">{tPBR.clickToUpload}</span>
                    </div>
                  )}
                </div>
              </section>

              <section>
                <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em] mb-3 block">{tPBR.matName}</label>
                <input type="text" value={pbrState.materialName} onChange={(e) => updatePBRState({ materialName: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all mono" />
              </section>

              <div className="pt-6 space-y-4">
                <button 
                  onClick={pbrState.mode === AppMode.REFERENCE_TO_DIFFUSE ? generateAlbedoPBR : generateSelectedPBRPBR} 
                  disabled={!pbrState.sourceImage || pbrState.isGenerating} 
                  className={`w-full py-6 rounded-[2rem] font-black uppercase text-base flex items-center justify-center gap-4 transition-all shadow-2xl ${!pbrState.sourceImage || pbrState.isGenerating ? 'bg-white/5 text-slate-600 cursor-not-allowed' : 'bg-blue-600 hover:brightness-110 text-white active:scale-95'}`}
                >
                  {pbrState.isGenerating ? (
                    <div className="flex items-center gap-3">
                      <span className="animate-pulse">
                        {genProgressPBR ? `${tPBR.processing} (${genProgressPBR.current}/${genProgressPBR.total})` : tPBR.processing}
                      </span>
                    </div>
                  ) : (
                    <><SparklesIcon className="w-8 h-8" />{pbrState.mode === AppMode.REFERENCE_TO_DIFFUSE ? tPBR.generateAlbedo : tPBR.generatePBR}</>
                  )}
                </button>
                {pbrState.maps[0].url && (
                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <div className="grid grid-cols-2 gap-2">
                      {pbrState.maps.slice(1).map(map => (
                        <label key={map.id} className={`flex items-center gap-2 p-2 rounded-xl border cursor-pointer transition-all ${map.selected ? 'bg-blue-500/10 border-blue-500/40 text-white shadow-lg' : 'bg-white/5 border-transparent text-slate-600 hover:text-slate-400'}`}>
                          <input type="checkbox" checked={map.selected} onChange={(e) => updatePBRMap(map.id, { selected: e.target.checked })} className="w-4 h-4 rounded border-white/10 bg-transparent text-blue-600 focus:ring-blue-500" />
                          <span className="text-[10px] font-black uppercase tracking-tighter truncate text-white">{pbrState.language === 'VN' ? map.nameVN : map.name}</span>
                        </label>
                      ))}
                    </div>
                    {pbrState.mode === AppMode.REFERENCE_TO_DIFFUSE && (
                      <button onClick={generateSelectedPBRPBR} disabled={pbrState.isGenerating} className="w-full py-5 rounded-2xl bg-white/5 border border-white/10 text-white font-black uppercase text-sm hover:bg-white/10 flex items-center justify-center gap-3 transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                        <BeakerIcon className="w-5 h-5" />
                        {pbrState.isGenerating && genProgressPBR ? `${tPBR.generateSelected} (${genProgressPBR.current}/${genProgressPBR.total})` : tPBR.generateSelected}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <section className="lg:col-span-8 flex flex-col gap-4">
          {activeTab === 'selection' ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex-1 relative flex flex-col overflow-hidden min-h-[500px]">
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-white z-20">
                <div className="flex items-center gap-3">
                  {selectedMaterialSample && history.removed ? (
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Đang áp dụng</span>
                      <span className="text-sm font-semibold text-blue-700">{selectedMaterialSample.name}</span>
                    </div>
                  ) : <span className="text-sm text-gray-400 italic">Workspace - Lựa chọn vật liệu</span>}
                </div>
                <div className="flex items-center gap-2">
                  {history.final && (
                    <>
                      <button onClick={() => { setZoomedImage(history.final!); setIsZoomOpen(true); }} className="px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100 flex items-center gap-1.5"><Maximize className="w-4 h-4" /></button>
                      <button onClick={() => handleDownloadClick()} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-green-600 hover:bg-green-700 text-white shadow-sm flex items-center gap-1.5"><Download className="w-3 h-3" /> Tải về</button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 bg-gray-100 flex items-center justify-center relative select-none">
                {getCurrentDisplayImage() ? (
                  <div ref={imageContainerRef} className="relative inline-block max-w-full max-h-[80vh]" onClick={handleImageClick}>
                    <img src={getCurrentDisplayImage()!} alt="Workspace" className={`max-w-full max-h-[70vh] object-contain shadow-xl ${isCustomLocation && !history.removed ? 'cursor-crosshair' : 'cursor-default'}`} />
                    {isCustomLocation && !history.removed && polygonPoints.length > 0 && (
                      <svg className="absolute inset-0 w-full h-full pointer-events-none">
                        <polygon points={polygonPoints.map(p => `${p.x * 100}%,${p.y * 100}%`).join(' ')} fill="rgba(79, 70, 229, 0.2)" stroke="#4f46e5" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                      </svg>
                    )}
                  </div>
                ) : <div className="text-center p-8"><ImageIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" /><p className="text-gray-400">Chưa có ảnh nào được tải lên</p></div>}

                {appState !== AppState.IDLE && appState !== AppState.ERROR && (
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-md flex items-center justify-center z-20">
                    <div className="bg-white p-10 rounded-[3rem] shadow-2xl flex flex-col items-center gap-6 animate-in zoom-in-95">
                      <div className="relative">
                        <div className="absolute inset-0 bg-blue-200 rounded-full animate-ping opacity-30"></div>
                        <div className="bg-blue-600 p-6 rounded-full relative shadow-xl shadow-blue-100"><LoadingSpinner /></div>
                      </div>
                      <div className="text-center">
                        <p className="text-xl font-bold text-gray-900 mb-1">Đang xử lý...</p>
                        <p className="text-base text-gray-500">Gemini AI đang thực hiện yêu cầu của bạn...</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 bg-[#0f0f13] rounded-2xl shadow-sm border border-white/5 overflow-hidden flex flex-col">
              <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#0f0f13]/80 backdrop-blur-xl sticky top-0 z-20">
                <div className="flex flex-col">
                  <h2 className="text-lg font-black text-white tracking-tight uppercase flex items-center gap-3">
                    <LayoutGrid className="w-5 h-5 text-blue-500" />
                    {tPBR.prodGrid}
                  </h2>
                  <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">{tPBR.reviewDesc}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                    {pbrState.maps.map(map => (
                      <button 
                        key={map.id} 
                        onClick={() => updatePBRState({ activeMapId: map.id })} 
                        className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-tighter transition-all relative ${pbrState.activeMapId === map.id ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                      >
                        {pbrState.language === 'VN' ? map.nameVN : map.name}
                        {map.url && <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full border-2 border-[#0f0f13]"></div>}
                      </button>
                    ))}
                  </div>
                  <button onClick={downloadAllPBR} disabled={!pbrState.maps.some(m => m.url)} className={`flex items-center gap-2 px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-xl ${!pbrState.maps.some(m => m.url) ? 'bg-white/5 text-slate-700' : 'bg-blue-600 text-white hover:brightness-110'}`}><ArrowDownTrayIcon className="w-4 h-4" />{tPBR.downloadAll}</button>
                </div>
              </div>

              <div className="flex-1 flex overflow-hidden">
                <div className="flex-1 relative bg-[#0a0a0e] flex items-center justify-center p-12 overflow-hidden">
                  <div ref={viewportRefPBR} className="w-full h-full flex items-center justify-center relative">
                    {activeMapPBR.url ? (
                      <div className="relative group animate-in zoom-in-95 duration-500">
                        <div className="absolute -inset-4 bg-gradient-to-tr from-blue-600/20 to-purple-600/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity"></div>
                        <div className="relative shadow-[0_0_100px_rgba(0,0,0,0.5)] rounded-sm overflow-hidden border border-white/10">
                          <img 
                            src={activeMapPBR.url} 
                            alt={activeMapPBR.name} 
                            className="max-w-full max-h-[65vh] object-contain transition-all duration-700"
                            style={{ 
                              filter: `brightness(${activeMapPBR.adjustments.brightness}%) contrast(${activeMapPBR.adjustments.contrast}%) saturate(${activeMapPBR.adjustments.saturation}%) hue-rotate(${activeMapPBR.adjustments.temperature}deg)`,
                              transform: `translate(${activeMapPBR.adjustments.offsetX}%, ${activeMapPBR.adjustments.offsetY}%)`
                            }} 
                          />
                          <div className="absolute inset-0 pointer-events-none grid grid-cols-2 grid-rows-2 opacity-20">
                            <div className="border-r border-b border-white/20"></div><div className="border-b border-white/20"></div><div className="border-r border-white/20"></div><div></div>
                          </div>
                        </div>
                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 opacity-0 group-hover:opacity-100 transition-all translate-y-4 group-hover:translate-y-0">
                          <button onClick={() => { setZoomedImage(activeMapPBR.url!); setIsZoomOpen(true); }} className="bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-2xl text-white hover:bg-white/20 transition-all"><Maximize className="w-5 h-5" /></button>
                          <button onClick={downloadAdjustedImagePBR} className="bg-black/60 backdrop-blur-xl border border-white/10 p-4 rounded-2xl text-white hover:bg-white/20 transition-all"><ArrowDownTrayIcon className="w-5 h-5" /></button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-slate-800 gap-6 animate-pulse">
                        <div className="w-32 h-32 rounded-full bg-white/5 flex items-center justify-center border border-white/5"><Square3Stack3DIcon className="w-16 h-16" /></div>
                        <div className="text-center">
                          <p className="text-sm font-black uppercase tracking-[0.3em] text-slate-600">{activeMapPBR.loading ? tPBR.processing : tPBR.awaiting}</p>
                          {activeMapPBR.error && <p className="text-red-500/60 text-[10px] mt-2 font-bold uppercase">{activeMapPBR.error}</p>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="w-80 bg-[#0f0f13] border-l border-white/5 p-6 flex flex-col gap-8 overflow-y-auto no-scrollbar">
                  <section>
                    <div className="flex items-center justify-between mb-6">
                      <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em]">{tPBR.adjustments}</label>
                      <button onClick={() => { updateAdjustmentsPBR('brightness', 100); updateAdjustmentsPBR('contrast', 100); updateAdjustmentsPBR('saturation', 100); updateAdjustmentsPBR('temperature', 0); }} className="text-[10px] font-black text-slate-500 hover:text-white transition-all uppercase">{tPBR.reset}</button>
                    </div>
                    <div className="space-y-8">
                      {[
                        { label: tPBR.brightness, key: 'brightness', icon: SunIcon, min: 0, max: 200 },
                        { label: tPBR.contrast, key: 'contrast', icon: AdjustmentsHorizontalIcon, min: 0, max: 200 },
                        { label: tPBR.saturation, key: 'saturation', icon: SwatchIcon, min: 0, max: 200 },
                        { label: tPBR.temperature, key: 'temperature', icon: ArrowPathIcon, min: -180, max: 180 },
                      ].map(adj => (
                        <div key={adj.key} className="space-y-4">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2 text-slate-400"><adj.icon className="w-4 h-4" /><span className="text-[10px] font-black uppercase tracking-widest">{adj.label}</span></div>
                            <span className="text-[10px] font-mono font-bold text-white bg-white/5 px-2 py-1 rounded-md">{(activeMapPBR.adjustments as any)[adj.key]}</span>
                          </div>
                          <input type="range" min={adj.min} max={adj.max} value={(activeMapPBR.adjustments as any)[adj.key]} onChange={(e) => updateAdjustmentsPBR(adj.key as any, parseInt(e.target.value))} className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500" />
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="pt-8 border-t border-white/5">
                    <div className="flex items-center justify-between mb-6">
                      <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em]">{tPBR.offsetTitle}</label>
                      <button onClick={() => { updateAdjustmentsPBR('offsetX', 0); updateAdjustmentsPBR('offsetY', 0); }} className="text-[10px] font-black text-slate-500 hover:text-white transition-all uppercase">{tPBR.resetOffset}</button>
                    </div>
                    <div className="space-y-8">
                      {[
                        { label: tPBR.offsetX, key: 'offsetX', icon: ArrowsRightLeftIcon },
                        { label: tPBR.offsetY, key: 'offsetY', icon: ArrowsUpDownIcon },
                      ].map(adj => (
                        <div key={adj.key} className="space-y-4">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2 text-slate-400"><adj.icon className="w-4 h-4" /><span className="text-[10px] font-black uppercase tracking-widest">{adj.label}</span></div>
                            <span className="text-[10px] font-mono font-bold text-white bg-white/5 px-2 py-1 rounded-md">{(activeMapPBR.adjustments as any)[adj.key]}%</span>
                          </div>
                          <input type="range" min="-100" max="100" value={(activeMapPBR.adjustments as any)[adj.key]} onChange={(e) => updateAdjustmentsPBR(adj.key as any, parseInt(e.target.value))} className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500" />
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="pt-8 border-t border-white/5 flex-1 min-h-0 flex flex-col">
                    <div className="flex items-center justify-between mb-6">
                      <label className="text-[10px] font-black text-blue-500 uppercase tracking-[0.2em]">{tPBR.history}</label>
                      {pbrState.history.length > 0 && <button onClick={clearHistoryPBR} className="text-[10px] font-black text-red-500/50 hover:text-red-500 transition-all uppercase">{tPBR.historyClear}</button>}
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 space-y-3 no-scrollbar">
                      {pbrState.history.length === 0 ? (
                        <div className="py-12 text-center">
                          <ClockIcon className="w-8 h-8 text-slate-800 mx-auto mb-3" />
                          <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">{tPBR.historyEmpty}</p>
                        </div>
                      ) : (
                        pbrState.history.map(item => (
                          <div key={item.id} onClick={() => loadFromHistoryPBR(item)} className="group bg-white/5 border border-white/5 hover:border-white/10 p-3 rounded-2xl cursor-pointer transition-all flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-black flex-shrink-0 border border-white/5">
                              {item.maps[0].url ? <img src={item.maps[0].url} className="w-full h-full object-cover" alt="History" /> : <div className="w-full h-full flex items-center justify-center"><PhotoIcon className="w-5 h-5 text-slate-800" /></div>}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-black text-white truncate uppercase tracking-tight">{item.name}</p>
                              <p className="text-[9px] text-slate-500 font-bold mt-1">{new Date(item.timestamp).toLocaleTimeString()}</p>
                            </div>
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity"><ArrowRightHero className="w-4 h-4 text-slate-500" /></div>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
    </>
  )}

      {cropModalOpenPBR && tempImagePBR && (
        <div className="fixed inset-0 bg-black/95 z-[100] flex items-center justify-center p-4 lg:p-12 animate-in fade-in duration-500 backdrop-blur-2xl">
          <div className="bg-[#0f0f13] rounded-[3rem] w-full max-w-5xl h-full max-h-[90vh] flex flex-col overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.8)] border border-white/10">
            <div className="px-10 py-8 border-b border-white/5 flex items-center justify-between bg-white/5">
              <div>
                <h3 className="text-2xl font-black text-white uppercase tracking-tight">{tPBR.cropTitle}</h3>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">{tPBR.dragHint}</p>
              </div>
              <button onClick={() => setCropModalOpenPBR(false)} className="p-3 bg-white/5 rounded-full text-slate-400 hover:text-white transition-all"><XMarkIcon className="w-6 h-6" /></button>
            </div>
            
            <div className="flex-1 bg-black flex items-center justify-center p-12 relative overflow-hidden">
              <div 
                ref={cropContainerRefPBR}
                className="relative max-w-full max-h-full shadow-2xl bg-[#0a0a0e] border border-white/5 select-none"
                onDragOver={(e) => e.preventDefault()}
              >
                <img src={tempImagePBR} className="max-w-full max-h-[55vh] block opacity-40" alt="Crop Source" />
                <div 
                  className="absolute border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.7)] cursor-move group"
                  style={getCropBoxStylesPBR()}
                  onMouseDown={() => setIsMovingCropPBR(true)}
                >
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-30">
                    {[...Array(9)].map((_, i) => <div key={i} className="border border-white/20"></div>)}
                  </div>
                  <div 
                    className="absolute -right-2 -bottom-2 w-6 h-6 bg-white rounded-full cursor-nwse-resize shadow-xl flex items-center justify-center"
                    onMouseDown={(e) => { e.stopPropagation(); setIsResizingCropPBR(true); }}
                  >
                    <div className="w-2 h-2 bg-black rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-10 py-8 border-t border-white/5 flex items-center justify-between bg-white/5">
              <button onClick={handleSkipCropPBR} className="px-8 py-4 rounded-2xl text-xs font-black text-slate-400 hover:text-white uppercase tracking-widest transition-all">{tPBR.cropCancel}</button>
              <button onClick={handleApplyCropPBR} className="px-10 py-4 rounded-2xl text-xs font-black text-white uppercase tracking-widest transition-all shadow-xl bg-blue-600 shadow-blue-500/20 hover:brightness-110">{tPBR.cropConfirm}</button>
            </div>
          </div>
        </div>
      )}

      {isZoomOpen && zoomedImage && (
        <div className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4 lg:p-12 animate-in fade-in zoom-in-95 backdrop-blur-3xl" onClick={() => setIsZoomOpen(false)}>
          <div className="relative max-w-full max-h-full group" onClick={e => e.stopPropagation()}>
            <img src={zoomedImage} className="max-w-full max-h-[90vh] rounded-lg shadow-[0_0_100px_rgba(0,0,0,0.5)] border border-white/10" alt="Zoomed" />
            <button onClick={() => setIsZoomOpen(false)} className="absolute -top-6 -right-6 p-4 bg-white/10 backdrop-blur-xl rounded-full text-white border border-white/10 hover:bg-white/20 transition-all shadow-2xl"><X className="w-6 h-6" /></button>
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-xl px-6 py-3 rounded-2xl border border-white/10 text-white text-[10px] font-black uppercase tracking-[0.3em] opacity-0 group-hover:opacity-100 transition-opacity">Viewport Inspection Mode</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
