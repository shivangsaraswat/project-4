import puppeteer from 'puppeteer';
import qrcode from 'qrcode';

export async function generateCertificatePDF(certificateData, templateData) {
  let browser;
  try {
    // Launch browser
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    });

    const page = await browser.newPage();

    // Set viewport for high quality
    await page.setViewport({
      width: 1200,
      height: 800,
      deviceScaleFactor: 2
    });

    // Generate QR code as data URL
    const qrDataURL = await qrcode.toDataURL(certificateData.verificationUrl || certificateData.id, {
      width: 200,
      margin: 1,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    // Create HTML content for the certificate
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Certificate</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: Arial, sans-serif;
              background: white;
              width: 100%;
              height: 100vh;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .certificate-container {
              position: relative;
              width: 800px;
              height: 600px;
              background: white;
              border: 2px solid #333;
              border-radius: 10px;
              overflow: hidden;
            }
            .certificate-background {
              position: absolute;
              top: 0;
              left: 0;
              width: 100%;
              height: 100%;
              background-image: url('${templateData.backgroundImage}');
              background-size: cover;
              background-position: center;
              background-repeat: no-repeat;
            }
            .certificate-content {
              position: absolute;
              top: 0;
              left: 0;
              width: 100%;
              height: 100%;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              padding: 40px;
              color: ${templateData.textColor || '#000'};
            }
            .certificate-title {
              font-size: ${templateData.titleFontSize || '36px'};
              font-weight: bold;
              text-align: center;
              margin-bottom: 20px;
              text-transform: uppercase;
            }
            .certificate-subtitle {
              font-size: ${templateData.subtitleFontSize || '24px'};
              text-align: center;
              margin-bottom: 30px;
            }
            .recipient-name {
              font-size: ${templateData.nameFontSize || '32px'};
              font-weight: bold;
              text-align: center;
              margin-bottom: 20px;
              color: ${templateData.nameColor || templateData.textColor || '#000'};
            }
            .certificate-description {
              font-size: ${templateData.descriptionFontSize || '18px'};
              text-align: center;
              margin-bottom: 30px;
              line-height: 1.4;
            }
            .certificate-details {
              display: flex;
              justify-content: space-between;
              width: 100%;
              margin-bottom: 30px;
            }
            .detail-item {
              text-align: center;
              flex: 1;
            }
            .detail-label {
              font-size: 14px;
              color: #666;
              margin-bottom: 5px;
            }
            .detail-value {
              font-size: 16px;
              font-weight: bold;
            }
            .qr-section {
              position: absolute;
              bottom: 20px;
              right: 20px;
              text-align: center;
            }
            .qr-code {
              width: 100px;
              height: 100px;
              margin-bottom: 5px;
            }
            .verification-text {
              font-size: 12px;
              color: #666;
            }
            .signature-section {
              position: absolute;
              bottom: 20px;
              left: 20px;
              text-align: center;
            }
            .signature-line {
              width: 200px;
              height: 1px;
              background: #000;
              margin: 10px 0;
            }
            .signature-text {
              font-size: 14px;
            }
          </style>
        </head>
        <body>
          <div class="certificate-container">
            ${templateData.backgroundImage ? '<div class="certificate-background"></div>' : ''}
            <div class="certificate-content">
              <div class="certificate-title">${templateData.title || 'Certificate of Achievement'}</div>
              <div class="certificate-subtitle">${templateData.subtitle || 'This certifies that'}</div>
              <div class="recipient-name">${certificateData.recipientName || 'Recipient Name'}</div>
              <div class="certificate-description">${certificateData.description || templateData.description || 'has successfully completed the requirements and is hereby awarded this certificate.'}</div>

              <div class="certificate-details">
                <div class="detail-item">
                  <div class="detail-label">Date</div>
                  <div class="detail-value">${certificateData.date || new Date().toLocaleDateString()}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Certificate ID</div>
                  <div class="detail-value">${certificateData.id || 'N/A'}</div>
                </div>
                <div class="detail-item">
                  <div class="detail-label">Issued By</div>
                  <div class="detail-value">${templateData.issuer || 'Organization'}</div>
                </div>
              </div>

              <div class="signature-section">
                <div class="signature-line"></div>
                <div class="signature-text">${templateData.signatureText || 'Authorized Signature'}</div>
              </div>

              <div class="qr-section">
                <img src="${qrDataURL}" alt="QR Code" class="qr-code">
                <div class="verification-text">Scan to verify</div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    // Set the HTML content
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    // Wait a bit for images to load
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Generate PDF with high quality settings
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20px',
        right: '20px',
        bottom: '20px',
        left: '20px'
      },
      preferCSSPageSize: false,
      width: '210mm',
      height: '297mm'
    });

    return pdfBuffer;

  } catch (error) {
    console.error('Error generating certificate PDF:', error);
    throw new Error('Failed to generate certificate PDF');
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}
