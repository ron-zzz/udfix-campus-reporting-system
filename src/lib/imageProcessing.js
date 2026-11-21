// Browser-side photo processing for report evidence.
//
// prepareEvidenceImage() shrinks every photo before anything is sent: the AI check, the
// upload to Supabase Storage, and the saved file all use the smaller copy. Re-encoding
// also strips EXIF metadata, including the GPS location phones embed in photos.
//
// computeImageHash() returns a perceptual hash (dHash) used to spot the same photo being
// reused in another report, even after it was re-saved, resized, or recompressed.

const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 0.85;
// Matches the report-evidence bucket and report_images.size_bytes limits.
export const MAX_STORED_BYTES = 5 * 1024 * 1024;

// dHash compares neighbouring cells of a 9x8 grayscale grid. The grid is averaged from a
// larger thumbnail so the hash depends on the picture, not on how the browser samples it.
const HASH_COLUMNS = 9;
const HASH_ROWS = 8;
const CELL_PX = 16;
// Nearly uniform images (a blank wall, a black photo) would all share one hash, so they
// are not hashed. Measured as the gray-level range across the grid (0-255).
const MIN_HASH_CONTRAST = 12;

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Fall back to an <img> element below (older browsers, or unsupported options).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function sizeOf(source) {
  return {
    width: source.naturalWidth || source.width,
    height: source.naturalHeight || source.height,
  };
}

function releaseImage(source) {
  if (typeof source?.close === 'function') source.close();
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The browser could not encode the photo.'))),
      type,
      quality,
    );
  });
}

// Draws `source` onto a new canvas of the given size, on a white background so
// transparent PNG areas don't turn black when saved as JPEG.
function drawToCanvas(source, width, height, options) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', options);
  if (!context) throw new Error('The browser could not create a drawing surface for the photo.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, 0, 0, width, height);
  return { canvas, context };
}

// Returns a JPEG File whose longest edge is at most 1600 px. Throws if the photo can't be
// decoded (corrupt file, unsupported format, or too large for the device's memory).
export async function prepareEvidenceImage(file) {
  const source = await decodeImage(file);
  try {
    const { width, height } = sizeOf(source);
    if (!width || !height) throw new Error('The photo has no readable dimensions.');

    const scale = Math.min(1, MAX_EDGE_PX / Math.max(width, height));
    const { canvas } = drawToCanvas(
      source,
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
    const blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY);
    if (blob.size > MAX_STORED_BYTES) throw new Error('The processed photo is still larger than 5 MB.');

    const baseName = (file.name || '').replace(/\.[^.]*$/, '') || 'photo';
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
  } finally {
    releaseImage(source);
  }
}

// The AI photo check needs far less detail than the stored evidence, and the request must
// stay under Vercel's 4.5 MB body limit, so photos sent for analysis are smaller still.
const ANALYSIS_MAX_EDGE_PX = 1024;
const ANALYSIS_JPEG_QUALITY = 0.8;

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('The browser could not read the photo.'));
    reader.readAsDataURL(blob);
  });
}

// Returns a JPEG data URL whose longest edge is at most 1024 px, for /api/analyze-report.
// Throws if the photo can't be decoded.
export async function prepareAnalysisImage(file) {
  const source = await decodeImage(file);
  try {
    const { width, height } = sizeOf(source);
    if (!width || !height) throw new Error('The photo has no readable dimensions.');

    const scale = Math.min(1, ANALYSIS_MAX_EDGE_PX / Math.max(width, height));
    const { canvas } = drawToCanvas(
      source,
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
    return blobToDataUrl(await canvasToBlob(canvas, 'image/jpeg', ANALYSIS_JPEG_QUALITY));
  } finally {
    releaseImage(source);
  }
}

// Returns a 16-character hex dHash, or null when the image is too uniform to compare
// reliably. Throws if the photo can't be decoded.
export async function computeImageHash(file) {
  const source = await decodeImage(file);
  try {
    const width = HASH_COLUMNS * CELL_PX;
    const height = HASH_ROWS * CELL_PX;
    const { context } = drawToCanvas(source, width, height, { willReadFrequently: true });
    const { data } = context.getImageData(0, 0, width, height);

    // Average each CELL_PX x CELL_PX block into one gray value.
    const grid = new Array(HASH_COLUMNS * HASH_ROWS).fill(0);
    for (let y = 0; y < height; y += 1) {
      const row = Math.floor(y / CELL_PX);
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4;
        const gray = 0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2];
        grid[row * HASH_COLUMNS + Math.floor(x / CELL_PX)] += gray;
      }
    }
    const cellArea = CELL_PX * CELL_PX;
    for (let index = 0; index < grid.length; index += 1) grid[index] /= cellArea;

    if (Math.max(...grid) - Math.min(...grid) < MIN_HASH_CONTRAST) return null;

    // One bit per row-neighbour comparison: 8 rows x 8 comparisons = 64 bits.
    let hex = '';
    for (let row = 0; row < HASH_ROWS; row += 1) {
      let byte = 0;
      for (let column = 0; column < HASH_COLUMNS - 1; column += 1) {
        const left = grid[row * HASH_COLUMNS + column];
        const right = grid[row * HASH_COLUMNS + column + 1];
        byte = (byte << 1) | (left > right ? 1 : 0);
      }
      hex += byte.toString(16).padStart(2, '0');
    }
    return hex;
  } finally {
    releaseImage(source);
  }
}
