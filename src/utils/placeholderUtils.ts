import { TemplatePlaceholder } from '../types';

/**
 * Extract placeholders from Fabric.js JSON
 * Looks for text objects containing {placeholder} syntax
 */
export function extractPlaceholdersFromFabricJson(fabricJson: any): TemplatePlaceholder[] {
  const placeholders: TemplatePlaceholder[] = [];
  const foundKeys = new Set<string>();

  function processObject(obj: any) {
    if (obj.type === 'text' && obj.text) {
      // Find all {placeholder} patterns in text
      const matches = obj.text.match(/\{([^}]+)\}/g);
      if (matches) {
        matches.forEach((match: string) => {
          const key = match.slice(1, -1); // Remove { and }
          if (!foundKeys.has(key)) {
            foundKeys.add(key);
            
            // Determine placeholder type and label
            let type: 'text' | 'qrcode' = 'text';
            let label = key.charAt(0).toUpperCase() + key.slice(1);
            
            if (key.toLowerCase().includes('qr') || key.toLowerCase().includes('code')) {
              type = 'qrcode';
              label = 'QR Code';
            } else if (key.toLowerCase() === 'name') {
              label = 'Recipient Name';
            } else if (key.toLowerCase() === 'position') {
              label = 'Position';
            } else if (key.toLowerCase() === 'tenure') {
              label = 'Tenure Period';
            } else if (key.toLowerCase().includes('id')) {
              label = 'Certificate ID';
            }

            placeholders.push({
              key,
              type,
              label,
              required: key !== 'tenure' // tenure is optional
            });
          }
        });
      }
    }

    // Process groups and nested objects
    if (obj.objects && Array.isArray(obj.objects)) {
      obj.objects.forEach(processObject);
    }
  }

  // Process all objects in the fabric JSON
  if (fabricJson.objects && Array.isArray(fabricJson.objects)) {
    fabricJson.objects.forEach(processObject);
  }

  return placeholders;
}

/**
 * Replace placeholders in Fabric.js JSON with actual values
 */
export function replacePlaceholdersInFabricJson(
  fabricJson: any, 
  values: Record<string, string>
): any {
  const jsonStr = JSON.stringify(fabricJson);
  let updatedJsonStr = jsonStr;

  // Replace all {placeholder} patterns with actual values
  Object.entries(values).forEach(([key, value]) => {
    const regex = new RegExp(`\\{${key}\\}`, 'g');
    updatedJsonStr = updatedJsonStr.replace(regex, value || '');
  });

  return JSON.parse(updatedJsonStr);
}

/**
 * Generate QR code data URL
 */
export async function generateQRCodeDataURL(data: string): Promise<string> {
  // Using a simple QR code generation approach
  // In production, you might want to use a proper QR code library
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(data)}`;
  
  try {
    const response = await fetch(qrApiUrl);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    // Return a placeholder QR code data URL
    return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YwZjBmMCIvPjx0ZXh0IHg9IjEwMCIgeT0iMTAwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBkeT0iLjNlbSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE0Ij5RUiBDb2RlPC90ZXh0Pjwvc3ZnPg==';
  }
}

/**
 * Validate required placeholders are filled
 */
export function validatePlaceholderValues(
  placeholders: TemplatePlaceholder[],
  values: Record<string, string>
): { isValid: boolean; missingFields: string[] } {
  const missingFields: string[] = [];

  placeholders.forEach(placeholder => {
    if (placeholder.required && (!values[placeholder.key] || values[placeholder.key].trim() === '')) {
      missingFields.push(placeholder.label);
    }
  });

  return {
    isValid: missingFields.length === 0,
    missingFields
  };
}