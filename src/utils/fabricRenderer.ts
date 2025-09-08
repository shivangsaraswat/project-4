import puppeteer, { Browser } from 'puppeteer';
import fs from 'fs/promises';
import QRCode from 'qrcode';

export interface FabricTemplateData {
  json: any; // Fabric.js JSON
  canvasSize: { width: number; height: number };
  backgroundImage?: string;
}

export interface CertificateData {
  recipientName: string;
  position: string;
  tenure: string;
  certificateId: string;
  description?: string;
  qrCodeUrl?: string;
  issueDate?: string;
  issuedBy?: string;
}

export interface RenderOptions {
  format?: 'png' | 'pdf' | 'both';
  quality?: number;
  dpi?: number;
  outputDir?: string;
}

class FabricToHtmlRenderer {
  private browser: Browser | null = null;
  
  async initialize() {
    if (this.browser) return;
    
    this.browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Convert Fabric.js JSON to HTML/CSS
   */
  private async fabricJsonToHtml(fabricJson: any, templateData: FabricTemplateData, certificateData: CertificateData): Promise<string> {
    const { width, height } = templateData.canvasSize;
    
    let objectsHtml = '';
    
    // Process each Fabric.js object
    if (fabricJson.objects) {
      for (const obj of fabricJson.objects) {
        if (obj.type === 'image' && obj.name === 'background') {
          // Background image is handled separately
          continue;
        }
        
        const styles = this.objectToStyles(obj);
        const content = await this.getObjectContent(obj, certificateData);
        
        objectsHtml += `<div style="${styles}">${content}</div>\n`;
      }
    }

    const backgroundStyle = templateData.backgroundImage 
      ? `background-image: url('${templateData.backgroundImage}'); background-size: contain; background-repeat: no-repeat; background-position: center;`
      : 'background-color: white;';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Arial:wght@400;700&family=Helvetica+Neue:wght@400;700&family=Times+New+Roman:wght@400;700&family=Georgia:wght@400;700&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: Arial, sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
          
          .certificate-container {
            position: relative;
            width: ${width}px;
            height: ${height}px;
            ${backgroundStyle}
            overflow: hidden;
          }
          
          .fabric-object {
            position: absolute;
            transform-origin: top left;
          }
        </style>
      </head>
      <body>
        <div class="certificate-container">
          ${objectsHtml}
        </div>
      </body>
      </html>
    `;
  }

  /**
   * Convert Fabric.js object to CSS styles
   */
  private objectToStyles(obj: any): string {
    const styles: string[] = [];
    
    styles.push('position: absolute');
    styles.push('transform-origin: top left');
    
    // Position
    if (obj.left !== undefined) {
      styles.push(`left: ${obj.left}px`);
    }
    if (obj.top !== undefined) {
      styles.push(`top: ${obj.top}px`);
    }
    
    // Size and scale
    if (obj.width !== undefined) {
      styles.push(`width: ${obj.width}px`);
    }
    if (obj.height !== undefined) {
      styles.push(`height: ${obj.height}px`);
    }
    
    // Transform for scale and rotation
    const transforms: string[] = [];
    if (obj.scaleX && obj.scaleX !== 1) {
      transforms.push(`scaleX(${obj.scaleX})`);
    }
    if (obj.scaleY && obj.scaleY !== 1) {
      transforms.push(`scaleY(${obj.scaleY})`);
    }
    if (obj.angle && obj.angle !== 0) {
      transforms.push(`rotate(${obj.angle}deg)`);
    }
    if (transforms.length > 0) {
      styles.push(`transform: ${transforms.join(' ')}`);
    }
    
    // Text-specific styles
    if (obj.type === 'text') {
      if (obj.fontSize) {
        styles.push(`font-size: ${obj.fontSize}px`);
      }
      if (obj.fontFamily) {
        styles.push(`font-family: "${obj.fontFamily}"`);
      }
      if (obj.fontWeight) {
        styles.push(`font-weight: ${obj.fontWeight}`);
      }
      if (obj.fill) {
        styles.push(`color: ${obj.fill}`);
      }
      if (obj.textAlign) {
        styles.push(`text-align: ${obj.textAlign}`);
      }
      if (obj.lineHeight) {
        styles.push(`line-height: ${obj.lineHeight}`);
      }
      
      styles.push('white-space: pre-wrap');
      styles.push('word-wrap: break-word');
    }
    
    return styles.join('; ');
  }

  /**
   * Get object content with placeholder replacement
   */
  private async getObjectContent(obj: any, certificateData: CertificateData): Promise<string> {
    if (obj.type === 'text') {
      let text = obj.text || '';
      
      // Replace placeholders with actual data
      text = text
        .replace(/\{\{name\}\}/g, certificateData.recipientName)
        .replace(/\{\{position\}\}/g, certificateData.position)
        .replace(/\{\{tenure\}\}/g, certificateData.tenure)
        .replace(/\{\{certificateId\}\}/g, certificateData.certificateId)
        .replace(/\{\{description\}\}/g, certificateData.description || '')
        .replace(/\{\{issueDate\}\}/g, certificateData.issueDate || new Date().toLocaleDateString())
        .replace(/\{\{issuedBy\}\}/g, certificateData.issuedBy || '');
      
      return this.escapeHtml(text);
    }
    
    if (obj.type === 'group' && obj.placeholderType === 'qr') {
      // Generate QR code as data URL
      if (certificateData.qrCodeUrl) {
        try {
          const qrDataUrl = await QRCode.toDataURL(certificateData.qrCodeUrl, {
            width: obj.width || 100,
            margin: 1,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          });
          return `<img src="${qrDataUrl}" alt="QR Code" style="width: 100%; height: 100%;" />`;
        } catch (error) {
          console.error('Error generating QR code:', error);
          return '<div style="background: #f0f0f0; border: 2px dashed #888; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; font-size: 12px; color: #666;">QR Code</div>';
        }
      }
    }
    
    return '';
  }

  /**
   * Escape HTML entities
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Render certificate to PNG/PDF using Puppeteer
   */
  async renderCertificate(
    templateData: FabricTemplateData,
    certificateData: CertificateData,
    options: RenderOptions = {}
  ): Promise<{ pngBuffer?: Buffer; pdfBuffer?: Buffer }> {
    await this.initialize();
    
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    const page = await this.browser.newPage();
    
    try {
      const { width, height } = templateData.canvasSize;
      const dpi = options.dpi || 2;
      
      // Set viewport with high DPI for crisp rendering
      await page.setViewport({
        width: width,
        height: height,
        deviceScaleFactor: dpi
      });

      // Generate HTML content
      const html = await this.fabricJsonToHtml(templateData.json, templateData, certificateData);
      
      // Load HTML content
      await page.setContent(html, {
        waitUntil: 'networkidle0',
        timeout: 30000
      });

      const result: { pngBuffer?: Buffer; pdfBuffer?: Buffer } = {};

      // Generate PNG
      if (options.format === 'png' || options.format === 'both' || !options.format) {
        const pngData = await page.screenshot({
          type: 'png',
          fullPage: true,
          omitBackground: false
        });
        result.pngBuffer = Buffer.from(pngData);
      }

      // Generate PDF
      if (options.format === 'pdf' || options.format === 'both') {
        const pdfData = await page.pdf({
          width: `${width}px`,
          height: `${height}px`,
          printBackground: true,
          margin: { top: 0, right: 0, bottom: 0, left: 0 }
        });
        result.pdfBuffer = Buffer.from(pdfData);
      }

      return result;
      
    } finally {
      await page.close();
    }
  }

  /**
   * Save rendered certificate to files
   */
  async saveCertificate(
    templateData: FabricTemplateData,
    certificateData: CertificateData,
    outputPath: string,
    options: RenderOptions = {}
  ): Promise<{ pngPath?: string; pdfPath?: string }> {
    const result = await this.renderCertificate(templateData, certificateData, options);
    
    const paths: { pngPath?: string; pdfPath?: string } = {};

    if (result.pngBuffer) {
      const pngPath = `${outputPath}.png`;
      await fs.writeFile(pngPath, result.pngBuffer);
      paths.pngPath = pngPath;
    }

    if (result.pdfBuffer) {
      const pdfPath = `${outputPath}.pdf`;
      await fs.writeFile(pdfPath, result.pdfBuffer);
      paths.pdfPath = pdfPath;
    }

    return paths;
  }
}

// Singleton instance
const renderer = new FabricToHtmlRenderer();

// Ensure cleanup on process exit
process.on('beforeExit', async () => {
  await renderer.cleanup();
});

process.on('SIGINT', async () => {
  await renderer.cleanup();
  process.exit(0);
});

export default renderer;
