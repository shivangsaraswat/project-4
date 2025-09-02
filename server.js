import express from 'express';
import fs from 'fs';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { generateCertificatePDF } from './generateCertificatePDF.js';

// load env from .env
dotenv.config();

const upload = multer();

// Supabase admin client (service role) - keep SERVICE ROLE key only on server env
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = createClient(SUPABASE_URL || '', SUPABASE_SERVICE_ROLE_KEY || '');

const app = express();
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174'],
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

// ===== Supabase-backed template endpoints =====

// Upload template (multipart/form-data: file + fields)
app.post('/api/templates', upload.single('file'), async (req, res) => {
  try {
    const { title, description, templateCode, placeholders = '[]', createdBy = 'Admin' } = req.body;
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'File is required' });

    // build filename and path
    const extMatch = (file.originalname || '').match(/(\.[^.#?]+)$/);
    const ext = extMatch ? extMatch[1] : '.png';
    const filename = `templates/${(templateCode || 'TPL')}-${Date.now()}${ext}`;

    // upload to Supabase bucket named 'templates'
    const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
      .from('templates')
      .upload(filename, file.buffer, { contentType: file.mimetype, upsert: false });

    if (uploadError) throw uploadError;

    // attempt to get public URL first, fallback to signed URL
    let publicURL = null;
    try {
      const { data: urlData } = supabaseAdmin.storage.from('templates').getPublicUrl(uploadData?.path || filename);
      publicURL = urlData?.publicUrl || null;
    } catch (e) {
      publicURL = null;
    }

    if (!publicURL && uploadData?.path) {
      // create signed URL valid for 1 hour (3600 seconds)
      try {
        const { data: signed } = await supabaseAdmin.storage.from('templates').createSignedUrl(uploadData.path, 60 * 60);
        publicURL = signed?.signedUrl || null;
      } catch (e) {
        publicURL = null;
      }
    }

    // Insert template record into DB (use snake_case column names)
    const insertPayload = {
      title: title || templateCode || 'Untitled',
      description: description || '',
      template_code: templateCode || '',
      template_image_path: uploadData?.path || filename,
      placeholders: JSON.parse(placeholders || '[]'),
      created_by: createdBy
    };

    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('templates')
      .insert([insertPayload])
      .select()
      .single();

    if (insertError) throw insertError;

    // If DB stored path differs, prefer that for URL resolution
    const storedPath = insertData.template_image_path || uploadData?.path || filename;

    // ensure publicURL is up-to-date for the stored path
    if (!publicURL && storedPath) {
      try {
        const { data: urlData } = supabaseAdmin.storage.from('templates').getPublicUrl(storedPath);
        publicURL = urlData?.publicUrl || null;
      } catch (e) {
        publicURL = null;
      }

      if (!publicURL) {
        try {
          const { data: signed } = await supabaseAdmin.storage.from('templates').createSignedUrl(storedPath, 60 * 60);
          publicURL = signed?.signedUrl || null;
        } catch (e) {
          publicURL = null;
        }
      }
    }

    // map DB snake_case fields to camelCase for the client
    const mappedTemplate = {
      id: insertData.id,
      title: insertData.title,
      description: insertData.description,
      templateCode: insertData.template_code,
      templateImagePath: insertData.template_image_path,
      placeholders: insertData.placeholders,
      templateImageUrl: publicURL,
      createdBy: insertData.created_by,
      createdAt: insertData.created_at
    };

    res.json({ template: mappedTemplate, publicURL });
  } catch (err) {
    console.error('Template upload error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Fetch templates (returns stored records and public URLs)
app.get('/api/templates', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('templates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;

    // Resolve URLs (public or signed) for each template
    const mapped = await Promise.all(data.map(async (t) => {
      let publicURL = null;
      if (t.template_image_path) {
        try {
          const { data: urlData } = supabaseAdmin.storage.from('templates').getPublicUrl(t.template_image_path);
          publicURL = urlData?.publicUrl || null;
        } catch (e) {
          publicURL = null;
        }

        if (!publicURL) {
          try {
            const { data: signed } = await supabaseAdmin.storage.from('templates').createSignedUrl(t.template_image_path, 60 * 60);
            publicURL = signed?.signedUrl || null;
          } catch (e) {
            publicURL = null;
          }
        }
      }

      // map to camelCase for the client
      return {
        id: t.id,
        title: t.title,
        description: t.description,
        templateCode: t.template_code,
        templateImagePath: t.template_image_path,
        placeholders: t.placeholders,
        templateImageUrl: publicURL,
        createdBy: t.created_by,
        createdAt: t.created_at
      };
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Fetch templates error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Delete template
app.delete('/api/templates/:id', async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ error: 'Template ID is required' });

    // First get the template to get the image path
    const { data: template, error: fetchError } = await supabaseAdmin
      .from('templates')
      .select('template_image_path')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    // Delete the image from storage
    if (template.template_image_path) {
      const { error: deleteFileError } = await supabaseAdmin.storage
        .from('templates')
        .remove([template.template_image_path]);
      
      if (deleteFileError) {
        console.error('Error deleting template file:', deleteFileError);
        // Continue with database deletion even if file deletion fails
      }
    }

    // Delete from database
    const { error: deleteError } = await supabaseAdmin
      .from('templates')
      .delete()
      .eq('id', id);

    if (deleteError) throw deleteError;

    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (err) {
    console.error('Delete template error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// PATCH: update template (supports optional file replacement)
app.patch('/api/templates/:id', upload.single('file'), async (req, res) => {
  try {
    const id = req.params.id;
    if (!id) return res.status(400).json({ error: 'Template ID is required' });

    // Fetch existing template to obtain existing image path
    const { data: existing, error: fetchErr } = await supabaseAdmin
      .from('templates')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchErr) throw fetchErr;

    // Prepare updates
    const { title, description, templateCode, placeholders, createdBy } = req.body;
    let updatedImagePath = existing.template_image_path;

    // If a new file is uploaded, upload to storage and replace
    if (req.file) {
      const file = req.file;
      const extMatch = (file.originalname || '').match(/(\.[^.#?]+)$/);
      const ext = extMatch ? extMatch[1] : '.png';
      const filename = `templates/${(templateCode || existing.template_code || 'TPL')}-${Date.now()}${ext}`;

      const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
        .from('templates')
        .upload(filename, file.buffer, { contentType: file.mimetype, upsert: false });

      if (uploadError) throw uploadError;

      // set new image path and attempt to remove old file
      updatedImagePath = uploadData?.path || filename;

      if (existing.template_image_path) {
        const { error: deleteOldError } = await supabaseAdmin.storage.from('templates').remove([existing.template_image_path]);
        if (deleteOldError) {
          console.error('Failed to delete old template file:', deleteOldError);
        }
      }
    }

    // Build update payload using snake_case DB fields
    const updatePayload = {};
    if (typeof title !== 'undefined') updatePayload.title = title;
    if (typeof description !== 'undefined') updatePayload.description = description;
    if (typeof templateCode !== 'undefined') updatePayload.template_code = templateCode;
    if (typeof placeholders !== 'undefined') {
      try {
        updatePayload.placeholders = JSON.parse(placeholders);
      } catch (e) {
        updatePayload.placeholders = existing.placeholders || [];
      }
    }
    if (typeof createdBy !== 'undefined') updatePayload.created_by = createdBy;
    if (updatedImagePath) updatePayload.template_image_path = updatedImagePath;

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('templates')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    // Get public URL for image
    let publicURL = null;
    if (updated.template_image_path) {
      try {
        const { data: urlData } = supabaseAdmin.storage.from('templates').getPublicUrl(updated.template_image_path);
        publicURL = urlData?.publicUrl || null;
      } catch (e) {
        publicURL = null;
      }

      if (!publicURL) {
        try {
          const { data: signed } = await supabaseAdmin.storage.from('templates').createSignedUrl(updated.template_image_path, 60 * 60);
          publicURL = signed?.signedUrl || null;
        } catch (e) {
          publicURL = null;
        }
      }
    }

    const mapped = {
      id: updated.id,
      title: updated.title,
      description: updated.description,
      templateCode: updated.template_code,
      templateImagePath: updated.template_image_path,
      placeholders: updated.placeholders,
      templateImageUrl: publicURL,
      createdBy: updated.created_by,
      createdAt: updated.created_at
    };

    res.json({ template: mapped, publicURL });
  } catch (err) {
    console.error('Update template error', err);
    res.status(500).json({ error: err.message || err });
  }
});
// =============================================

// Upcoming Events
app.get('/api/upcoming-events', (req, res) => {
  const data = fs.readFileSync('./src/data/upcomingEvents.json');
  res.json(JSON.parse(data));
});

app.post('/api/upcoming-events', (req, res) => {
  fs.writeFileSync('./src/data/upcomingEvents.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

// Past Events
app.get('/api/past-events', (req, res) => {
  const data = fs.readFileSync('./src/data/pastEvents.json');
  res.json(JSON.parse(data));
});

app.post('/api/past-events', (req, res) => {
  // Ensure each new event has a createdAt field if missing
  const events = req.body.map(ev => {
    if (!ev.createdAt) {
      return { ...ev, createdAt: new Date().toISOString() };
    }
    return ev;
  });
  fs.writeFileSync('./src/data/pastEvents.json', JSON.stringify(events, null, 2));
  res.json({ success: true });
});

app.get('/api/resources', (req, res) => {
  const data = fs.readFileSync('./src/data/resources.json');
  res.json(JSON.parse(data));
});

app.post('/api/resources', (req, res) => {
  fs.writeFileSync('./src/data/resources.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

// House Council
app.get('/api/house-council', (req, res) => {
  const data = fs.readFileSync('./src/data/houseCouncil.json');
  res.json(JSON.parse(data));
});

app.post('/api/house-council', (req, res) => {
  fs.writeFileSync('./src/data/houseCouncil.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

// Regional Coordinators
app.get('/api/regional-coordinators', (req, res) => {
  const data = fs.readFileSync('./src/data/regionalCoordinators.json');
  res.json(JSON.parse(data));
});

app.post('/api/regional-coordinators', (req, res) => {
  fs.writeFileSync('./src/data/regionalCoordinators.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

// Web Ops Team
app.get('/api/web-ops-team', (req, res) => {
  const data = fs.readFileSync('./src/data/webOpsTeam.json');
  res.json(JSON.parse(data));
});

// PR Team
app.get('/api/pr-team', (req, res) => {
  const data = fs.readFileSync('./src/data/prTeam.json');
  res.json(JSON.parse(data));
});

// Outreach Team
app.get('/api/outreach-team', (req, res) => {
  const data = fs.readFileSync('./src/data/outreachTeam.json');
  res.json(JSON.parse(data));
});

// POST routes (for updating)
app.post('/api/web-ops-team', (req, res) => {
  fs.writeFileSync('./src/data/webOpsTeam.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

app.post('/api/pr-team', (req, res) => {
  fs.writeFileSync('./src/data/prTeam.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

app.post('/api/outreach-team', (req, res) => {
  fs.writeFileSync('./src/data/outreachTeam.json', JSON.stringify(req.body, null, 2));
  res.json({ success: true });
});

// Certificates: persist generated certificate into Supabase and fetch by ID
app.post('/api/certificates', async (req, res) => {
  try {
    const {
      id,
      templateId,
      templateTitle,
      recipientName,
      recipientEmail,
      position,
      tenure,
      issueDate,
      issuedBy = 'Namdapha House Council',
      status = 'valid',
      createdAt = new Date().toISOString()
    } = req.body;

    if (!id) return res.status(400).json({ error: 'Certificate id is required' });

    // Map incoming `position` to `recipient_position` to avoid SQL identifier conflicts
    const payload = {
      id,
      template_id: templateId,
      template_title: templateTitle,
      recipient_name: recipientName,
      recipient_email: recipientEmail,
      recipient_position: position,
      tenure,
      issue_date: issueDate,
      issued_by: issuedBy,
      status,
      created_at: createdAt
    };

    const { data, error } = await supabaseAdmin
      .from('certificates')
      .insert([payload])
      .select()
      .single();

    if (error) throw error;

    // map recipient_position back to position for the client
    const mapped = { ...data, position: data.recipient_position };

    res.json({ certificate: mapped });
  } catch (err) {
    console.error('Create certificate error', err);
    res.status(500).json({ error: err.message || err });
  }
});

app.get('/api/certificates/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Certificate id is required' });

    const { data, error } = await supabaseAdmin
      .from('certificates')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Certificate not found' });

    // map database fields (snake_case) to frontend fields (camelCase)
    const mapped = {
      id: data.id,
      templateId: data.template_id,
      templateTitle: data.template_title,
      recipientName: data.recipient_name,
      recipientEmail: data.recipient_email,
      position: data.recipient_position, // map recipient_position to position
      tenure: data.tenure,
      issueDate: data.issue_date,
      issuedBy: data.issued_by,
      status: data.status,
      createdAt: data.created_at
    };

    res.json(mapped);
  } catch (err) {
    console.error('Fetch certificate error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Get all certificates (for admin management)
app.get('/api/certificates', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('certificates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    // map database fields (snake_case) to frontend fields (camelCase)
    const mapped = data.map(cert => ({
      id: cert.id,
      templateId: cert.template_id,
      templateTitle: cert.template_title,
      recipientName: cert.recipient_name,
      recipientEmail: cert.recipient_email,
      position: cert.recipient_position, // map recipient_position to position
      tenure: cert.tenure,
      issueDate: cert.issue_date,
      issuedBy: cert.issued_by,
      status: cert.status,
      createdAt: cert.created_at
    }));

    res.json(mapped);
  } catch (err) {
    console.error('Fetch certificates error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Update certificate status
app.patch('/api/certificates/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const { status } = req.body;
    
    if (!id) return res.status(400).json({ error: 'Certificate id is required' });
    if (!['valid', 'expired', 'revoked'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be valid, expired, or revoked' });
    }

    const { data, error } = await supabaseAdmin
      .from('certificates')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // map recipient_position to position for consistency with client code
    const mapped = { ...data, position: data.recipient_position };

    res.json({ certificate: mapped });
  } catch (err) {
    console.error('Update certificate error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Delete certificate
app.delete('/api/certificates/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Certificate ID is required' });

    const { error } = await supabaseAdmin
      .from('certificates')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ success: true, message: 'Certificate deleted successfully' });
  } catch (err) {
    console.error('Delete certificate error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Generate PDF for certificate
app.get('/api/certificates/:id/generate-pdf', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Certificate id is required' });

    // Fetch certificate data
    const { data: certificateData, error: certError } = await supabaseAdmin
      .from('certificates')
      .select('*')
      .eq('id', id)
      .single();

    if (certError) throw certError;
    if (!certificateData) return res.status(404).json({ error: 'Certificate not found' });

    // Fetch template data
    const { data: templateData, error: templateError } = await supabaseAdmin
      .from('templates')
      .select('*')
      .eq('id', certificateData.template_id)
      .single();

    if (templateError) throw templateError;
    if (!templateData) return res.status(404).json({ error: 'Template not found' });

    // Get template image URL
    let templateImageUrl = null;
    if (templateData.template_image_path) {
      try {
        const { data: urlData } = supabaseAdmin.storage.from('templates').getPublicUrl(templateData.template_image_path);
        templateImageUrl = urlData?.publicUrl || null;
      } catch (e) {
        templateImageUrl = null;
      }

      if (!templateImageUrl) {
        try {
          const { data: signed } = await supabaseAdmin.storage.from('templates').createSignedUrl(templateData.template_image_path, 60 * 60);
          templateImageUrl = signed?.signedUrl || null;
        } catch (e) {
          templateImageUrl = null;
        }
      }
    }

    // Prepare certificate data for PDF generation
    const certForPDF = {
      id: certificateData.id,
      recipientName: certificateData.recipient_name,
      recipientEmail: certificateData.recipient_email,
      position: certificateData.recipient_position,
      tenure: certificateData.tenure,
      issueDate: certificateData.issue_date,
      issuedBy: certificateData.issued_by,
      status: certificateData.status,
      verificationUrl: `${req.protocol}://${req.get('host')}/verify/${certificateData.id}`,
      description: `For outstanding service as ${certificateData.recipient_position} during ${certificateData.tenure}`
    };

    // Prepare template data for PDF generation
    const templateForPDF = {
      id: templateData.id,
      title: templateData.title,
      description: templateData.description,
      templateCode: templateData.template_code,
      backgroundImage: templateImageUrl,
      placeholders: templateData.placeholders,
      textColor: '#000000', // Default values, can be customized
      nameColor: '#000000',
      titleFontSize: '36px',
      subtitleFontSize: '24px',
      nameFontSize: '32px',
      descriptionFontSize: '18px',
      issuer: certificateData.issued_by,
      signatureText: 'Authorized Signature'
    };

    // Generate PDF
    const pdfBuffer = await generateCertificatePDF(certForPDF, templateForPDF);

    // Set response headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${certificateData.id}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    // Send the PDF buffer
    res.send(pdfBuffer);

  } catch (err) {
    console.error('Generate PDF error', err);
    res.status(500).json({ error: err.message || err });
  }
});

// Compatibility endpoint: verify certificate (returns { certificate, isValid })
app.get('/api/certificates/verify/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) return res.status(400).json({ error: 'Certificate id is required' });

    const { data, error } = await supabaseAdmin
      .from('certificates')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Certificate not found' });

    const mapped = {
      id: data.id,
      templateId: data.template_id,
      templateTitle: data.template_title,
      recipientName: data.recipient_name,
      recipientEmail: data.recipient_email,
      position: data.recipient_position,
      tenure: data.tenure,
      issueDate: data.issue_date,
      issuedBy: data.issued_by,
      status: data.status,
      createdAt: data.created_at
    };

    res.json({ certificate: mapped, isValid: mapped.status === 'valid' });
  } catch (err) {
    console.error('Verify certificate error', err);
    res.status(500).json({ error: err.message || err });
  }
});

app.listen(5050, () => console.log('API running on port 5050'));