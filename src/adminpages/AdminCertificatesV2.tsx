import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Download, Eye, Edit, Plus, Award } from 'lucide-react';
import { toast } from 'sonner';
import CustomSidebar from '../components/CustomSidebar';
import CertificateEditor from '../components/CertificateEditor/CertificateEditor';
import EnhancedCertificateEditor from '../components/CertificateEditor/EnhancedCertificateEditor';


import DynamicFormGenerator from '../components/CertificateEditor/DynamicFormGenerator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { FabricTemplate, TemplatePlaceholder, CertificateFormData, GeneratedCertificate } from '../types';
import { validatePlaceholderValues, extractPlaceholdersFromFabricJson } from '../utils/placeholderUtils';

// Using types from the types file instead of local interfaces

const AdminCertificatesV2 = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'templates' | 'generate' | 'manage' | 'verify'>('templates');
  
  // State
  const [templates, setTemplates] = useState<FabricTemplate[]>([]);
  const [certificates, setCertificates] = useState<GeneratedCertificate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Template Editor State
  const [showEditor, setShowEditor] = useState(false);
  const [showEnhancedEditor, setShowEnhancedEditor] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<FabricTemplate | null>(null);
  
  // Certificate Generation State
  const [certForm, setCertForm] = useState<CertificateFormData>({
    templateId: '',
    recipientName: '',
    recipientEmail: '',
    position: '',
    tenure: ''
  });
  const [selectedTemplate, setSelectedTemplate] = useState<FabricTemplate | null>(null);
  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [generatedCertificateId, setGeneratedCertificateId] = useState<string>('');
  const [previewCanvas, setPreviewCanvas] = useState<fabric.Canvas | null>(null);
  
  // Verification State
  const [verificationId, setVerificationId] = useState('');
  const [verificationResult, setVerificationResult] = useState<GeneratedCertificate | null>(null);
  const [verificationAttempted, setVerificationAttempted] = useState(false);

  // Using the utility function from placeholderUtils instead

  // Generate certificate ID from email and template code
  const generateCertificateId = (email: string, templateCode: string): string => {
    if (!email || !templateCode) return '';
    
    // Extract 5 digits before @ symbol
    const emailParts = email.split('@');
    if (emailParts.length < 2) return '';
    
    const beforeAt = emailParts[0];
    // Find the last 5 digits in the part before @
    const digitMatches = beforeAt.match(/\d/g);
    if (!digitMatches || digitMatches.length < 5) return '';
    
    // Take the last 5 digits
    const last5Digits = digitMatches.slice(-5).join('');
    
    // Generate certificate ID: TemplateCodeLast5Digits
    return `${templateCode}${last5Digits}`;
  };

  // Load data on mount
  useEffect(() => {
    fetchTemplates();
    fetchCertificates();
  }, []);

  // API Functions
  const fetchTemplates = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('http://localhost:5050/api/templates/fabric');
      if (response.ok) {
        const data = await response.json();
        setTemplates(data || []);
      } else {
        console.error('Failed to fetch templates:', response.statusText);
        toast.error('Failed to fetch templates');
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast.error('Error connecting to server');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCertificates = async () => {
    try {
      const response = await fetch('http://localhost:5050/api/certificates/fabric');
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched certificates:', data);
        setCertificates(data || []);
      } else {
        console.error('Failed to fetch certificates:', response.statusText);
        toast.error('Failed to fetch certificates');
      }
    } catch (error) {
      console.error('Error fetching certificates:', error);
      toast.error('Error connecting to server');
    }
  };

  // Template Management
  const handleCreateTemplate = () => {
    setEditingTemplate(null);
    setShowEditor(true);
  };

  const handleSaveEnhancedTemplate = async (templateData: {
    title: string;
    description: string;
    templateCode: string;
    fabricJson: any;
    canvasSize: { width: number; height: number };
    placeholders: TemplatePlaceholder[];
    backgroundImage?: File;
  }) => {
    try {
      setIsLoading(true);
      
      const formData = new FormData();
      formData.append('title', templateData.title);
      formData.append('description', templateData.description);
      formData.append('templateCode', templateData.templateCode);
      formData.append('fabricJson', JSON.stringify(templateData.fabricJson));
      formData.append('canvasSize', JSON.stringify(templateData.canvasSize));
      
      if (templateData.backgroundImage) {
        formData.append('backgroundImage', templateData.backgroundImage);
      }

      const response = await fetch('http://localhost:5050/api/templates/fabric', {
        method: 'POST',
        body: formData
      });

      if (response.ok) {
        await fetchTemplates();
        setShowEnhancedEditor(false);
        toast.success('Template created successfully!');
      } else {
        const error = await response.json();
        toast.error(`Error: ${error.error}`);
      }
    } catch (error) {
      console.error('Error creating template:', error);
      toast.error('Failed to create template');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditTemplate = (template: FabricTemplate) => {
    console.log('Editing template:', template);
    console.log('Template fabric_json:', template.fabric_json);
    setEditingTemplate(template);
    setShowEditor(true);
  };

  // Handle template selection for certificate generation
  const handleTemplateSelect = async (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setSelectedTemplate(template);
      setCertForm({ ...certForm, templateId });
      
      // Reset certificate ID - will be generated when email is entered
      setGeneratedCertificateId('');
      
      // Reset dynamic values and errors
      setDynamicValues({});
      setFormErrors({});
    }
  };

  // Handle dynamic form value changes
  const handleDynamicValueChange = (key: string, value: string) => {
    setDynamicValues(prev => ({ ...prev, [key]: value }));
    
    // Clear error for this field
    if (formErrors[key]) {
      setFormErrors(prev => ({ ...prev, [key]: '' }));
    }
  };

  const handleSaveTemplate = async (editorData: {
    json: object;
    preview: string;
    canvasSize: { width: number; height: number };
    templateInfo: {
      title: string;
      description: string;
      templateCode: string;
    };
    backgroundFile?: File | null;
    placeholders?: any[];
  }) => {
    try {
      setIsLoading(true);

      // Validate required fields
      if (!editorData.templateInfo.title || !editorData.templateInfo.templateCode) {
        toast.error('Please fill in template title and code');
        return;
      }

      // Use placeholders from editor
      const placeholders = editorData.placeholders || [];
      console.log('Saving template with placeholders:', placeholders);

      const formData = new FormData();
      formData.append('title', editorData.templateInfo.title);
      formData.append('description', editorData.templateInfo.description || '');
      formData.append('templateCode', editorData.templateInfo.templateCode);
      formData.append('fabricJson', JSON.stringify(editorData.json));
      formData.append('canvasSize', JSON.stringify(editorData.canvasSize));
      formData.append('preview', editorData.preview);
      formData.append('placeholders', JSON.stringify(placeholders));
      
      // Use background file from drag-and-drop if available
      if (editorData.backgroundFile) {
        formData.append('backgroundImage', editorData.backgroundFile);
      }

      const url = editingTemplate 
        ? `http://localhost:5050/api/templates/fabric/${editingTemplate.id}`
        : 'http://localhost:5050/api/templates/fabric';
      
      const method = editingTemplate ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        await fetchTemplates();
        setShowEditor(false);
        setEditingTemplate(null);
        toast.success(editingTemplate ? 'Template updated successfully!' : 'Template created successfully!');
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        toast.error(`Error: ${errorData.error || 'Failed to save template'}`);
      }
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error('Failed to save template. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    toast('Are you sure you want to delete this template?', {
      action: {
        label: 'Delete',
        onClick: () => confirmDeleteTemplate(templateId)
      },
      cancel: {
        label: 'Cancel',
        onClick: () => {}
      }
    });
  };

  const confirmDeleteTemplate = async (templateId: string) => {

    try {
      setIsLoading(true);
      const response = await fetch(`http://localhost:5050/api/templates/fabric/${templateId}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        await fetchTemplates();
        toast.success('Template deleted successfully');
      } else {
        toast.error('Failed to delete template');
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    } finally {
      setIsLoading(false);
    }
  };

  // Certificate Generation
  const handleGenerateCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedTemplate || !certForm.recipientName || !certForm.recipientEmail || !certForm.position) {
      toast.error('Please fill in all required fields');
      return;
    }

    // Validate placeholder values
    const validation = validatePlaceholderValues(selectedTemplate.placeholders || [], {
      ...dynamicValues,
      name: certForm.recipientName,
      position: certForm.position,
      tenure: certForm.tenure || ''
    });

    if (!validation.isValid) {
      const errors: Record<string, string> = {};
      validation.missingFields.forEach(field => {
        const placeholder = (selectedTemplate.placeholders || []).find(p => p.label === field);
        if (placeholder) {
          errors[placeholder.key] = `${field} is required`;
        }
      });
      setFormErrors(errors);
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setIsLoading(true);

      // Convert canvas to PDF if preview is ready
      let pdfBlob = null;
      if (previewCanvas) {
        const dataURL = previewCanvas.toDataURL({
          format: 'png',
          quality: 1,
          multiplier: 2
        });
        
        // Here you would convert to PDF - for now we'll use the PNG
        // In production, use a proper PDF generation library
      }

      const response = await fetch('http://localhost:5050/api/certificates/fabric/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          templateId: certForm.templateId,
          recipientName: certForm.recipientName,
          recipientEmail: certForm.recipientEmail,
          position: certForm.position,
          tenure: certForm.tenure,
          certificateId: generatedCertificateId,
          ...dynamicValues,
          format: 'both'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Certificate generation result:', result);
        await fetchCertificates();
        
        // Reset form
        setCertForm({
          templateId: '',
          recipientName: '',
          recipientEmail: '',
          position: '',
          tenure: ''
        });
        setSelectedTemplate(null);
        setDynamicValues({});
        setFormErrors({});
        setGeneratedCertificateId('');
        
        toast.success(`Certificate generated successfully! ID: ${result.certificate?.id || result.id}`);
        
        // Switch to manage tab to show the generated certificate
        setActiveTab('manage');
      } else {
        const error = await response.json();
        console.error('Certificate generation error:', error);
        toast.error(`Error: ${error.error || 'Failed to generate certificate'}`);
      }
    } catch (error) {
      console.error('Error generating certificate:', error);
      toast.error('Failed to generate certificate');
    } finally {
      setIsLoading(false);
    }
  };

  // Certificate Management
  const handleDeleteCertificate = async (certificateId: string) => {
    toast('Are you sure you want to delete this certificate?', {
      action: {
        label: 'Delete',
        onClick: () => confirmDeleteCertificate(certificateId)
      },
      cancel: {
        label: 'Cancel',
        onClick: () => {}
      }
    });
  };

  const confirmDeleteCertificate = async (certificateId: string) => {
    try {
      setIsLoading(true);
      const response = await fetch(`http://localhost:5050/api/certificates/fabric/${certificateId}`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        await fetchCertificates();
        toast.success('Certificate deleted successfully');
      } else {
        toast.error('Failed to delete certificate');
      }
    } catch (error) {
      console.error('Error deleting certificate:', error);
      toast.error('Failed to delete certificate');
    } finally {
      setIsLoading(false);
    }
  };

  // Certificate Verification
  const handleVerifyCertificate = async () => {
    if (!verificationId.trim()) return;

    try {
      setIsLoading(true);
      setVerificationAttempted(true);
      const response = await fetch(`http://localhost:5050/api/certificates/fabric/${verificationId}/verify`);
      
      if (response.ok) {
        const result = await response.json();
        if (result.valid && result.certificate) {
          setVerificationResult({
            id: result.certificate.id,
            templateId: result.certificate.templateId || '',
            templateTitle: result.certificate.templateTitle || '',
            recipientName: result.certificate.recipientName,
            recipientEmail: result.certificate.recipientEmail,
            position: result.certificate.position,
            tenure: result.certificate.tenure || '',
            issueDate: result.certificate.issueDate,
            issuedBy: result.certificate.issuedBy,
            status: result.certificate.status,
            certificateImageUrl: result.certificate.certificateImageUrl,
            certificatePdfUrl: result.certificate.certificatePdfUrl,
            createdAt: result.certificate.createdAt || new Date().toISOString()
          });
          toast.success('Certificate verified successfully!');
        } else {
          setVerificationResult(null);
          toast.error('Certificate not found or invalid');
        }
      } else {
        setVerificationResult(null);
        toast.error('Certificate not found');
      }
    } catch (error) {
      console.error('Error verifying certificate:', error);
      toast.error('Failed to verify certificate');
      setVerificationResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <CustomSidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />

      <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'ml-24' : 'ml-72'} pr-4 py-10`}>
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <header className="mb-8">
            <h1 className="text-3xl font-extrabold text-gray-900">Certificate Management</h1>
            <p className="text-sm text-gray-700 mt-1">
              Create, generate and manage certificates with the advanced Fabric.js editor
            </p>
          </header>

          {/* Navigation Tabs */}
          <div className="mb-6">
            <nav className="inline-flex items-center rounded-lg bg-gray-50 p-1">
              <button 
                onClick={() => setActiveTab('templates')} 
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                  activeTab === 'templates' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'
                }`}
              >
                Templates
              </button>
              <button 
                onClick={() => setActiveTab('generate')} 
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                  activeTab === 'generate' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'
                }`}
              >
                Generate
              </button>
              <button 
                onClick={() => setActiveTab('manage')} 
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                  activeTab === 'manage' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'
                }`}
              >
                Manage
              </button>
              <button 
                onClick={() => setActiveTab('verify')} 
                className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                  activeTab === 'verify' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'
                }`}
              >
                Verify
              </button>
            </nav>
          </div>

          {/* Tab Content */}
          <div className="bg-white rounded-2xl shadow-md border border-gray-100">
            <AnimatePresence mode="wait">
              {/* Templates Tab */}
              {activeTab === 'templates' && (
                <motion.div
                  key="templates"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="p-6"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-semibold text-gray-900">Certificate Templates</h2>
                    <button
                      onClick={handleCreateTemplate}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:shadow-lg transition-all"
                    >
                      <Plus size={18} />
                      New Template
                    </button>
                  </div>



                  {/* Templates Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {templates.map((template) => (
                      <div key={template.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                        {/* Preview */}
                        <div className="aspect-[4/3] bg-gray-100 rounded-lg mb-3 overflow-hidden">
                          {template.previewImageUrl ? (
                            <img 
                              src={template.previewImageUrl} 
                              alt={template.title}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              No Preview
                            </div>
                          )}
                        </div>

                        {/* Info */}
                        <div className="mb-3">
                          <h3 className="font-semibold text-gray-900">{template.title}</h3>
                          <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                          <div className="text-xs text-gray-500 mt-2">
                            Code: {template.templateCode} • Canvas: {template.canvasSize.width}×{template.canvasSize.height}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEditTemplate(template)}
                            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm"
                          >
                            <Edit size={14} />
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteTemplate(template.id)}
                            className="px-3 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {templates.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <Plus className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                      <p>No templates created yet</p>
                      <p className="text-sm">Click "New Template" to get started</p>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Generate Tab */}
              {activeTab === 'generate' && (
                <motion.div
                  key="generate"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="p-6"
                >
                  <div className="grid grid-cols-3 gap-6 h-full">
                    {/* Form Section - 2 columns */}
                    <div className="col-span-2">
                      <div className="bg-white border border-gray-200 rounded-lg p-6">
                        <div className="mb-6">
                          <h2 className="text-xl font-semibold text-gray-900">Generate Certificate</h2>
                          <p className="text-sm text-gray-600 mt-1">Fill in the details to create a new certificate</p>
                        </div>

                        <form onSubmit={handleGenerateCertificate} className="space-y-6">
                          {/* Template Selection */}
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Template *</label>
                            <Select
                              value={certForm.templateId}
                              onValueChange={handleTemplateSelect}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select a template" />
                              </SelectTrigger>
                              <SelectContent>
                                {templates.map(template => (
                                  <SelectItem key={template.id} value={template.id}>
                                    {template.title} ({template.template_code || template.templateCode || 'No Code'})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* Email Field for Certificate ID Generation */}
                          <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">Email Address *</label>
                            <input
                              type="email"
                              placeholder="recipient@example.com"
                              value={certForm.recipientEmail}
                              onChange={(e) => {
                                const email = e.target.value;
                                setCertForm({...certForm, recipientEmail: email});
                                
                                if (email && selectedTemplate?.template_code) {
                                  const emailParts = email.split('@');
                                  if (emailParts.length >= 2) {
                                    const beforeAt = emailParts[0];
                                    const digitMatches = beforeAt.match(/\d/g);
                                    if (digitMatches && digitMatches.length >= 5) {
                                      const last5Digits = digitMatches.slice(-5).join('');
                                      const certId = `${selectedTemplate.template_code}${last5Digits}`;
                                      setGeneratedCertificateId(certId);
                                    } else {
                                      setGeneratedCertificateId('Will be generated automatically');
                                    }
                                  } else {
                                    setGeneratedCertificateId('Will be generated automatically');
                                  }
                                } else {
                                  setGeneratedCertificateId('Will be generated automatically');
                                }
                              }}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              required
                            />
                          </div>

                          {/* Dynamic Form Fields */}
                          {selectedTemplate && (
                            <DynamicFormGenerator
                              placeholders={selectedTemplate.placeholders || []}
                              values={{
                                ...dynamicValues,
                                name: certForm.recipientName,
                                position: certForm.position,
                                tenure: certForm.tenure || ''
                              }}
                              onChange={(key, value) => {
                                if (key === 'name') setCertForm({...certForm, recipientName: value});
                                else if (key === 'position') setCertForm({...certForm, position: value});
                                else if (key === 'tenure') setCertForm({...certForm, tenure: value});
                                else handleDynamicValueChange(key, value);
                              }}
                              certificateId={generatedCertificateId}
                              errors={formErrors}
                            />
                          )}



                          {/* Submit Button */}
                          <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isLoading ? 'Generating...' : 'Generate Certificate'}
                          </button>
                        </form>
                      </div>
                    </div>

                    {/* Preview Section - 1 column */}
                    <div className="col-span-1">
                      <div className="bg-white border border-gray-200 rounded-lg p-6 h-full">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">Live Preview</h3>
                        
                        {selectedTemplate ? (
                          <div className="bg-white rounded-lg shadow-lg p-4">
                            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                              <h4 className="font-medium text-gray-900">{selectedTemplate.title}</h4>
                              <div className="text-xs text-gray-500 mt-1">
                                Code: {selectedTemplate.template_code || selectedTemplate.templateCode} • {(selectedTemplate.placeholders || []).length} placeholders
                                {selectedTemplate.fabric_json || selectedTemplate.fabricJson ? ' • Live Preview' : ' • Static Preview'}
                              </div>

                            </div>
                            
                            {selectedTemplate.preview_image_url || selectedTemplate.previewImageUrl ? (
                              <div className="relative inline-block">
                                <img 
                                  src={selectedTemplate.preview_image_url || selectedTemplate.previewImageUrl} 
                                  alt={selectedTemplate.title}
                                  className="w-full h-auto border border-gray-200 rounded"
                                  style={{ maxHeight: '400px', objectFit: 'contain' }}
                                />
                                {/* Live overlays showing current form values */}
                                {certForm.recipientName && (
                                  <div className="absolute" style={{ top: '45%', left: '50%', transform: 'translateX(-50%)' }}>
                                    <span className="bg-yellow-200 text-black px-2 py-1 rounded text-sm font-semibold border">
                                      {certForm.recipientName}
                                    </span>
                                  </div>
                                )}
                                {certForm.position && (
                                  <div className="absolute" style={{ top: '65%', left: '50%', transform: 'translateX(-50%)' }}>
                                    <span className="bg-blue-200 text-black px-2 py-1 rounded text-xs font-medium border">
                                      {certForm.position}
                                    </span>
                                  </div>
                                )}
                                {certForm.tenure && (
                                  <div className="absolute" style={{ top: '75%', left: '50%', transform: 'translateX(-50%)' }}>
                                    <span className="bg-green-200 text-black px-1 py-1 rounded text-xs border">
                                      {certForm.tenure}
                                    </span>
                                  </div>
                                )}
                                {generatedCertificateId && (
                                  <div className="absolute" style={{ top: '85%', right: '10%' }}>
                                    <span className="bg-purple-200 text-black px-1 py-1 rounded text-xs font-mono border">
                                      {generatedCertificateId}
                                    </span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                                <div className="text-gray-400 mb-2">📄</div>
                                <p className="text-sm text-gray-600">Template Preview</p>
                                <p className="text-xs text-gray-500 mt-1">No preview available for this template</p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="aspect-[4/3] bg-gray-50 rounded-lg flex items-center justify-center border border-gray-200">
                            <div className="text-center text-gray-500">
                              <Award size={48} className="mx-auto mb-4" />
                              <p className="text-sm">Select a template to see live preview</p>
                              <p className="text-xs mt-2">Available templates: {templates.length}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Manage Tab */}
              {activeTab === 'manage' && (
                <motion.div
                  key="manage"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="p-6"
                >
                  <h2 className="text-lg font-semibold text-gray-900 mb-6">Manage Certificates</h2>
                  
                  <div className="mb-4 flex justify-between items-center">
                    <div>
                      <p className="text-sm text-gray-600">Total certificates: {certificates.length}</p>
                      {certificates.length > 0 && (
                        <p className="text-xs text-gray-500 mt-1">
                          Debug: First cert keys: {Object.keys(certificates[0]).join(', ')}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={fetchCertificates}
                      className="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                    >
                      Refresh
                    </button>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">ID</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Recipient</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Position</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {certificates.map((cert) => {
                          // Handle both camelCase and snake_case properties
                          const recipientName = cert.recipient_name || cert.recipientName || 'N/A';
                          const recipientEmail = cert.recipient_email || cert.recipientEmail || 'N/A';
                          const position = cert.recipient_position || cert.position || 'N/A';
                          const status = cert.status || 'valid';
                          const certificateImageUrl = cert.certificate_image_url || cert.certificateImageUrl;
                          const certificatePdfUrl = cert.certificate_pdf_url || cert.certificatePdfUrl;
                          
                          return (
                            <tr key={cert.id} className="border-t border-gray-200">
                              <td className="px-4 py-3 text-sm font-mono">{cert.id}</td>
                              <td className="px-4 py-3 text-sm">
                                <div>
                                  <div className="font-medium">{recipientName}</div>
                                  <div className="text-gray-600">{recipientEmail}</div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-sm">{position}</td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                  status === 'valid' ? 'bg-green-100 text-green-800' :
                                  status === 'expired' ? 'bg-orange-100 text-orange-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {status}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={async () => {
                                      try {
                                        const response = await fetch(`http://localhost:5050/api/certificates/fabric/${cert.id}/view`);
                                        if (response.ok) {
                                          const blob = await response.blob();
                                          const url = URL.createObjectURL(blob);
                                          window.open(url, '_blank');
                                        } else {
                                          toast.error('Failed to load certificate image');
                                        }
                                      } catch (error) {
                                        console.error('Error viewing certificate:', error);
                                        toast.error('Error loading certificate');
                                      }
                                    }}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-purple-50 text-purple-600 hover:bg-purple-100 hover:text-purple-700 transition-colors"
                                    title="View certificate"
                                  >
                                    <Eye size={14} />
                                  </button>
                                  <button
                                    onClick={async () => {
                                      try {
                                        const response = await fetch(`http://localhost:5050/api/certificates/fabric/${cert.id}/download`);
                                        if (response.ok) {
                                          const blob = await response.blob();
                                          const url = URL.createObjectURL(blob);
                                          const a = document.createElement('a');
                                          a.href = url;
                                          a.download = `certificate-${cert.id}.png`;
                                          document.body.appendChild(a);
                                          a.click();
                                          document.body.removeChild(a);
                                          URL.revokeObjectURL(url);
                                        } else {
                                          toast.error('Failed to download certificate');
                                        }
                                      } catch (error) {
                                        console.error('Error downloading certificate:', error);
                                        toast.error('Error downloading certificate');
                                      }
                                    }}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                                    title="Download certificate"
                                  >
                                    <Download size={14} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteCertificate(cert.id)}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 transition-colors"
                                    title="Delete certificate"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {certificates.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <Award className="mx-auto h-12 w-12 text-gray-300 mb-4" />
                      <p>No certificates generated yet</p>
                      <p className="text-sm mt-1">Generate your first certificate in the Generate tab</p>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Verify Tab */}
              {activeTab === 'verify' && (
                <motion.div
                  key="verify"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="p-6"
                >
                  <h2 className="text-lg font-semibold text-gray-900 mb-6">Verify Certificate</h2>

                  <div className="flex gap-3 mb-6">
                    <input
                      type="text"
                      placeholder="Enter certificate ID"
                      value={verificationId}
                      onChange={(e) => {
                        setVerificationId(e.target.value);
                        setVerificationResult(undefined);
                        setVerificationAttempted(false);
                      }}
                      className="flex-1 px-4 py-3 border border-gray-200 rounded-lg focus:border-purple-500 focus:ring-0 transition-colors"
                    />
                    <button 
                      onClick={handleVerifyCertificate} 
                      disabled={isLoading}
                      className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold disabled:opacity-50"
                    >
                      {isLoading ? 'Verifying...' : 'Verify'}
                    </button>
                  </div>

                  {verificationAttempted && verificationResult && (
                    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                      {/* Status Badge */}
                      <div className="px-6 py-4 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">Certificate Verified</h3>
                            <p className="text-sm text-gray-600">This certificate is authentic and valid</p>
                          </div>
                        </div>
                      </div>

                      {/* Certificate Details */}
                      <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Certificate ID</label>
                            <p className="mt-1 text-sm font-mono font-semibold text-gray-900">{verificationResult.id}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Recipient</label>
                            <p className="mt-1 text-sm font-semibold text-gray-900">{verificationResult.recipientName}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Email</label>
                            <p className="mt-1 text-sm text-gray-700">{verificationResult.recipientEmail}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Position</label>
                            <p className="mt-1 text-sm font-semibold text-gray-900">{verificationResult.position}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tenure</label>
                            <p className="mt-1 text-sm text-gray-700">{verificationResult.tenure || 'Not specified'}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Issue Date</label>
                            <p className="mt-1 text-sm text-gray-700">{verificationResult.issueDate}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Issued By</label>
                            <p className="mt-1 text-sm text-gray-700">{verificationResult.issuedBy}</p>
                          </div>
                          
                          <div>
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Status</label>
                            <div className="mt-1">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                <svg className="w-1.5 h-1.5 mr-1.5" fill="currentColor" viewBox="0 0 8 8">
                                  <circle cx={4} cy={4} r={3} />
                                </svg>
                                {verificationResult.status.charAt(0).toUpperCase() + verificationResult.status.slice(1)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {verificationAttempted && verificationResult === null && (
                    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
                      {/* Status Badge */}
                      <div className="px-6 py-4 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </div>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">Certificate Not Found</h3>
                            <p className="text-sm text-gray-600">No certificate exists with this ID</p>
                          </div>
                        </div>
                      </div>

                      {/* Error Details */}
                      <div className="p-6">
                        <div className="mb-4">
                          <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">Searched ID</label>
                          <p className="mt-1 text-sm font-mono font-semibold text-gray-900">{verificationId}</p>
                        </div>
                        
                        <div className="bg-gray-50 rounded-lg p-4">
                          <p className="text-sm text-gray-600 mb-2">Please check if:</p>
                          <ul className="text-sm text-gray-600 space-y-1 ml-4">
                            <li>• The certificate ID is correct</li>
                            <li>• The certificate hasn't been revoked</li>
                            <li>• The certificate exists in our system</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Certificate Editor Modal */}
      <CertificateEditor
        isOpen={showEditor}
        onClose={() => setShowEditor(false)}
        backgroundImage={editingTemplate?.background_image_url}
        initialTemplate={editingTemplate?.fabric_json || editingTemplate?.fabricJson}
        editingTemplate={editingTemplate}
        initialTemplateInfo={editingTemplate ? {
          title: editingTemplate.title,
          description: editingTemplate.description,
          templateCode: editingTemplate.template_code
        } : { title: '', description: '', templateCode: '' }}
        onSave={handleSaveTemplate}
        title={editingTemplate ? `Edit ${editingTemplate.title}` : 'Create New Certificate Template'}
      />
    </div>
  );
};

export default AdminCertificatesV2;
