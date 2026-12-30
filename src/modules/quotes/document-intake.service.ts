import {
  createEmptyVehicleIntake,
  type CoveragePackage,
  type PaymentFrequency,
  type VehicleIntakeData,
  type VehicleUsage,
} from './quotes.types';

export const GEMINI_API_KEY_STORAGE_KEY = 'theoffice-gemini-api-key';

const VIN_YEAR_MAP: Readonly<Record<string, number>> = {
  '1': 2001,
  '2': 2002,
  '3': 2003,
  '4': 2004,
  '5': 2005,
  '6': 2006,
  '7': 2007,
  '8': 2008,
  '9': 2009,
  A: 2010,
  B: 2011,
  C: 2012,
  D: 2013,
  E: 2014,
  F: 2015,
  G: 2016,
  H: 2017,
  J: 2018,
  K: 2019,
  L: 2020,
  M: 2021,
  N: 2022,
  P: 2023,
  R: 2024,
  S: 2025,
  T: 2026,
  V: 2027,
  W: 2028,
  X: 2029,
};

const KNOWN_BRANDS: readonly string[] = [
  'NISSAN',
  'CHEVROLET',
  'VOLKSWAGEN',
  'TOYOTA',
  'HONDA',
  'MAZDA',
  'KIA',
  'HYUNDAI',
  'FORD',
  'SEAT',
  'SUZUKI',
  'MITSUBISHI',
  'MG',
  'CHIREY',
  'BYD',
  'BMW',
  'MERCEDES-BENZ',
  'MERCEDES',
  'AUDI',
  'VOLVO',
  'JEEP',
  'DODGE',
  'RAM',
  'FIAT',
  'PEUGEOT',
  'RENAULT',
  'SUBARU',
  'ACURA',
  'CUPRA',
  'TESLA',
];

const VALID_VIN_REGEX = /\b([A-HJ-NPR-Z0-9]{17})\b/g;
const PLATE_REGEX = /\b([A-Z]{3}[- ]?\d{2,3}[- ]?[A-Z0-9]{1,2})\b/;
const CP_LABELED_REGEX = /(?:C\.?P\.?|CODIGO\s+POSTAL|POSTAL)\s*[:#-]?\s*(\d{5})\b/i;
const CP_STANDALONE_REGEX = /\b(\d{5})\b/;
const YEAR_REGEX = /\b(199\d|20[0-2]\d)\b/;

export interface DocumentExtractionResult {
  readonly vehicle: VehicleIntakeData;
  readonly detectedFields: readonly string[];
  readonly missingRequiredFields: readonly string[];
}

export function getStoredGeminiApiKey(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveStoredGeminiApiKey(apiKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      window.localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, trimmed);
    }
  } catch {
    // Mantiene la app funcional si el navegador restringe localStorage
  }
}

export function decodeYearFromVin(vin: string): number | null {
  const normalized = vin.trim().toUpperCase();
  if (normalized.length !== 17 || /[IOQ]/.test(normalized)) {
    return null;
  }
  const code = normalized.charAt(9);
  return VIN_YEAR_MAP[code] ?? null;
}

function extractLabeledValue(rawText: string, labels: readonly string[]): string {
  const pattern = new RegExp(
    `(?:${labels.join('|')})\\s*[:#-]?\\s*([^\\n\\r,;]+)`,
    'i',
  );
  const match = pattern.exec(rawText);
  return match?.[1]?.trim() ?? '';
}

function detectBrand(upperText: string): string {
  for (const brand of KNOWN_BRANDS) {
    const escaped = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(upperText)) {
      return brand === 'MERCEDES' ? 'MERCEDES-BENZ' : brand;
    }
  }
  return '';
}

function detectUsage(upperText: string): VehicleUsage {
  if (/\b(UBER|DIDI|CABIFY|INDRIVE|PLATAFORMA)\b/.test(upperText)) {
    return 'plataforma';
  }
  if (/\b(COMERCIAL|CARGA|REPARTO|FLOTILLA|EMPRESA)\b/.test(upperText)) {
    return 'comercial';
  }
  return 'particular';
}

