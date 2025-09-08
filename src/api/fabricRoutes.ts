import express from 'express';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import fabricRenderer, { type FabricTemplateData, type CertificateData } from '../src/utils/fabricRenderer.js';
import { extractPlaceholdersFromFabricJson } from '../src/utils/placeholderUtils.js';

const router = express.Router();
const upload = multer();

// Supabase client (service role for server operations)
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

/**
 * POST /api/templates/fabric
 * Create a new template with Fabric.js JSON data
 */
router.post('/templates/fabric', upload.single('backgroundImage'), async (req, res) => {
  try {
    const { title, description, templateCode, fabricJson, canvasSize } = req.body;
    const backgroundFile = req.file;

    if (!title || !templateCode || !fabricJson) {
      return res.status(400).json({ 
        error: 'Missing required fields: title, templateCode, fabricJson' 
      });
    }

    let backgroundImageUrl = null;
    
    // Upload background image if provided
    if (backgroundFile) {
      const filename = `templates/${templateCode}-bg-${Date.now()}.${backgroundFile.originalname.split('.').pop()}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('templates')
        .upload(filename, backgroundFile.buffer, {
          contentType: backgroundFile.mimetype,
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('templates')
        .getPublicUrl(uploadData.path);
      
      backgroundImageUrl = urlData.publicUrl;
    }

    // Parse Fabric JSON and canvas size
    const parsedFabricJson = typeof fabricJson === 'string' ? JSON.parse(fabricJson) : fabricJson;
    const parsedCanvasSize = typeof canvasSize === 'string' ? JSON.parse(canvasSize) : canvasSize;

    // Extract placeholders from Fabric JSON
    const placeholders = extractPlaceholdersFromFabricJson(parsedFabricJson);

    // Generate preview image using our renderer
    const templateData: FabricTemplateData = {
      json: parsedFabricJson,
      canvasSize: parsedCanvasSize || { width: 800, height: 600 },
      backgroundImage: backgroundImageUrl || undefined
    };

    const sampleCertificateData: CertificateData = {
      recipientName: 'John Doe',
      position: 'Sample Position',
      tenure: 'Sample Tenure',
      certificateId: `${templateCode}00001`,
      description: description || 'Sample certificate description',
      issueDate: new Date().toLocaleDateString(),
      issuedBy: 'Namdapha House Council'
    };

    const { pngBuffer } = await fabricRenderer.renderCertificate(templateData, sampleCertificateData, {
      format: 'png',
      dpi: 1
    });

    let previewImageUrl = null;
    
    // Upload preview image
    if (pngBuffer) {
      const previewFilename = `templates/${templateCode}-preview-${Date.now()}.png`;
      
      const { data: previewUploadData, error: previewUploadError } = await supabase.storage
        .from('templates')
        .upload(previewFilename, pngBuffer, {
          contentType: 'image/png',
          upsert: false
        });

      if (!previewUploadError) {
        const { data: previewUrlData } = supabase.storage
          .from('templates')
          .getPublicUrl(previewUploadData.path);
        
        previewImageUrl = previewUrlData.publicUrl;
      }
    }

    // Save template to database
    const { data: templateData, error: dbError } = await supabase
      .from('fabric_templates')
      .insert({
        title,
        description: description || '',
        template_code: templateCode,
        fabric_json: parsedFabricJson,
        canvas_size: parsedCanvasSize,
        background_image_url: backgroundImageUrl,
        preview_image_url: previewImageUrl,
        placeholders: placeholders,
        created_by: 'Admin'
      })
      .select()
      .single();

    if (dbError) throw dbError;

    res.json({
      success: true,
      template: templateData,
      message: 'Template created successfully'
    });

  } catch (error) {
    console.error('Error creating Fabric template:', error);
    res.status(500).json({
      error: 'Failed to create template',
      details: error.message
    });
  }
});

/**
 * GET /api/templates/fabric
 * Get all Fabric.js templates
 */
router.get('/templates/fabric', async (req, res) => {
  try {
    const { data: templates, error } = await supabase
      .from('fabric_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(templates || []);
  } catch (error) {
    console.error('Error fetching Fabric templates:', error);
    res.status(500).json({
      error: 'Failed to fetch templates',
      details: error.message
    });
  }
});

/**
 * PUT /api/templates/fabric/:id
 * Update a Fabric.js template
 */
router.put('/templates/fabric/:id', upload.single('backgroundImage'), async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, fabricJson, canvasSize } = req.body;
    const backgroundFile = req.file;

    if (!id) {
      return res.status(400).json({ error: 'Template ID is required' });
    }

    // Get existing template
    const { data: existingTemplate, error: fetchError } = await supabase
      .from('fabric_templates')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !existingTemplate) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const updateData: any = {};

    if (title) updateData.title = title;
    if (description) updateData.description = description;

    // Update Fabric JSON if provided
    if (fabricJson) {
      updateData.fabric_json = typeof fabricJson === 'string' ? JSON.parse(fabricJson) : fabricJson;
    }

    // Update canvas size if provided
    if (canvasSize) {
      updateData.canvas_size = typeof canvasSize === 'string' ? JSON.parse(canvasSize) : canvasSize;
    }

    // Upload new background image if provided
    if (backgroundFile) {
      const filename = `templates/${existingTemplate.template_code}-bg-${Date.now()}.${backgroundFile.originalname.split('.').pop()}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('templates')
        .upload(filename, backgroundFile.buffer, {
          contentType: backgroundFile.mimetype,
          upsert: false
        });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from('templates')
          .getPublicUrl(uploadData.path);
        
        updateData.background_image_url = urlData.publicUrl;
      }
    }

    // Update template in database
    const { data: updatedTemplate, error: updateError } = await supabase
      .from('fabric_templates')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.json({
      success: true,
      template: updatedTemplate,
      message: 'Template updated successfully'
    });

  } catch (error) {
    console.error('Error updating Fabric template:', error);
    res.status(500).json({
      error: 'Failed to update template',
      details: error.message
    });
  }
});

