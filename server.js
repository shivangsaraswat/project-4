import express from 'express';
import fs from 'fs';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { generateCertificatePDF } from './generateCertificatePDF.js';

// load env from .env
dotenv.config();

const upload = multer({
  limits: {
    fieldSize: 10 * 1024 * 1024, // 10MB field size limit
    fileSize: 10 * 1024 * 1024   // 10MB file size limit
  }
});

// In-memory storage for development fallback
let inMemoryTemplates = [];
let templateIdCounter = 1;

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

// Debug middleware to log all requests
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is working' });
});

// Certificate image endpoint
app.get('/api/certificates/fabric/:id/image', async (req, res) => {
  console.log('IMAGE ENDPOINT HIT:', req.params.id);
  try {
    const { id } = req.params;
    const { data: cert, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error || !cert) {
      console.log('Certificate not found:', id);
      return res.status(404).send('Certificate not found');
    }

    // Get the template
    const { data: template, error: tErr } = await supabaseAdmin
      .from('fabric_templates')
      .select('*')
      .eq('id', cert.template_id)
      .single();

    if (tErr || !template) {
      console.log('Template not found for certificate:', cert.template_id);
      return res.status(404).send('Template not found');
    }

    // Use template preview if available, otherwise generate basic certificate
    if (template.preview_image_url) {
      // Redirect to the template preview (this will show the template design)
      return res.redirect(template.preview_image_url);
    }
    
    // Fallback: Generate basic certificate with actual data
    const svg = `<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="600" fill="#f8f9fa" stroke="#dee2e6" stroke-width="2"/>
      <text x="400" y="100" text-anchor="middle" font-family="Arial" font-size="32" font-weight="bold">Certificate of Achievement</text>
      <text x="400" y="200" text-anchor="middle" font-family="Arial" font-size="24">This is to certify that</text>
      <text x="400" y="280" text-anchor="middle" font-family="Arial" font-size="36" font-weight="bold" fill="#0066cc">${cert.recipient_name}</text>
      <text x="400" y="360" text-anchor="middle" font-family="Arial" font-size="20">has served as ${cert.recipient_position}</text>
      <text x="400" y="400" text-anchor="middle" font-family="Arial" font-size="20">during ${cert.tenure || 'the specified period'}</text>
      <text x="400" y="500" text-anchor="middle" font-family="Arial" font-size="16">Certificate ID: ${cert.id}</text>
      <text x="400" y="530" text-anchor="middle" font-family="Arial" font-size="14" fill="#666">Issued by: ${cert.issued_by}</text>
    </svg>`;
    
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(svg);
  } catch (error) {
    console.error('Image error:', error);
    res.status(500).send('Error generating image');
  }
});

// Certificate PDF endpoint
app.get('/api/certificates/fabric/:id/pdf', async (req, res) => {
  console.log('PDF ENDPOINT HIT:', req.params.id);
  try {
    const { id } = req.params;
    const { data: cert, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error || !cert) {
      console.log('Certificate not found:', id);
      return res.status(404).send('Certificate not found');
    }
    
    const pdf = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R>>endobj
4 0 obj<</Length 44>>stream
BT/Helvetica 24 Tf 100 700 Td(${cert.recipient_name})Tj ET
endstream endobj
xref 0 5
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000207 00000 n
trailer<</Size 5/Root 1 0 R>>
startxref 299
%%EOF`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="cert-${id}.pdf"`);
    res.send(Buffer.from(pdf));
  } catch (error) {
    console.error('PDF error:', error);
    res.status(500).send('Error generating PDF');
  }
});

// Generate certificate image for fabric certificate - MUST BE BEFORE OTHER ROUTES
app.get('/api/certificates/fabric/:id/image', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Fetching certificate image for ID:', id);
    
    const { data: cert, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error) {
      console.error('Database error:', error);
      return res.status(404).json({ error: 'Certificate not found' });
    }
    
    if (!cert) {
      console.log('No certificate found with ID:', id);
      return res.status(404).json({ error: 'Certificate not found' });
    }
    
    console.log('Found certificate:', cert.recipient_name);
    
    // Create a simple certificate image
    const canvas = `<svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="600" fill="#f8f9fa" stroke="#dee2e6" stroke-width="2"/>
      <text x="400" y="100" text-anchor="middle" font-family="Arial" font-size="32" font-weight="bold">Certificate of Achievement</text>
      <text x="400" y="200" text-anchor="middle" font-family="Arial" font-size="24">This is to certify that</text>
      <text x="400" y="280" text-anchor="middle" font-family="Arial" font-size="36" font-weight="bold" fill="#0066cc">${cert.recipient_name}</text>
      <text x="400" y="360" text-anchor="middle" font-family="Arial" font-size="20">has served as ${cert.recipient_position}</text>
      <text x="400" y="400" text-anchor="middle" font-family="Arial" font-size="20">during ${cert.tenure || 'the specified period'}</text>
      <text x="400" y="500" text-anchor="middle" font-family="Arial" font-size="16">Certificate ID: ${cert.id}</text>
      <text x="400" y="530" text-anchor="middle" font-family="Arial" font-size="14" fill="#666">Issued by: ${cert.issued_by}</text>
    </svg>`;
    
    res.setHeader('Content-Type', 'image/svg+xml');
    res.send(canvas);
  } catch (error) {
    console.error('Error generating certificate image:', error);
    res.status(500).json({ error: 'Failed to generate certificate image' });
  }
});

