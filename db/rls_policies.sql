-- RLS Policies for fabric_templates and fabric_certificates

-- Enable RLS on fabric_templates (if not already enabled)
ALTER TABLE fabric_templates ENABLE ROW LEVEL SECURITY;

-- Enable RLS on fabric_certificates (if not already enabled)  
ALTER TABLE fabric_certificates ENABLE ROW LEVEL SECURITY;

-- Policy to allow service role full access to fabric_templates
CREATE POLICY "Service role can manage fabric_templates" ON fabric_templates
FOR ALL USING (auth.role() = 'service_role');

-- Policy to allow service role full access to fabric_certificates
CREATE POLICY "Service role can manage fabric_certificates" ON fabric_certificates  
FOR ALL USING (auth.role() = 'service_role');

-- Alternative: Allow all operations for service role (more permissive)
-- DROP POLICY IF EXISTS "Service role can manage fabric_templates" ON fabric_templates;
-- DROP POLICY IF EXISTS "Service role can manage fabric_certificates" ON fabric_certificates;

-- CREATE POLICY "Allow service role all access to fabric_templates" ON fabric_templates
-- FOR ALL TO service_role USING (true);

-- CREATE POLICY "Allow service role all access to fabric_certificates" ON fabric_certificates
-- FOR ALL TO service_role USING (true);