/**
 * POST /api/certificates/fabric/generate
 * Generate certificate using Fabric.js template
 */
router.post('/certificates/fabric/generate', async (req, res) => {
  try {
    const {
      templateId,
      recipientName,
      recipientEmail,
      position,
      tenure,
      certificateId,
      description,
      format = 'both', // 'png', 'pdf', or 'both'
      ...dynamicValues // Additional dynamic placeholder values
    } = req.body;

    if (!templateId || !recipientName || !recipientEmail || !position) {
      return res.status(400).json({
        error: 'Missing required fields: templateId, recipientName, recipientEmail, position'
      });
    }

    // Get template data
    const { data: template, error: templateError } = await supabase
      .from('fabric_templates')
      .select('*')
      .eq('id', templateId)
      .single();

    if (templateError || !template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Use provided certificate ID or generate one
    const finalCertificateId = certificateId || `${template.template_code}${String(Date.now()).slice(-5)}`;

    // Prepare certificate data with dynamic values
    const certificateData: CertificateData = {
      recipientName,
      position,
      tenure: tenure || '',
      certificateId: finalCertificateId,
      description: description || template.description || '',
      qrCodeUrl: `${req.protocol}://${req.get('host')}/verify/${finalCertificateId}`,
      issueDate: new Date().toLocaleDateString(),
      issuedBy: 'Namdapha House Council',
      ...dynamicValues // Include all dynamic placeholder values
    };

    // Prepare template data for rendering
    const templateData: FabricTemplateData = {
      json: template.fabric_json,
      canvasSize: template.canvas_size || { width: 800, height: 600 },
      backgroundImage: template.background_image_url || undefined
    };

    // Render certificate
    const renderResult = await fabricRenderer.renderCertificate(templateData, certificateData, {
      format: format === 'both' ? 'both' : format as 'png' | 'pdf',
      dpi: 2
    });

    let certificateImageUrl = null;
    let certificatePdfUrl = null;

    // Upload PNG if generated
    if (renderResult.pngBuffer) {
      const pngFilename = `certificates/${certificateId}.png`;
      
      const { data: pngUploadData, error: pngUploadError } = await supabase.storage
        .from('certificates')
        .upload(pngFilename, renderResult.pngBuffer, {
          contentType: 'image/png',
          upsert: false
        });

      if (!pngUploadError) {
        const { data: pngUrlData } = supabase.storage
          .from('certificates')
          .getPublicUrl(pngUploadData.path);
        
        certificateImageUrl = pngUrlData.publicUrl;
      }
    }

    // Upload PDF if generated
    if (renderResult.pdfBuffer) {
      const pdfFilename = `certificates/${certificateId}.pdf`;
      
      const { data: pdfUploadData, error: pdfUploadError } = await supabase.storage
        .from('certificates')
        .upload(pdfFilename, renderResult.pdfBuffer, {
          contentType: 'application/pdf',
          upsert: false
        });

      if (!pdfUploadError) {
        const { data: pdfUrlData } = supabase.storage
          .from('certificates')
          .getPublicUrl(pdfUploadData.path);
        
        certificatePdfUrl = pdfUrlData.publicUrl;
      }
    }

    // Save certificate record to database
    const { data: certificateRecord, error: certificateError } = await supabase
      .from('fabric_certificates')
      .insert({
        id: finalCertificateId,
        template_id: templateId,
        recipient_name: recipientName,
        recipient_email: recipientEmail,
        recipient_position: position,
        tenure: tenure || '',
        issue_date: new Date().toISOString().split('T')[0],
        issued_by: 'Namdapha House Council',
        status: 'valid',
        certificate_image_url: certificateImageUrl,
        certificate_pdf_url: certificatePdfUrl,
        certificate_data: certificateData,
        dynamic_values: dynamicValues
      })
      .select()
      .single();

    if (certificateError) throw certificateError;

    res.json({
      success: true,
      certificate: certificateRecord,
      urls: {
        image: certificateImageUrl,
        pdf: certificatePdfUrl
      },
      message: 'Certificate generated successfully'
    });

  } catch (error) {
    console.error('Error generating certificate:', error);
    res.status(500).json({
      error: 'Failed to generate certificate',
      details: error.message
    });
  }
});

/**
 * GET /api/certificates/fabric
 * Get all Fabric.js generated certificates
 */
router.get('/certificates/fabric', async (req, res) => {
  try {
    const { data: certificates, error } = await supabase
      .from('fabric_certificates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(certificates || []);
  } catch (error) {
    console.error('Error fetching certificates:', error);
    res.status(500).json({
      error: 'Failed to fetch certificates',
      details: error.message
    });
  }
});

/**
 * GET /api/certificates/fabric/:id/verify
 * Verify a certificate by ID
 */
router.get('/certificates/fabric/:id/verify', async (req, res) => {
  try {
    const { id } = req.params;

    const { data: certificate, error } = await supabase
      .from('fabric_certificates')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !certificate) {
      return res.status(404).json({
        valid: false,
        error: 'Certificate not found'
      });
    }

    res.json({
      valid: certificate.status === 'valid',
      certificate: {
        id: certificate.id,
        recipientName: certificate.recipient_name,
        position: certificate.recipient_position,
        tenure: certificate.tenure,
        issueDate: certificate.issue_date,
        issuedBy: certificate.issued_by,
        status: certificate.status
      }
    });

  } catch (error) {
    console.error('Error verifying certificate:', error);
    res.status(500).json({
      valid: false,
      error: 'Failed to verify certificate'
    });
  }
});

export default router;