// Generate certificate PDF for fabric certificate - MUST BE BEFORE OTHER ROUTES
app.get('/api/certificates/fabric/:id/pdf', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Fetching certificate PDF for ID:', id);
    
    const { data: cert, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error) {
      console.error('Database error:', error);
      return res.status(404).json({ error: 'Certificate not found' });
    }
    
    if (!cert) {
      console.log('No certificate found with ID:', id);
      return res.status(404).json({ error: 'Certificate not found' });
    }
    
    console.log('Found certificate for PDF:', cert.recipient_name);
    
    // Simple PDF content
    const pdfContent = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 200 >>
stream
BT
/F1 24 Tf
306 700 Td
(Certificate of Achievement) Tj
-150 -100 Td
/F1 18 Tf
(${cert.recipient_name}) Tj
-50 -50 Td
/F1 14 Tf
(Position: ${cert.recipient_position}) Tj
0 -30 Td
(ID: ${cert.id}) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f
0000000010 00000 n
0000000061 00000 n
0000000120 00000 n
0000000250 00000 n
0000000500 00000 n
trailer
<< /Size 6 /Root 1 0 R >>
startxref
580
%%EOF`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="certificate-${id}.pdf"`);
    res.send(Buffer.from(pdfContent));
  } catch (error) {
    console.error('Error generating certificate PDF:', error);
    res.status(500).json({ error: 'Failed to generate certificate PDF' });
  }
});

// Quick health/fallback route for fabric certificates to avoid 404 during development
app.get('/api/certificates/fabric', async (req, res) => {
  try {
    // Try to fetch rows; if table doesn't exist or error occurs, return empty array
    const { data, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Fallback /api/certificates/fabric encountered DB error:', error.message || error);
      return res.json([]);
    }

    return res.json(data || []);
  } catch (err) {
    console.warn('Fallback /api/certificates/fabric unexpected error:', err.message || err);
    return res.json([]);
  }
});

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

// ===== NEW FABRIC.JS CERTIFICATE SYSTEM =====

// Extract placeholders from Fabric.js JSON
function extractPlaceholdersFromFabricJson(fabricJson) {
  const placeholders = [];
  const foundKeys = new Set();

  function processObject(obj) {
    if (obj.type === 'text' && obj.text) {
      const matches = obj.text.match(/\{([^}]+)\}/g);
      if (matches) {
        matches.forEach((match) => {
          const key = match.slice(1, -1);
          if (!foundKeys.has(key)) {
            foundKeys.add(key);
            
            let type = 'text';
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
              required: key !== 'tenure'
            });
          }
        });
      }
    }

    if (obj.objects && Array.isArray(obj.objects)) {
      obj.objects.forEach(processObject);
    }
  }

  if (fabricJson.objects && Array.isArray(fabricJson.objects)) {
    fabricJson.objects.forEach(processObject);
  }

  return placeholders;
}

