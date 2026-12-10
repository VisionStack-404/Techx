export interface PresetBannerOption {
  id: string;
  label: string;
  backgroundCss: string;
}

export const PRESET_TECH_BANNERS: PresetBannerOption[] = [
  {
    id: 'txp-horizon',
    label: 'TXP Horizon',
    backgroundCss:
      'radial-gradient(circle at 20% 35%, rgba(29, 155, 240, 0.42), transparent 55%), radial-gradient(circle at 82% 70%, rgba(120, 86, 255, 0.30), transparent 55%), linear-gradient(135deg, #070B12 0%, #0F172A 100%)',
  },
  {
    id: 'circuit-grid',
    label: 'Circuit Grid',
    backgroundCss:
      'linear-gradient(rgba(29, 155, 240, 0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(29, 155, 240, 0.14) 1px, transparent 1px), radial-gradient(circle at 75% 25%, rgba(29, 155, 240, 0.28), transparent 50%), linear-gradient(180deg, #040914 0%, #0C1A2E 100%)',
  },
  {
    id: 'terminal-kernel',
    label: 'Kernel Glow',
    backgroundCss:
      'radial-gradient(circle at 25% 65%, rgba(0, 186, 124, 0.32), transparent 52%), radial-gradient(circle at 78% 30%, rgba(29, 155, 240, 0.28), transparent 50%), linear-gradient(135deg, #040D0A 0%, #0A181B 100%)',
  },
  {
    id: 'obsidian-x',
    label: 'Lights Out',
    backgroundCss:
      'repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 18px), linear-gradient(135deg, #000000 0%, #16181C 100%)',
  },
];

export function getPresetBannerById(id?: string): PresetBannerOption {
  return PRESET_TECH_BANNERS.find((b) => b.id === id) || PRESET_TECH_BANNERS[0];
}

export function validateImageFile(file: File): string | null {
  if (!file) return 'No file selected.';
  if (!file.type.startsWith('image/')) {
    return 'Please select a valid image file (PNG, JPG, WebP, or GIF).';
  }
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    return 'Image must be smaller than 10 MB.';
  }
  return null;
}

export function computeCenterCropRect(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number,
  targetHeight: number
): { sx: number; sy: number; sw: number; sh: number } {
  if (srcWidth <= 0 || srcHeight <= 0 || targetWidth <= 0 || targetHeight <= 0) {
    return { sx: 0, sy: 0, sw: srcWidth, sh: srcHeight };
  }
  const targetRatio = targetWidth / targetHeight;
  const srcRatio = srcWidth / srcHeight;

  if (srcRatio > targetRatio) {
    const sw = srcHeight * targetRatio;
    const sx = (srcWidth - sw) / 2;
    return { sx, sy: 0, sw, sh: srcHeight };
  }
  const sh = srcWidth / targetRatio;
  const sy = (srcHeight - sh) / 2;
  return { sx: 0, sy, sw: srcWidth, sh };
}

export async function compressProfileImage(
  file: File,
  kind: 'avatar' | 'banner'
): Promise<string> {
  const err = validateImageFile(file);
  if (err) {
    throw new Error(err);
  }

  const targetWidth = kind === 'avatar' ? 400 : 1200;
  const targetHeight = kind === 'avatar' ? 400 : 400;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode selected image file.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser canvas is unavailable for image processing.');
    }

    const { sx, sy, sw, sh } = computeCenterCropRect(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      targetWidth,
      targetHeight
    );
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
    return canvas.toDataURL('image/jpeg', 0.84);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