function detectCoverage(upperText: string): CoveragePackage {
  if (/\b(LIMITADA)\b/.test(upperText)) return 'limitada';
  if (/\b(RESPONSABILIDAD\s+CIVIL|SOLO\s+RC|\bRC\b)\b/.test(upperText)) return 'rc';
  return 'amplia';
}

function detectPaymentFrequency(upperText: string): PaymentFrequency {
  if (/\bMENSUAL\b/.test(upperText)) return 'mensual';
  if (/\bTRIMESTRAL\b/.test(upperText)) return 'trimestral';
  if (/\bSEMESTRAL\b/.test(upperText)) return 'semestral';
  return 'anual';
}

function computeMissingRequired(vehicle: VehicleIntakeData): string[] {
  const missing: string[] = [];
  if (!vehicle.brand.trim()) missing.push('marca');
  if (!vehicle.model.trim()) missing.push('submarca');
  if (!vehicle.year) missing.push('año');
  if (!/^\d{5}$/.test(vehicle.postalCode.trim())) missing.push('codigo postal');
  return missing;
}

export function extractVehicleDataFromText(rawText: string): DocumentExtractionResult {
  const vehicle = createEmptyVehicleIntake();
  const detected: string[] = [];
  const upper = rawText.toUpperCase();

  // 1. NIV / VIN (17 caracteres alfanumericos sin I, O, Q)
  const vinMatches = upper.match(VALID_VIN_REGEX);
  const candidateVin = vinMatches?.find((token) => /\d/.test(token) && /[A-Z]/.test(token)) ?? '';
  if (candidateVin) {
    vehicle.vin = candidateVin;
    detected.push('vin');
  }

  // 2. Marca
  const labeledBrand = extractLabeledValue(rawText, ['MARCA']);
  const detectedBrand = labeledBrand ? labeledBrand.toUpperCase() : detectBrand(upper);
  if (detectedBrand) {
    vehicle.brand = detectedBrand;
    detected.push('brand');
  }

  // 3. Submarca / Linea / Modelo
  const labeledModel = extractLabeledValue(rawText, ['SUBMARCA', 'LINEA', 'LÍNEA', 'MODELO']);
  if (labeledModel) {
    // Evita confundir un campo "MODELO: 2022" con el nombre del vehiculo
    if (/^\d{4}$/.test(labeledModel)) {
      vehicle.year = Number(labeledModel);
      detected.push('year');
    } else {
      vehicle.model = labeledModel.toUpperCase();
      detected.push('model');
    }
  }

  // 4. Version / Descripcion
  const labeledVersion = extractLabeledValue(rawText, ['VERSION', 'VERSIÓN', 'DESCRIPCION', 'DESCRIPCIÓN']);
  if (labeledVersion) {
    vehicle.version = labeledVersion;
    detected.push('version');
  }

  // 5. Año (explicito o decodificado desde el 10mo caracter del NIV)
  if (!vehicle.year) {
    const labeledYear = extractLabeledValue(rawText, ['AÑO', 'ANO', 'MODELO']);
    const explicitYearMatch =
      YEAR_REGEX.exec(labeledYear) ?? YEAR_REGEX.exec(rawText);
    if (explicitYearMatch?.[1]) {
      vehicle.year = Number(explicitYearMatch[1]);
      detected.push('year');
    } else if (vehicle.vin) {
      const vinYear = decodeYearFromVin(vehicle.vin);
      if (vinYear) {
        vehicle.year = vinYear;
        detected.push('year');
      }
    }
  }

  // 6. Placas mexicanas
  const labeledPlate = extractLabeledValue(rawText, ['PLACA', 'PLACAS']);
  const plateMatch = PLATE_REGEX.exec((labeledPlate || upper).toUpperCase());
  if (plateMatch?.[1]) {
    vehicle.plates = plateMatch[1].replace(/\s+/g, '');
    detected.push('plates');
  }

  // 7. Codigo postal (5 digitos)
  const cpMatch = CP_LABELED_REGEX.exec(rawText) ?? CP_STANDALONE_REGEX.exec(rawText);
  if (cpMatch?.[1]) {
    vehicle.postalCode = cpMatch[1];
    detected.push('postalCode');
  }

  // 8. Propietario / Asegurado
  const owner = extractLabeledValue(rawText, ['PROPIETARIO', 'ASEGURADO', 'TITULAR', 'NOMBRE']);
  if (owner) {
    vehicle.ownerName = owner;
    detected.push('ownerName');
  }

  vehicle.usage = detectUsage(upper);
  vehicle.coverage = detectCoverage(upper);
  vehicle.paymentFrequency = detectPaymentFrequency(upper);

  return {
    vehicle,
    detectedFields: detected,
    missingRequiredFields: computeMissingRequired(vehicle),
  };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] ?? '' : result;
      if (!base64) {
        reject(new Error('No se pudo codificar el documento en base64.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

function asCleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function extractVehicleDataWithGemini(
  file: File,
  apiKey: string,
): Promise<DocumentExtractionResult> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('Ingresa tu Gemini API Key local para leer imagenes o PDFs automaticamente.');
  }

  const supportedMime =
    file.type && /^(image\/(jpeg|jpg|png|webp)|application\/pdf)$/i.test(file.type)
      ? file.type
      : null;
  if (!supportedMime) {
    throw new Error('Formato no compatible. Usa JPG, PNG, WebP o PDF.');
  }

  const base64Data = await readFileAsBase64(file);
  const prompt = [
    'Extrae los datos vehiculares de este documento mexicano (tarjeta de circulacion, factura o poliza).',
    'Responde exclusivamente JSON con las llaves:',
    'brand, model, year (numero o null), version, vin, plates, postalCode (5 digitos),',
    'usage (particular|plataforma|comercial), coverage (amplia|limitada|rc), ownerName.',
    'Si un campo no aparece, deja cadena vacia o null.',
  ].join(' ');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(cleanKey)}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: supportedMime, data: base64Data } },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini respondio con error HTTP ${response.status}. Verifica tu API Key.`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const jsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!jsonText) {
    throw new Error('Gemini no devolvio datos extraidos del documento.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonText) as Record<string, unknown>;
  } catch {
    throw new Error('La respuesta de Gemini no contiene JSON valido.');
  }

  const base = createEmptyVehicleIntake();
  const parsedYear =
    typeof parsed.year === 'number' && Number.isInteger(parsed.year)
      ? parsed.year
      : decodeYearFromVin(asCleanString(parsed.vin));

  const vehicle: VehicleIntakeData = {
    ...base,
    brand: asCleanString(parsed.brand).toUpperCase(),
    model: asCleanString(parsed.model).toUpperCase(),
    year: parsedYear,
    version: asCleanString(parsed.version),
    vin: asCleanString(parsed.vin).toUpperCase(),
    plates: asCleanString(parsed.plates).toUpperCase(),
    postalCode: asCleanString(parsed.postalCode).replace(/\D/g, '').slice(0, 5),
    ownerName: asCleanString(parsed.ownerName),
    usage:
      parsed.usage === 'plataforma' || parsed.usage === 'comercial'
        ? parsed.usage
        : 'particular',
    coverage:
      parsed.coverage === 'limitada' || parsed.coverage === 'rc' ? parsed.coverage : 'amplia',
  };

  const detectedFields = (Object.keys(vehicle) as Array<keyof VehicleIntakeData>).filter((key) => {
    const val = vehicle[key];
    return val !== null && val !== '';
  });

  return {
    vehicle,
    detectedFields,
    missingRequiredFields: computeMissingRequired(vehicle),
  };
}