// Create Fabric.js template - DATABASE ONLY
app.post('/api/templates/fabric', upload.single('backgroundImage'), async (req, res) => {
  console.log('=== POST /api/templates/fabric ===');
  console.log('Request body keys:', Object.keys(req.body));
  
  try {
    const { title, description, templateCode, fabricJson, canvasSize, preview } = req.body;
    console.log('Parsed fields:', { title, templateCode, hasJson: !!fabricJson });

    if (!title || !templateCode || !fabricJson) {
      console.log('Missing required fields');
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const parsedFabricJson = typeof fabricJson === 'string' ? JSON.parse(fabricJson) : fabricJson;
    const parsedCanvasSize = typeof canvasSize === 'string' ? JSON.parse(canvasSize) : (canvasSize || { width: 800, height: 600 });
    
    // Extract placeholders from Fabric JSON
    const placeholders = extractPlaceholdersFromFabricJson(parsedFabricJson);
    
    console.log('About to insert into database...');
    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('fabric_templates')
      .insert([{
        title,
        description: description || '',
        template_code: templateCode,
        fabric_json: parsedFabricJson,
        canvas_size: parsedCanvasSize,
        background_image_url: null,
        preview_image_url: preview || null,
        placeholders: placeholders,
        created_by: 'Admin'
      }])
      .select()
      .single();

    if (insertError) {
      console.error('Database insert error:', insertError);
      return res.status(500).json({ error: 'Database error', details: insertError.message });
    }

    console.log('Successfully inserted template:', insertData.id);
    const template = {
      id: insertData.id,
      title: insertData.title,
      description: insertData.description,
      template_code: insertData.template_code,
      fabric_json: insertData.fabric_json,
      canvas_size: insertData.canvas_size,
      background_image_url: insertData.background_image_url,
      preview_image_url: insertData.preview_image_url,
      placeholders: insertData.placeholders,
      created_by: insertData.created_by,
      created_at: insertData.created_at
    };

    res.json({ success: true, template, message: 'Template created successfully' });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Get Fabric.js templates - DATABASE ONLY
app.get('/api/templates/fabric', async (req, res) => {
  try {
    const { data: templates, error } = await supabaseAdmin
      .from('fabric_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Database error', details: error.message });
    }

    const mappedTemplates = (templates || []).map(template => ({
      id: template.id,
      title: template.title,
      description: template.description,
      template_code: template.template_code,
      fabric_json: template.fabric_json,
      canvas_size: template.canvas_size || { width: 800, height: 600 },
      background_image_url: template.background_image_url,
      preview_image_url: template.preview_image_url,
      placeholders: template.placeholders || [],
      created_at: template.created_at,
      created_by: template.created_by
    }));

    res.json(mappedTemplates);
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Update Fabric.js template - DATABASE ONLY
app.patch('/api/templates/fabric/:id', upload.single('backgroundImage'), async (req, res) => {
  console.log('=== PATCH /api/templates/fabric/:id ===');
  console.log('Template ID:', req.params.id);
  console.log('Request body keys:', Object.keys(req.body));
  
  try {
    const { id } = req.params;
    const { title, description, templateCode, fabricJson, canvasSize, preview } = req.body;
    
    console.log('Parsed fields:', { title, templateCode, hasJson: !!fabricJson });

    if (!title || !templateCode || !fabricJson) {
      console.log('Missing required fields');
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const parsedFabricJson = typeof fabricJson === 'string' ? JSON.parse(fabricJson) : fabricJson;
    const parsedCanvasSize = typeof canvasSize === 'string' ? JSON.parse(canvasSize) : (canvasSize || { width: 800, height: 600 });

    console.log('About to update database...');
    const { data: updateData, error: updateError } = await supabaseAdmin
      .from('fabric_templates')
      .update({
        title,
        description: description || '',
        template_code: templateCode,
        fabric_json: parsedFabricJson,
        canvas_size: parsedCanvasSize,
        preview_image_url: preview || null
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) {
      console.error('Database update error:', updateError);
      return res.status(500).json({ error: 'Database error', details: updateError.message });
    }

    console.log('Successfully updated template:', updateData.id);
    const template = {
      id: updateData.id,
      title: updateData.title,
      description: updateData.description,
      templateCode: updateData.template_code,
      fabricJson: updateData.fabric_json,
      canvasSize: updateData.canvas_size,
      backgroundImageUrl: updateData.background_image_url,
      previewImageUrl: updateData.preview_image_url,
      createdBy: updateData.created_by,
      createdAt: updateData.created_at
    };

    res.json({ success: true, template, message: 'Template updated successfully' });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Delete Fabric.js template - DATABASE ONLY
app.delete('/api/templates/fabric/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const { error } = await supabaseAdmin
      .from('fabric_templates')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Database error', details: error.message });
    }
    
    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Generate certificate using Fabric.js template
app.post('/api/certificates/fabric/generate', async (req, res) => {
  console.log('=== POST /api/certificates/fabric/generate ===');
  console.log('Request body:', req.body);
  
  try {
    const { templateId, recipientName, recipientEmail, position, tenure = '', certificateId: providedCertId, ...dynamicFields } = req.body;
    
    if (!templateId || !recipientName || !recipientEmail || !position) {
      return res.status(400).json({ error: 'Missing required fields: templateId, recipientName, recipientEmail, position' });
    }

    // Fetch template
    const { data: template, error: tErr } = await supabaseAdmin
      .from('fabric_templates')
      .select('*')
      .eq('id', templateId)
      .single();
      
    if (tErr || !template) {
      console.error('Template fetch error:', tErr);
      return res.status(404).json({ error: 'Template not found' });
    }

    if (!template.fabric_json) {
      return res.status(400).json({ error: 'Template is not a Fabric.js template' });
    }

    // Use the certificateId from frontend as the primary key ID
    const certificateId = providedCertId;
    
    if (!certificateId) {
      return res.status(400).json({ error: 'Certificate ID is required from frontend' });
    }
    
    console.log('Using certificate ID as primary key:', certificateId);

    // Use certificateId as the primary key ID in database
    const insertPayload = {
      id: certificateId,
      template_id: templateId,
      recipient_name: recipientName,
      recipient_email: recipientEmail,
      recipient_position: position,
      tenure: tenure || '',
      issue_date: new Date().toISOString().split('T')[0],
      issued_by: 'Namdapha House Council',
      status: 'valid',
      dynamic_values: dynamicFields,
      created_at: new Date().toISOString()
    };

    console.log('Inserting certificate with payload:', insertPayload);

    const { data: insertData, error: insertError } = await supabaseAdmin
      .from('fabric_certificates')
      .insert([insertPayload])
      .select()
      .single();

    if (insertError) {
      console.error('Database insert error:', insertError);
      return res.status(500).json({ error: 'Database error', details: insertError.message });
    }

    console.log('Successfully inserted certificate:', insertData.id);

    // Map database fields to frontend format
    const certificate = {
      id: insertData.id,
      template_id: insertData.template_id,
      recipient_name: insertData.recipient_name,
      recipient_email: insertData.recipient_email,
      recipient_position: insertData.recipient_position,
      tenure: insertData.tenure,
      issue_date: insertData.issue_date,
      issued_by: insertData.issued_by,
      status: insertData.status,
      dynamic_values: insertData.dynamic_values,
      created_at: insertData.created_at
    };

    res.json({ 
      success: true, 
      certificate,
      message: `Certificate generated successfully with ID: ${insertData.id}`
    });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Get Fabric.js certificates
app.get('/api/certificates/fabric', async (req, res) => {
  try {
    const { data: certificates, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const mappedCertificates = certificates.map(cert => ({
      id: cert.id,
      templateId: cert.template_id,
      templateTitle: cert.template_title,
      recipientName: cert.recipient_name,
      recipientEmail: cert.recipient_email,
      position: cert.recipient_position,
      tenure: cert.tenure,
      issueDate: cert.issue_date,
      issuedBy: cert.issued_by,
      status: cert.status,
      certificateImageUrl: cert.certificate_image_url,
      certificatePdfUrl: cert.certificate_pdf_url,
      createdAt: cert.created_at
    }));

    res.json(mappedCertificates);
  } catch (error) {
    console.error('Error fetching fabric certificates:', error);
    res.status(500).json({ error: 'Failed to fetch certificates', details: error.message || error });
  }
});

// Delete Fabric.js certificate
app.delete('/api/certificates/fabric/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Deleting certificate ID:', id);
    
    const { error } = await supabaseAdmin
      .from('fabric_certificates')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Database error:', error);
      return res.status(500).json({ error: 'Database error', details: error.message });
    }
    
    res.json({ success: true, message: 'Certificate deleted successfully' });
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ error: 'Server error', details: error.message });
  }
});

// Admin route: return full fabric_certificates rows (for admin UI)
app.get('/api/admin/certificates/fabric', async (req, res) => {
  try {
    const { data: certificates, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(certificates);
  } catch (error) {
    console.error('Admin fetch fabric certificates error:', error);
    res.status(500).json({ error: 'Failed to fetch certificates (admin)', details: error.message || error });
  }
});

// Verify Fabric.js certificate
app.get('/api/certificates/fabric/:id/verify', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Verifying certificate ID:', id);
    
    const { data: cert, error } = await supabaseAdmin
      .from('fabric_certificates')
      .select('*')
      .eq('id', id)
      .single();
      
    if (error || !cert) {
      console.log('Certificate not found:', id);
      return res.json({ valid: false, error: 'Certificate not found' });
    }
    
    const isValid = cert.status === 'valid';
    
    res.json({
      valid: isValid,
      certificate: {
        id: cert.id,
        templateId: cert.template_id,
        recipientName: cert.recipient_name,
        recipientEmail: cert.recipient_email,
        position: cert.recipient_position,
        tenure: cert.tenure,
        issueDate: cert.issue_date,
        issuedBy: cert.issued_by,
        status: cert.status,
        createdAt: cert.created_at
      }
    });
  } catch (error) {
    console.error('Certificate verification error:', error);
    res.status(500).json({ valid: false, error: 'Verification failed' });
  }
});





// Start server when executed directly
const PORT = process.env.PORT || 5050;
app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

export default app;