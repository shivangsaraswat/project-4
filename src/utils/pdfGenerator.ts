import jsPDF from 'jspdf';

interface PlaceholderConfig {
  id: string;
  type: 'name' | 'description' | 'position' | 'tenure' | 'certificateId' | 'qr';
  x: number;
  y: number;
  fontSize: number;
  fontColor: string;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  textAlign: 'left' | 'center' | 'right';
  width?: number;
  height?: number;
}

interface CertificateData {
  recipientName: string;
  position: string;
  tenure: string;
  certificateId: string;
  description: string;
  templateImageUrl?: string;
  placeholders: PlaceholderConfig[];
}

// Get content for each placeholder type
const getPlaceholderContent = (placeholder: PlaceholderConfig, certificateData: CertificateData): string => {
  switch (placeholder.type) {
    case 'name':
      return certificateData.recipientName;
    case 'description':
      return certificateData.description;
    case 'position':
      return certificateData.position;
    case 'tenure':
      return certificateData.tenure;
    case 'certificateId':
      return certificateData.certificateId;
    case 'qr':
      return 'QR';
    default:
      return `{${placeholder.type}}`;
  }
};

// Create exact replica of live preview as canvas
const createExactLivePreviewCanvas = (certificateData: CertificateData): HTMLCanvasElement => {
  // Use exact dimensions from live preview (aspect ratio 4:3)
  const canvasWidth = 800; // Base width
  const canvasHeight = 600; // Base height (4:3 ratio)
  
  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  
  const ctx = canvas.getContext('2d')!;
  
  // White background
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  
  // If template image exists, draw it first
  if (certificateData.templateImageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    return new Promise<HTMLCanvasElement>((resolve) => {
      img.onload = () => {
        // Draw background image to fit container (object-contain behavior)
        const imgRatio = img.width / img.height;
        const canvasRatio = canvasWidth / canvasHeight;
        
        let drawWidth, drawHeight, drawX, drawY;
        
        if (imgRatio > canvasRatio) {
          // Image is wider than canvas ratio
          drawWidth = canvasWidth;
          drawHeight = canvasWidth / imgRatio;
          drawX = 0;
          drawY = (canvasHeight - drawHeight) / 2;
        } else {
          // Image is taller than canvas ratio
          drawWidth = canvasHeight * imgRatio;
          drawHeight = canvasHeight;
          drawX = (canvasWidth - drawWidth) / 2;
          drawY = 0;
        }
        
        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
        
        // Draw placeholders on top
        drawPlaceholdersOnCanvas(ctx, certificateData, canvasWidth, canvasHeight);
        
        resolve(canvas);
      };
      
      img.onerror = () => {
        // If image fails to load, just draw placeholders
        drawPlaceholdersOnCanvas(ctx, certificateData, canvasWidth, canvasHeight);
        resolve(canvas);
      };
      
      img.src = certificateData.templateImageUrl!;
    }) as any;
  } else {
    // No template image, just draw placeholders
    drawPlaceholdersOnCanvas(ctx, certificateData, canvasWidth, canvasHeight);
    return canvas;
  }
};

