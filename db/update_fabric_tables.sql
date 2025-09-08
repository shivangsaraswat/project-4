-- Add placeholders column to fabric_templates table
ALTER TABLE fabric_templates 
ADD COLUMN IF NOT EXISTS placeholders JSONB DEFAULT '[]'::jsonb;

-- Add dynamic_values column to fabric_certificates table  
ALTER TABLE fabric_certificates
ADD COLUMN IF NOT EXISTS dynamic_values JSONB DEFAULT '{}'::jsonb;

-- Update existing templates to have empty placeholders array
UPDATE fabric_templates 
SET placeholders = '[]'::jsonb 
WHERE placeholders IS NULL;

-- Create index for faster placeholder queries
CREATE INDEX IF NOT EXISTS idx_fabric_templates_placeholders 
ON fabric_templates USING GIN (placeholders);

-- Example of what placeholders JSON structure will look like:
-- [
--   {"key": "name", "type": "text", "label": "Recipient Name"},
--   {"key": "position", "type": "text", "label": "Position"},
--   {"key": "tenure", "type": "text", "label": "Tenure Period"},
--   {"key": "certificateId", "type": "text", "label": "Certificate ID"},
--   {"key": "qrcode", "type": "qrcode", "label": "QR Code"}
-- ]