// Draw placeholders with EXACT same positioning as live preview
const drawPlaceholdersOnCanvas = (
  ctx: CanvasRenderingContext2D, 
  certificateData: CertificateData, 
  canvasWidth: number, 
  canvasHeight: number
): void => {
  certificateData.placeholders.forEach((placeholder) => {
    const content = getPlaceholderContent(placeholder, certificateData);
    
    if (placeholder.type === 'qr') {
      // Draw QR placeholder box
      const x = (placeholder.x / 100) * canvasWidth;
      const y = (placeholder.y / 100) * canvasHeight;
      const width = placeholder.width || 100;
      const height = placeholder.height || 100;
      
      // Center the QR box
      const qrX = x - width / 2;
      const qrY = y - height / 2;
      
      // Draw dashed border
      ctx.strokeStyle = '#666666';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(qrX, qrY, width, height);
      
      // Draw QR text
      ctx.fillStyle = '#666666';
      ctx.font = '12px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('QR', x, y);
      
      // Reset line dash
      ctx.setLineDash([]);
    } else {
      // Draw text with EXACT same positioning as live preview
      const x = (placeholder.x / 100) * canvasWidth;
      const y = (placeholder.y / 100) * canvasHeight;
      
      // Set font properties - EXACT same as live preview (fontSize * 0.8)
      const fontSize = placeholder.fontSize * 0.8;
      const fontWeight = placeholder.fontWeight === 'bold' ? 'bold' : 'normal';
      ctx.font = `${fontWeight} ${fontSize}px ${placeholder.fontFamily}`;
      ctx.fillStyle = placeholder.fontColor;
      
      // Set text alignment
      ctx.textAlign = placeholder.textAlign as CanvasTextAlign;
      
      if (placeholder.type === 'description') {
        // Multi-line text handling for description
        ctx.textBaseline = 'top'; // Start from top for multi-line
        
        const maxWidth = placeholder.width || 250;
        const lineHeight = fontSize * 1.2;
        const words = content.split(' ');
        const lines: string[] = [];
        let currentLine = words[0];
        
        for (let i = 1; i < words.length; i++) {
          const word = words[i];
          const width = ctx.measureText(currentLine + ' ' + word).width;
          if (width < maxWidth) {
            currentLine += ' ' + word;
          } else {
            lines.push(currentLine);
            currentLine = word;
          }
        }
        lines.push(currentLine);
        
        // Calculate starting Y position to match live preview
        const textY = y - (lines.length * lineHeight) / 2;
        
        // Draw each line
        lines.forEach((line, index) => {
          const lineY = textY + (index * lineHeight);
          ctx.fillText(line, x, lineY, maxWidth);
        });
      } else {
        // Single line text
        ctx.textBaseline = 'middle';
        ctx.fillText(content, x, y);
      }
    }
  });
};

export const generateCertificatePDF = async (
  certificateData: CertificateData,
  filename?: string
): Promise<void> => {
  try {
    // Create canvas with EXACT live preview rendering
    const canvas = await createExactLivePreviewCanvas(certificateData);
    
    // Create PDF in landscape format
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // A4 landscape dimensions
    const pdfWidth = 297; // mm
    const pdfHeight = 210; // mm
    
    // Convert canvas to image and add to PDF
    const imgData = canvas.toDataURL('image/png', 1.0);
    
    // Scale to fit PDF while maintaining aspect ratio
    const canvasRatio = canvas.width / canvas.height;
    const pdfRatio = pdfWidth / pdfHeight;
    
    let imgWidth, imgHeight, imgX, imgY;
    
    if (canvasRatio > pdfRatio) {
      // Canvas is wider than PDF
      imgWidth = pdfWidth;
      imgHeight = pdfWidth / canvasRatio;
      imgX = 0;
      imgY = (pdfHeight - imgHeight) / 2;
    } else {
      // Canvas is taller than PDF
      imgHeight = pdfHeight;
      imgWidth = pdfHeight * canvasRatio;
      imgX = (pdfWidth - imgWidth) / 2;
      imgY = 0;
    }
    
    pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth, imgHeight);

    // Save the PDF
    const finalFilename = filename || `certificate-${certificateData.certificateId}.pdf`;
    pdf.save(finalFilename);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw new Error('Failed to generate PDF');
  }
};

export const generateCertificatePDFBlob = async (
  certificateData: CertificateData
): Promise<Blob> => {
  try {
    // Create canvas with EXACT live preview rendering
    const canvas = await createExactLivePreviewCanvas(certificateData);
    
    // Create PDF in landscape format
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4'
    });

    // A4 landscape dimensions
    const pdfWidth = 297; // mm
    const pdfHeight = 210; // mm
    
    // Convert canvas to image and add to PDF
    const imgData = canvas.toDataURL('image/png', 1.0);
    
    // Scale to fit PDF while maintaining aspect ratio
    const canvasRatio = canvas.width / canvas.height;
    const pdfRatio = pdfWidth / pdfHeight;
    
    let imgWidth, imgHeight, imgX, imgY;
    
    if (canvasRatio > pdfRatio) {
      // Canvas is wider than PDF
      imgWidth = pdfWidth;
      imgHeight = pdfWidth / canvasRatio;
      imgX = 0;
      imgY = (pdfHeight - imgHeight) / 2;
    } else {
      // Canvas is taller than PDF
      imgHeight = pdfHeight;
      imgWidth = pdfHeight * canvasRatio;
      imgX = (pdfWidth - imgWidth) / 2;
      imgY = 0;
    }
    
    pdf.addImage(imgData, 'PNG', imgX, imgY, imgWidth, imgHeight);

    // Return as blob
    return pdf.output('blob');
  } catch (error) {
    console.error('Error generating PDF blob:', error);
    throw new Error('Failed to generate PDF blob');
  }
};
