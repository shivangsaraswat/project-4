import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Download, Eye } from 'lucide-react';
import CustomSidebar from '../components/CustomSidebar';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '../components/ui/select';
import { generateCertificatePDF, generateCertificatePDFBlob } from '../utils/pdfGenerator';
import * as fabric from 'fabric';

interface PlaceholderConfig {
  id: string;
  type: 'name' | 'description' | 'position' | 'tenure' | 'certificateId' | 'qr';
  x: number; // percentage position
  y: number; // percentage position
  fontSize: number;
  fontColor: string;
  fontFamily: string;
  fontWeight: 'normal' | 'bold';
  textAlign: 'left' | 'center' | 'right';
  width?: number; // for QR code
  height?: number; // for QR code
}

interface CertificateTemplate {
  id: string;
  title: string;
  description: string;
  templateCode: string; // e.g., NH24C - used as prefix for certificate IDs
  templateFile?: string;
  placeholders: PlaceholderConfig[];
  templateImageUrl?: string;
  createdAt: string;
  createdBy: string;
}

interface Certificate {
  id: string;
  templateId: string;
  templateTitle: string;
  recipientName: string;
  recipientEmail: string;
  position: string;
  tenure: string;
  issueDate: string;
  issuedBy: string;
  status: 'valid' | 'expired' | 'revoked';
  createdAt: string;
  finalPlaceholders?: PlaceholderConfig[]; // Store the final placeholder configuration used for this certificate
}

const AdminCertificates: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'templates' | 'generate' | 'manage' | 'verify'>('templates');
  
  // Canva-like font families
  const fontFamilies = [
    'Arial', 'Helvetica Neue', 'Times New Roman', 'Georgia', 'Garamond',
    'Trebuchet MS', 'Verdana', 'Tahoma', 'Calibri', 'Cambria',
    'Book Antiqua', 'Century Gothic', 'Franklin Gothic Medium', 'Impact',
    'Lucida Console', 'Palatino Linotype', 'Segoe UI', 'Comic Sans MS',
    'Courier New', 'Lucida Sans Unicode', 'Arial Black', 'Brush Script MT',
    'Copperplate', 'Papyrus', 'Rockwell', 'Optima', 'Futura', 'Avenir'
  ];

  // Certificate Templates State
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Template Form State
  const [newTemplate, setNewTemplate] = useState({
    title: '',
    description: '',
    templateCode: '',
    templateFile: null as File | null,
    placeholders: [] as PlaceholderConfig[]
  });

  // Template customization state
  const [selectedPlaceholder, setSelectedPlaceholder] = useState<PlaceholderConfig | null>(null);

  // Certificate Generation State
  const [newCertificate, setNewCertificate] = useState({
    templateId: '',
    recipientName: '',
    recipientEmail: '',
    position: '',
    tenure: ''
  });

  // Live Preview Editor State
  const [livePreviewPlaceholders, setLivePreviewPlaceholders] = useState<PlaceholderConfig[]>([]);
  const [selectedLivePreviewPlaceholder, setSelectedLivePreviewPlaceholder] = useState<PlaceholderConfig | null>(null);

  // PDF Generation State
  const [certificatePdfUrls, setCertificatePdfUrls] = useState<Map<string, string>>(new Map());
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<string | null>(null);
  
  // PDF generation state
  const [generatingPDF, setGeneratingPDF] = useState<string | null>(null); // Track which certificate is being generated
  const [certificatePDFs, setCertificatePDFs] = useState<{ [key: string]: string }>({}); // Store PDF blob URLs

  const [searchTerm, setSearchTerm] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_TEMPLATE_SIZE = 10 * 1024 * 1024; // 10MB
  const [verificationId, setVerificationId] = useState('');
  const [verificationResult, setVerificationResult] = useState<Certificate | null>(null);
  const [templatePreviewUrl, setTemplatePreviewUrl] = useState<string | null>(null);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<CertificateTemplate | null>(null);
  
  // Fabric.js Canvas State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const [selectedFabricObject, setSelectedFabricObject] = useState<fabric.Object | null>(null);
  const [isCanvasInitialized, setIsCanvasInitialized] = useState(false);
  const [showEditorModal, setShowEditorModal] = useState(false);

  // keep preview URL in sync with selected file and revoke when changed
  useEffect(() => {
    if (!newTemplate.templateFile) {
      setTemplatePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(newTemplate.templateFile);
    setTemplatePreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [newTemplate.templateFile]);

  // Sync live preview placeholders when template changes
  useEffect(() => {
    if (newCertificate.templateId) {
      let template = templates.find(t => t.id === newCertificate.templateId);
      
      if (!template && newCertificate.templateId === 'current-template' && newTemplate.templateCode) {
        template = {
          placeholders: newTemplate.placeholders
        } as CertificateTemplate;
      }
      
      if (template && template.placeholders) {
        setLivePreviewPlaceholders([...template.placeholders]);
      }
    } else {
      setLivePreviewPlaceholders([]);
    }
    setSelectedLivePreviewPlaceholder(null);
  }, [newCertificate.templateId, templates, newTemplate.placeholders, newTemplate.templateCode]);

  // Initialize Fabric.js canvas when modal opens and template is available
  useEffect(() => {
    if (templatePreviewUrl && canvasRef.current && showEditorModal && !isCanvasInitialized) {
      console.log('Initializing Fabric.js canvas in modal with template image:', templatePreviewUrl);
      
      // Create canvas first with reasonable default size
      const canvas = new fabric.Canvas(canvasRef.current!, {
        width: 800,
        height: 500,
        backgroundColor: '#ffffff'
      });

      fabricCanvasRef.current = canvas;
      setIsCanvasInitialized(true);

      // Handle object selection
      canvas.on('selection:created', (e: any) => {
        setSelectedFabricObject(e.selected?.[0] || null);
      });

      canvas.on('selection:updated', (e: any) => {
        setSelectedFabricObject(e.selected?.[0] || null);
      });

      canvas.on('selection:cleared', () => {
        setSelectedFabricObject(null);
      });

      // Now load the background image using Promise approach
      // First test if the image URL works by creating a regular Image element
      const testImg = new Image();
      testImg.onload = () => {
        console.log('Test image loaded successfully, proceeding with Fabric.js');
        
        fabric.Image.fromURL(templatePreviewUrl)
          .then((img: fabric.Image) => {
            console.log('Fabric Image loaded successfully');
            if (!img || !img.getElement()) {
              console.error('Failed to create Fabric image object');
              return;
            }
            
            const imgWidth = img.width || 800;
            const imgHeight = img.height || 500;
            console.log('Image dimensions:', imgWidth, 'x', imgHeight);
            
            // Calculate optimal canvas size that fits in the visible area
            const maxWidth = 800;   // Smaller max width to fit in modal
            const maxHeight = 500;  // Smaller max height to fit without scrolling
            
            let canvasWidth = imgWidth;
            let canvasHeight = imgHeight;
            
            // Always scale to fit within the visible area
            if (imgWidth > maxWidth || imgHeight > maxHeight) {
              const scaleX = maxWidth / imgWidth;
              const scaleY = maxHeight / imgHeight;
              const scale = Math.min(scaleX, scaleY);
              
              canvasWidth = imgWidth * scale;
              canvasHeight = imgHeight * scale;
            }
            
            console.log('Canvas dimensions:', canvasWidth, 'x', canvasHeight);
            
            // Don't resize canvas if it might cause issues
            // Instead, scale the image to fit the existing canvas
            const scaleToFit = Math.min(canvas.width! / imgWidth, canvas.height! / imgHeight);
            
            img.set({
              scaleX: scaleToFit,
              scaleY: scaleToFit,
              left: (canvas.width! - (imgWidth * scaleToFit)) / 2,
              top: (canvas.height! - (imgHeight * scaleToFit)) / 2,
              selectable: false,
              evented: false,
              name: 'background'
            });

            console.log('Adding image to canvas');
            canvas.add(img);
            canvas.sendObjectToBack(img);
            canvas.renderAll();
            
            console.log('Image successfully added to canvas');
          })
          .catch((error) => {
            console.error('Error loading image with Fabric.js:', error);
          });
      };
      
      testImg.onerror = () => {
        console.error('Test image failed to load, URL might be invalid:', templatePreviewUrl);
      };
      
      testImg.crossOrigin = 'anonymous'; // Add CORS support
      testImg.src = templatePreviewUrl;
    }

    // Remove the cleanup function from here to prevent infinite loop
  }, [templatePreviewUrl, showEditorModal, isCanvasInitialized]);

  // Separate useEffect for cleanup when modal closes
  useEffect(() => {
    if (!showEditorModal && isCanvasInitialized) {
      console.log('Modal closed, cleaning up canvas');
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
        fabricCanvasRef.current = null;
      }
      setIsCanvasInitialized(false);
      setSelectedFabricObject(null);
    }
  }, [showEditorModal, isCanvasInitialized]);

  // Fabric.js helper functions
  const addFabricText = (placeholder: string) => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    
    // Position text at center of canvas
    const centerX = canvas.width! / 2;
    const centerY = canvas.height! / 2;

    const text = new fabric.Text(`{{${placeholder}}}`, {
      left: centerX,
      top: centerY,
      fontSize: 24,
      fontFamily: 'Arial',
      fill: '#000000',
      textAlign: 'left',
      selectable: true,
      editable: true,
      originX: 'center',
      originY: 'center'
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();

    // Add to placeholders state for compatibility
    const newPlaceholder: PlaceholderConfig = {
      id: generatePlaceholderId(),
      type: placeholder as PlaceholderConfig['type'],
      x: 50, // Center as percentage
      y: 50, // Center as percentage
      fontSize: 24,
      fontColor: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'normal',
      textAlign: 'left'
    };
    
    setNewTemplate(prev => ({
      ...prev,
      placeholders: [...prev.placeholders, newPlaceholder]
    }));
  };

  const addFabricQRPlaceholder = () => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    
    // Position QR at center of canvas
    const centerX = canvas.width! / 2;
    const centerY = canvas.height! / 2;

    const qrRect = new fabric.Rect({
      width: 100,
      height: 100,
      fill: '#f0f0f0',
      stroke: '#888888',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: true,
      hasControls: true
    });

    const qrText = new fabric.Text('{{qrcode}}', {
      fontSize: 14,
      fontFamily: 'Arial',
      fill: '#666666',
      textAlign: 'center',
      originX: 'center',
      originY: 'center',
      selectable: false
    });

    const group = new fabric.Group([qrRect, qrText], {
      left: centerX,
      top: centerY,
      originX: 'center',
      originY: 'center',
      selectable: true,
      hasControls: true
    });

    canvas.add(group);
    canvas.setActiveObject(group);
    canvas.renderAll();

    // Add to placeholders state
    const newPlaceholder: PlaceholderConfig = {
      id: generatePlaceholderId(),
      type: 'qr',
      x: 50, // Center as percentage
      y: 50, // Center as percentage
      fontSize: 16,
      fontColor: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'normal',
      textAlign: 'center',
      width: 100,
      height: 100
    };
    
    setNewTemplate(prev => ({
      ...prev,
      placeholders: [...prev.placeholders, newPlaceholder]
    }));
  };

  const exportFabricTemplate = () => {
    if (!fabricCanvasRef.current) return;

    const json = fabricCanvasRef.current.toJSON();
    const dataStr = JSON.stringify(json, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'certificate-template.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportFabricAsPNG = () => {
    if (!fabricCanvasRef.current) return;

    const dataURL = fabricCanvasRef.current.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 2
    });

    const link = document.createElement('a');
    link.href = dataURL;
    link.download = 'certificate-template.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const deleteFabricSelected = () => {
    if (!fabricCanvasRef.current || !selectedFabricObject) return;
    
    fabricCanvasRef.current.remove(selectedFabricObject);
    fabricCanvasRef.current.renderAll();
    setSelectedFabricObject(null);
  };

  // Generate certificate with placeholders replaced
  const generateCertificateFromFabric = (placeholderData: { [key: string]: string }) => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    
    // Clone the canvas to avoid modifying the original
    const json = canvas.toJSON();
    
    // Replace placeholders in the JSON
    const jsonStr = JSON.stringify(json);
    let updatedJsonStr = jsonStr;
    
    // Replace placeholders with real data
    Object.entries(placeholderData).forEach(([key, value]) => {
      const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      updatedJsonStr = updatedJsonStr.replace(regex, value || '');
    });
    
    const updatedJson = JSON.parse(updatedJsonStr);
    
    // Create temporary canvas for generation
    const tempCanvas = new fabric.Canvas(document.createElement('canvas'), {
      width: canvas.width,
      height: canvas.height
    });
    
    tempCanvas.loadFromJSON(updatedJson, () => {
      tempCanvas.renderAll();
      
      // Export as PNG
      const dataURL = tempCanvas.toDataURL({
        format: 'png',
        quality: 1,
        multiplier: 2 // Higher resolution
      });
      
      // Download the generated certificate
      const link = document.createElement('a');
      link.href = dataURL;
      link.download = 'certificate.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Cleanup
      tempCanvas.dispose();
    });
  };

  // Live preview placeholder management functions
  const updateLivePreviewPlaceholder = (id: string, updates: Partial<PlaceholderConfig>) => {
    setLivePreviewPlaceholders(prev => 
      prev.map(p => p.id === id ? { ...p, ...updates } : p)
    );
    if (selectedLivePreviewPlaceholder?.id === id) {
      setSelectedLivePreviewPlaceholder(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const addLivePreviewPlaceholder = (type: PlaceholderConfig['type']) => {
    const newPlaceholder: PlaceholderConfig = {
      id: generatePlaceholderId(),
      type,
      x: 50,
      y: 50,
      fontSize: 16,
      fontColor: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'normal',
      textAlign: 'center',
      width: type === 'qr' ? 100 : type === 'description' ? 250 : undefined,
      height: type === 'qr' ? 100 : type === 'description' ? 40 : undefined
    };
    setLivePreviewPlaceholders(prev => [...prev, newPlaceholder]);
    setSelectedLivePreviewPlaceholder(newPlaceholder);
  };

  const deleteLivePreviewPlaceholder = (id: string) => {
    setLivePreviewPlaceholders(prev => prev.filter(p => p.id !== id));
    if (selectedLivePreviewPlaceholder?.id === id) {
      setSelectedLivePreviewPlaceholder(null);
    }
  };

  // Helper function to get live preview content
  const getLivePreviewContent = (placeholder: PlaceholderConfig) => {
    switch (placeholder.type) {
      case 'name':
        return newCertificate.recipientName && newCertificate.recipientName.trim().length > 0
          ? newCertificate.recipientName.trim()
          : newCertificate.recipientEmail 
            ? newCertificate.recipientEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
            : 'John Doe';
      case 'description':
        const template = templates.find(t => t.id === newCertificate.templateId) || 
          (newCertificate.templateId === 'current-template' ? { description: newTemplate.description } as CertificateTemplate : null);
        return template ? template.description
          .replace(/{position}/g, newCertificate.position || 'Position')
          .replace(/{tenure}/g, newCertificate.tenure || 'Tenure') : '{description}';
      case 'position':
        return newCertificate.position || 'Position';
      case 'tenure':
        return newCertificate.tenure || 'Tenure';
      case 'certificateId':
        if (newCertificate.recipientEmail) {
          const template = templates.find(t => t.id === newCertificate.templateId) || 
            (newCertificate.templateId === 'current-template' ? { templateCode: newTemplate.templateCode } as CertificateTemplate : null);
          return template ? generateCertificateId(template.templateCode, newCertificate.recipientEmail) : '{certificateId}';
        }
        return '{certificateId}';
      case 'qr':
        return 'QR';
      default:
        return `{${placeholder.type}}`;
    }
  };

  // Generate PDF for a specific certificate
  const generatePdfForCertificate = async (certificate: Certificate): Promise<void> => {
    setIsGeneratingPdf(certificate.id);
    
    try {
      const template = templates.find(t => t.id === certificate.templateId);
      if (!template) {
        throw new Error('Template not found');
      }

      const certificateData = {
        recipientName: certificate.recipientName,
        position: certificate.position,
        tenure: certificate.tenure,
        certificateId: certificate.id,
        description: template.description
          .replace(/{position}/g, certificate.position)
          .replace(/{tenure}/g, certificate.tenure),
        templateImageUrl: template.templateImageUrl,
        placeholders: certificate.finalPlaceholders || template.placeholders
      };

      const pdfBlob = await generateCertificatePDFBlob(certificateData);
      const pdfUrl = URL.createObjectURL(pdfBlob);
      
      setCertificatePdfUrls(prev => new Map(prev).set(certificate.id, pdfUrl));
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setIsGeneratingPdf(null);
    }
  };

  // Download PDF for a certificate
  const downloadCertificatePdf = async (certificate: Certificate): Promise<void> => {
    try {
      const template = templates.find(t => t.id === certificate.templateId);
      if (!template) {
        throw new Error('Template not found');
      }

      const certificateData = {
        recipientName: certificate.recipientName,
        position: certificate.position,
        tenure: certificate.tenure,
        certificateId: certificate.id,
        description: template.description
          .replace(/{position}/g, certificate.position)
          .replace(/{tenure}/g, certificate.tenure),
        templateImageUrl: template.templateImageUrl,
        placeholders: certificate.finalPlaceholders || template.placeholders
      };

      await generateCertificatePDF(certificateData, `certificate-${certificate.id}.pdf`);
    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert('Failed to download PDF. Please try again.');
    }
  };

  // Cleanup PDF URLs on unmount
  useEffect(() => {
    return () => {
      certificatePdfUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, [certificatePdfUrls]);

  // Generate PDF from live preview
  const generatePDFFromLivePreview = async () => {
    if (!newCertificate.templateId) return;
    
    let template = templates.find(t => t.id === newCertificate.templateId);
    
    if (!template && newCertificate.templateId === 'current-template' && newTemplate.templateCode) {
      template = {
        id: 'current-template',
        title: newTemplate.title,
        description: newTemplate.description,
        templateCode: newTemplate.templateCode,
        templateImageUrl: templatePreviewUrl || undefined,
        placeholders: livePreviewPlaceholders.length > 0 ? livePreviewPlaceholders : newTemplate.placeholders
      } as CertificateTemplate;
    } else if (template && livePreviewPlaceholders.length > 0) {
      template = { ...template, placeholders: livePreviewPlaceholders };
    }
    
    if (!template) return;

    const recipientName = newCertificate.recipientName && newCertificate.recipientName.trim().length > 0
      ? newCertificate.recipientName.trim()
      : newCertificate.recipientEmail 
        ? newCertificate.recipientEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
        : 'John Doe';
    
    const certificateId = newCertificate.recipientEmail && template
      ? generateCertificateId(template.templateCode, newCertificate.recipientEmail)
      : `${template.templateCode}XXXXX`;

    const certificateData = {
      recipientName,
      position: newCertificate.position || 'Position',
      tenure: newCertificate.tenure || 'Tenure',
      certificateId,
      description: template.description
        .replace(/{position}/g, newCertificate.position || 'Position')
        .replace(/{tenure}/g, newCertificate.tenure || 'Tenure'),
      templateImageUrl: template.templateImageUrl,
      placeholders: template.placeholders
    };

    setGeneratingPDF('live-preview');
    try {
      await generateCertificatePDF(certificateData, `certificate-${certificateId}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setGeneratingPDF(null);
    }
  };

  // Generate and cache PDF for a certificate
  const generateCertificatePDFCache = async (certificate: Certificate) => {
    const template = templates.find(t => t.id === certificate.templateId);
    if (!template) return;

    const certificateData = {
      recipientName: certificate.recipientName,
      position: certificate.position,
      tenure: certificate.tenure,
      certificateId: certificate.id,
      description: template.description
        .replace(/{position}/g, certificate.position)
        .replace(/{tenure}/g, certificate.tenure),
      templateImageUrl: template.templateImageUrl,
      placeholders: certificate.finalPlaceholders || template.placeholders
    };

    setGeneratingPDF(certificate.id);
    try {
      const pdfBlob = await generateCertificatePDFBlob(certificateData);
      const pdfUrl = URL.createObjectURL(pdfBlob);
      setCertificatePDFs(prev => ({ ...prev, [certificate.id]: pdfUrl }));
      return pdfUrl;
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
      return null;
    } finally {
      setGeneratingPDF(null);
    }
  };

  // Download certificate PDF
  const downloadCertificatePDF = async (certificate: Certificate) => {
    const template = templates.find(t => t.id === certificate.templateId);
    if (!template) return;

    const certificateData = {
      recipientName: certificate.recipientName,
      position: certificate.position,
      tenure: certificate.tenure,
      certificateId: certificate.id,
      description: template.description
        .replace(/{position}/g, certificate.position)
        .replace(/{tenure}/g, certificate.tenure),
      templateImageUrl: template.templateImageUrl,
      placeholders: certificate.finalPlaceholders || template.placeholders
    };

    setGeneratingPDF(certificate.id);
    try {
      await generateCertificatePDF(certificateData, `certificate-${certificate.id}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    } finally {
      setGeneratingPDF(null);
    }
  };

  // Fetch templates and certificates on component mount
  useEffect(() => {
    fetchTemplates();
    fetchCertificates();
    
    // Cleanup PDF URLs on unmount
    return () => {
      Object.values(certificatePDFs).forEach(url => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  // API Functions
  const fetchTemplates = async () => {
    try {
      const response = await fetch('http://localhost:5050/api/templates');
      if (response.ok) {
        const data = await response.json();
        console.log('Fetched templates:', data);
        console.log('Template URLs:', data.map((t: CertificateTemplate) => ({ id: t.id, title: t.title, templateImageUrl: t.templateImageUrl })));
        setTemplates(data);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    }
  };

  const fetchCertificates = async () => {
    try {
      const response = await fetch('http://localhost:5050/api/certificates');
      if (response.ok) {
        const data = await response.json();
        // Ensure all required properties exist to prevent undefined errors
        const validCertificates = data.filter((cert: any) => 
          cert && 
          typeof cert.id === 'string' &&
          typeof cert.recipientName === 'string' &&
          typeof cert.templateTitle === 'string' &&
          typeof cert.position === 'string'
        );
        setCertificates(validCertificates);
      }
    } catch (error) {
      console.error('Error fetching certificates:', error);
    }
  };

  const deleteTemplate = async (templateId: string) => {
    if (!confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`http://localhost:5050/api/templates/${templateId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        console.log('Template deleted successfully');
        await fetchTemplates(); // Refresh templates list
        alert('Template deleted successfully!');
      } else {
        const error = await response.json();
        console.error('Error deleting template:', error);
        alert(`Error deleting template: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      alert('Error deleting template. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const generatePlaceholderId = () => Math.random().toString(36).substr(2, 9);

  // Helper function to get placeholder content for display
  const getPlaceholderContent = (placeholder: PlaceholderConfig) => {
    switch (placeholder.type) {
      case 'name':
        return '{name}';
      case 'description':
        // Show full description in the editor
        return newTemplate.description || '{description}';
      case 'position':
        return '{position}';
      case 'tenure':
        return '{tenure}';
      case 'certificateId':
        return '{certificateId}';
      case 'qr':
        return 'QR';
      default:
        return `{${placeholder.type}}`;
    }
  };

  const addPlaceholder = (type: PlaceholderConfig['type']) => {
    const newPlaceholder: PlaceholderConfig = {
      id: generatePlaceholderId(),
      type,
      x: 50, // center
      y: 50, // center
      fontSize: 16,
      fontColor: '#000000',
      fontFamily: 'Arial',
      fontWeight: 'normal',
      textAlign: 'center',
      width: type === 'qr' ? 100 : type === 'description' ? 250 : undefined,
      height: type === 'qr' ? 100 : type === 'description' ? 40 : undefined
    };
    setNewTemplate(prev => ({
      ...prev,
      placeholders: [...prev.placeholders, newPlaceholder]
    }));
    setSelectedPlaceholder(newPlaceholder);
  };

  const updatePlaceholder = (id: string, updates: Partial<PlaceholderConfig>) => {
    setNewTemplate(prev => ({
      ...prev,
      placeholders: prev.placeholders.map(p => p.id === id ? { ...p, ...updates } : p)
    }));
    if (selectedPlaceholder?.id === id) {
      setSelectedPlaceholder(prev => prev ? { ...prev, ...updates } : null);
    }
  };

  const deletePlaceholder = (id: string) => {
    setNewTemplate(prev => ({
      ...prev,
      placeholders: prev.placeholders.filter(p => p.id !== id)
    }));
    if (selectedPlaceholder?.id === id) {
      setSelectedPlaceholder(null);
    }
  };

  const generateCertificateId = (templateCode: string, email: string) => {
    const localPart = (email.split('@')[0] || '').trim();

    // Prefer a sequence of digits that ends at the local part (i.e. immediately before the @)
    const trailingDigitsMatch = localPart.match(/(\d+)$/);
    if (trailingDigitsMatch) {
      const digits = trailingDigitsMatch[1];
      // If there are 5 or more trailing digits, use the last 5
      if (digits.length >= 5) {
        return `${templateCode}${digits.slice(-5)}`;
      }
      // If fewer than 5 digits, pad on the left with zeros
      return `${templateCode}${digits.padStart(5, '0')}`;
    }

    // Fallback: use last 5 alphanumeric characters from the local part
    const alnum = localPart.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const lastFive = alnum.slice(-5).padStart(5, '0');
    return `${templateCode}${lastFive}`;
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    // require uploaded file
    if (!newTemplate.templateFile) {
      alert('Please upload a template file before creating the template.');
      return;
    }

    setIsLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', newTemplate.templateFile);
      formData.append('title', newTemplate.title);
      formData.append('description', newTemplate.description);
      formData.append('templateCode', newTemplate.templateCode);
      formData.append('placeholders', JSON.stringify(newTemplate.placeholders));
      formData.append('createdBy', 'Admin');

      const response = await fetch('http://localhost:5050/api/templates', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Template created successfully:', result);
        
        // Refresh templates list
        await fetchTemplates();
        
        // Reset form
        resetNewTemplateForm();
        
        alert('Template created successfully!');
      } else {
        const error = await response.json();
        console.error('Error creating template:', error);
        alert(`Error creating template: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error creating template:', error);
      alert('Error creating template. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Reset helper that also clears the native file input value and preview
  const resetNewTemplateForm = () => {
    setNewTemplate({ title: '', description: '', templateCode: '', templateFile: null, placeholders: [] });
    if (fileInputRef.current) {
      try { fileInputRef.current.value = ''; } catch (err) { /* ignore */ }
    }
    setTemplatePreviewUrl(null);
    setSelectedPlaceholder(null);
    
    // Reset Fabric.js canvas
    if (fabricCanvasRef.current) {
      fabricCanvasRef.current.dispose();
      fabricCanvasRef.current = null;
    }
    setSelectedFabricObject(null);
    setIsCanvasInitialized(false);
    setShowEditorModal(false); // Close the modal
  };

  // Close editor modal - cleanup handled by separate useEffect
  const closeEditorModal = () => {
    setShowEditorModal(false);
  };

  const handleGenerateCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    let selectedTemplate = templates.find(t => t.id === newCertificate.templateId);
    
    // Handle current template being created
    if (!selectedTemplate && newCertificate.templateId === 'current-template' && newTemplate.templateCode) {
      selectedTemplate = {
        id: 'current-template',
        title: newTemplate.title,
        description: newTemplate.description,
        templateCode: newTemplate.templateCode,
        placeholders: livePreviewPlaceholders.length > 0 ? livePreviewPlaceholders : newTemplate.placeholders, // Use live preview placeholders if modified
        templateImageUrl: templatePreviewUrl || undefined,
        createdAt: new Date().toISOString(),
        createdBy: 'Admin'
      } as CertificateTemplate;
    } else if (selectedTemplate && livePreviewPlaceholders.length > 0) {
      // Use live preview placeholders for existing templates if they were modified
      selectedTemplate = {
        ...selectedTemplate,
        placeholders: livePreviewPlaceholders
      };
    }
    
    if (!selectedTemplate) return;

    const recipientName = newCertificate.recipientName && newCertificate.recipientName.trim().length > 0
      ? newCertificate.recipientName.trim()
      : newCertificate.recipientEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    
    const certificateId = generateCertificateId(selectedTemplate.templateCode, newCertificate.recipientEmail);
    
    const certificateData = {
      id: certificateId,
      templateId: selectedTemplate.id,
      templateTitle: selectedTemplate.title,
      recipientName,
      recipientEmail: newCertificate.recipientEmail,
      position: newCertificate.position,
      tenure: newCertificate.tenure,
      issueDate: new Date().toISOString().split('T')[0],
      issuedBy: 'Namdapha House Council',
      status: 'valid',
      createdAt: new Date().toISOString(),
      // Store the final placeholder configuration used for this certificate
      finalPlaceholders: selectedTemplate.placeholders
    };

    setIsLoading(true);
    try {
      const response = await fetch('http://localhost:5050/api/certificates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(certificateData),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Certificate created successfully:', result);
        
        // Refresh certificates list from server
        await fetchCertificates();
        
        // Reset form
        setNewCertificate({
          templateId: '',
          recipientName: '',
          recipientEmail: '',
          position: '',
          tenure: ''
        });
        
        // Reset live preview state
        setLivePreviewPlaceholders([]);
        setSelectedLivePreviewPlaceholder(null);
        
        alert(`Certificate generated successfully! ID: ${certificateId}`);
      } else {
        const error = await response.json();
        console.error('Error creating certificate:', error);
        alert(`Error creating certificate: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error creating certificate:', error);
      alert('Error creating certificate. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCertificate = async () => {
    if (!verificationId.trim()) return;
    
    setIsLoading(true);
    try {
      const response = await fetch(`http://localhost:5050/api/certificates/${verificationId}`);
      if (response.ok) {
        const certificate = await response.json();
        setVerificationResult(certificate);
      } else if (response.status === 404) {
        setVerificationResult(null);
        alert('Certificate not found');
      } else {
        const error = await response.json();
        console.error('Error verifying certificate:', error);
        alert('Error verifying certificate');
      }
    } catch (error) {
      console.error('Error verifying certificate:', error);
      alert('Error verifying certificate. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateCertificateStatus = async (id: string, status: 'valid' | 'expired' | 'revoked') => {
    setIsLoading(true);
    try {
      const response = await fetch(`http://localhost:5050/api/certificates/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (response.ok) {
        console.log('Certificate status updated successfully');
        await fetchCertificates(); // Refresh certificates list
      } else {
        const error = await response.json();
        console.error('Error updating certificate status:', error);
        alert(`Error updating certificate: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error updating certificate status:', error);
      alert('Error updating certificate status. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteCertificate = async (id: string) => {
    if (!confirm('Are you sure you want to delete this certificate? This action cannot be undone.')) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(`http://localhost:5050/api/certificates/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        console.log('Certificate deleted successfully');
        await fetchCertificates();
        alert('Certificate deleted successfully!');
      } else {
        const error = await response.json();
        console.error('Error deleting certificate:', error);
        alert(`Error deleting certificate: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error deleting certificate:', error);
      alert('Error deleting certificate. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredCertificates = certificates.filter(cert =>
    (cert.recipientName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (cert.id || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (cert.templateTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (cert.position || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid': return 'bg-green-100 text-green-800 border-green-200';
      case 'expired': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'revoked': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Enter edit mode for a template
  const handleEditTemplate = (template: CertificateTemplate) => {
    setActiveTab('templates');
    setEditingTemplateId(template.id);
    setNewTemplate({
      title: template.title || '',
      description: template.description || '',
      templateCode: template.templateCode || '',
      templateFile: null,
      placeholders: template.placeholders || []
    });
    setTemplatePreviewUrl(template.templateImageUrl || null);
    // Scroll to form (small UX improvement)
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Cancel editing and reset form
  const cancelEdit = () => {
    setEditingTemplateId(null);
    resetNewTemplateForm();
  };

  // Save edited template (supports optional file replacement)
  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplateId) return;

    setIsLoading(true);
    try {
      const formData = new FormData();
      if (newTemplate.templateFile) formData.append('file', newTemplate.templateFile);
      formData.append('title', newTemplate.title);
      formData.append('description', newTemplate.description);
      formData.append('templateCode', newTemplate.templateCode);
      formData.append('placeholders', JSON.stringify(newTemplate.placeholders));
      formData.append('createdBy', 'Admin');

      const response = await fetch(`http://localhost:5050/api/templates/${editingTemplateId}`, {
        method: 'PATCH',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Template updated successfully:', result);
        await fetchTemplates();
        cancelEdit();
        alert('Template updated successfully!');
      } else {
        const error = await response.json();
        console.error('Error updating template:', error);
        alert(`Error updating template: ${error.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error updating template:', error);
      alert('Error updating template. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Preview modal
  const handlePreviewTemplate = (template: CertificateTemplate) => {
    setPreviewTemplate(template);
  };

  const closePreview = () => setPreviewTemplate(null);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <CustomSidebar collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} />

      <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'ml-24' : 'ml-72'} px-6 py-10`}> 
        <div className="max-w-6xl ml-6">
          <header className="mb-8 flex items-start justify-between gap-6">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900">Certificate Management</h1>
              <p className="text-sm text-gray-700 mt-1">Generate, manage and verify certificates for your organization.</p>
            </div>
          </header>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
            <div className={activeTab === 'manage' ? 'lg:col-span-4' : 'lg:col-span-3'}>
              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <nav className="inline-flex items-center rounded-lg bg-gray-50 p-1">
                      <button onClick={() => setActiveTab('templates')} className={`px-4 py-2 rounded-md text-sm font-semibold ${activeTab === 'templates' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'}`}>Templates</button>
                      <button onClick={() => setActiveTab('generate')} className={`px-4 py-2 rounded-md text-sm font-semibold ${activeTab === 'generate' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'}`}>Generate</button>
                      <button onClick={() => setActiveTab('manage')} className={`px-4 py-2 rounded-md text-sm font-semibold ${activeTab === 'manage' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'}`}>Manage</button>
                      <button onClick={() => setActiveTab('verify')} className={`px-4 py-2 rounded-md text-sm font-semibold ${activeTab === 'verify' ? 'bg-white shadow text-purple-600' : 'text-gray-600 hover:text-purple-600'}`}>Verify</button>
                    </nav>
                  </div>

                  <div className="hidden md:flex items-center gap-3">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="Search certificates..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors text-sm placeholder-gray-400 text-gray-700"
                      />
                      <svg className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none"><path stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                    </div>
                  </div>
                </div>

                <div>
                  <AnimatePresence mode="wait">
                    {activeTab === 'templates' && (
                      <motion.div key="templates" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-6">
                        <div className="flex items-center justify-between">
                          <h2 className="text-lg font-semibold text-gray-900">Certificate Templates</h2>
                          <span className="text-sm text-gray-600">{templates.length} template{templates.length !== 1 ? 's' : ''}</span>
                        </div>

                        {/* Create Template Form */}
                        <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
                          <h3 className="text-md font-semibold text-gray-900 mb-4">{editingTemplateId ? 'Edit' : 'Create'} New Template</h3>
                          <form onSubmit={handleCreateTemplate} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Template Title</label>
                                <input
                                  type="text"
                                  value={newTemplate.title}
                                  onChange={(e) => setNewTemplate({...newTemplate, title: e.target.value})}
                                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors text-sm"
                                  placeholder="e.g., Excellence Award Certificate"
                                  required
                                />
                              </div>
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Template Code</label>
                                <input
                                  type="text"
                                  value={newTemplate.templateCode}
                                  onChange={(e) => setNewTemplate({...newTemplate, templateCode: e.target.value.toUpperCase()})}
                                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors text-sm"
                                  placeholder="e.g., NH24C (will be prefix for cert IDs)"
                                  maxLength={8}
                                  required
                                />
                                <p className="text-xs text-gray-500 mt-1">Used as prefix for certificate IDs (max 8 chars)</p>
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Template Description</label>
                              <textarea
                                value={newTemplate.description}
                                onChange={(e) => setNewTemplate({...newTemplate, description: e.target.value})}
                                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors text-sm"
                                placeholder="Use {position} for position, {tenure} for tenure period"
                                rows={3}
                                required
                              />
                              <p className="text-xs text-gray-500 mt-1">Available placeholders: {'{'}position{'}'}, {'{'}tenure{'}'}</p>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Upload Template (Required)</label>
                              {/* Show upload area only when no template is uploaded */}
                              {!templatePreviewUrl ? (
                                <div
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    const file = e.dataTransfer?.files?.[0];
                                    if (!file) return;
                                    if (file.size > MAX_TEMPLATE_SIZE) {
                                      alert('File is too large. Maximum allowed size is 10MB.');
                                      return;
                                    }
                                    setNewTemplate({ ...newTemplate, templateFile: file });
                                  }}
                                  className="relative border-2 border-dashed border-gray-300 rounded-xl h-64 text-center hover:border-purple-400 transition-colors"
                                >
                                  <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".png,.jpg,.jpeg,.pdf"
                                    required
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      if (file.size > MAX_TEMPLATE_SIZE) {
                                        alert('File is too large. Maximum allowed size is 10MB.');
                                        return;
                                      }
                                      setNewTemplate({ ...newTemplate, templateFile: file });
                                    }}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                                  />

                                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
                                    <svg className="h-12 w-12 text-gray-400 mb-4" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                    <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                                    <p className="text-xs text-gray-500 mt-1">PNG, JPG, PDF up to 10MB</p>
                                  </div>
                                </div>
                              ) : (
                                /* Template Editor Button - Opens Full Screen Modal */
                                <div className="space-y-4">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <h4 className="text-sm font-medium text-gray-700">Certificate Designer</h4>
                                      <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded-full">Template uploaded</span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={resetNewTemplateForm}
                                      className="text-sm text-red-600 hover:text-red-800 font-medium"
                                    >
                                      Change Template
                                    </button>
                                  </div>

                                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-8 border border-blue-200 text-center">
                                    <div className="mb-4">
                                      <svg className="w-16 h-16 mx-auto text-blue-500 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                                        <circle cx="8.5" cy="8.5" r="1.5"/>
                                        <polyline points="21,15 16,10 5,21"/>
                                      </svg>
                                      <h4 className="text-lg font-semibold text-gray-900 mb-2">Template Uploaded Successfully</h4>
                                      <p className="text-sm text-gray-600 mb-6">Click the button below to open the full-screen certificate designer</p>
                                    </div>
                                    
                                    <button
                                      type="button"
                                      onClick={() => setShowEditorModal(true)}
                                      className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all"
                                    >
                                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                      </svg>
                                      Open Full-Screen Editor
                                    </button>
                                    
                                    <div className="mt-4 text-xs text-gray-500">
                                      Full-screen editor with all tools and controls
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            <div className="flex gap-3">
                              {editingTemplateId ? (
                                <button onClick={handleSaveTemplate} disabled={isLoading} className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed">
                                  {isLoading ? (
                                    <>
                                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                      </svg>
                                      Saving...
                                    </>
                                  ) : 'Save Template'}
                                </button>
                              ) : (
                                <button 
                                  type="submit" 
                                  disabled={isLoading}
                                  className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {isLoading ? (
                                    <>
                                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                      </svg>
                                      Creating...
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      Create Template
                                    </>
                                  )}
                                </button>
                              )}
                               <button type="button" onClick={resetNewTemplateForm} disabled={isLoading} className="px-6 py-3 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Reset</button>
                              {editingTemplateId && (
                                <button type="button" onClick={cancelEdit} className="px-6 py-3 rounded-xl border border-gray-200 text-sm hover:bg-gray-50">Cancel</button>
                              )}
                             </div>
                          </form>
                        </div>

                        {/* Templates List */}
                        <div className="space-y-4">
                          {templates.map((template) => (
                            <div key={template.id} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h4 className="font-semibold text-gray-900">{template.title}</h4>
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 mt-1">
                                    {template.templateCode}
                                  </span>
                                </div>
                              </div>
                              <p className="text-gray-700 text-sm mb-4">{template.description}</p>
                              <div className="flex items-center gap-3">
                                <button onClick={() => handleEditTemplate(template)} className="text-purple-600 hover:text-purple-800 text-sm font-medium">Edit</button>
                                <button 
                                  onClick={() => deleteTemplate(template.id)} 
                                  disabled={isLoading}
                                  className="text-red-600 hover:text-red-800 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  Delete
                                </button>
                                <button onClick={() => handlePreviewTemplate(template)} className="text-gray-600 hover:text-gray-800 text-sm font-medium">Preview</button>
                              </div>
                            </div>
                          ))}

                          {templates.length === 0 && (
                            <div className="text-center py-12 text-gray-500">
                              <svg className="mx-auto h-12 w-12 text-gray-300 mb-4" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                              <p>No templates created yet</p>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'generate' && (
                      <motion.div key="generate" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-6">
                        <h2 className="text-lg font-semibold text-gray-900">Generate Certificate</h2>
                        
                        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl p-6 border border-blue-100">
                          <form onSubmit={handleGenerateCertificate} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Select Template</label>
                                <Select
                                  value={newCertificate.templateId}
                                  onValueChange={(value: string) => setNewCertificate({ ...newCertificate, templateId: value })}
                                >
                                  <SelectTrigger className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:ring-0 focus:border-blue-500">
                                    <SelectValue placeholder="Choose a template" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {/* Show currently being created template if it exists */}
                                    {newTemplate.title && newTemplate.templateCode && templatePreviewUrl && (
                                      <SelectItem value="current-template">
                                        {newTemplate.title} ({newTemplate.templateCode}) - Current Draft
                                      </SelectItem>
                                    )}
                                    {templates.map((template) => (
                                      <SelectItem key={template.id} value={template.id}>
                                        {template.title} ({template.templateCode})
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Student Email</label>
                                <input
                                  type="email"
                                  value={newCertificate.recipientEmail}
                                  onChange={(e) => setNewCertificate({...newCertificate, recipientEmail: e.target.value})}
                                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-colors text-sm"
                                  placeholder="student@example.com"
                                  required
                                />
                              </div>

                              {/* Auto-generated Certificate ID */}
                              {newCertificate.templateId && newCertificate.recipientEmail && (
                                <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-2">Certificate ID (Auto-generated)</label>
                                  <input
                                    type="text"
                                    value={(() => {
                                      let template = templates.find(t => t.id === newCertificate.templateId);
                                      
                                      // Check for current template being created
                                      if (!template && newCertificate.templateId === 'current-template' && newTemplate.templateCode) {
                                        template = { templateCode: newTemplate.templateCode } as CertificateTemplate;
                                      }
                                      
                                      if (template && newCertificate.recipientEmail) {
                                        return generateCertificateId(template.templateCode, newCertificate.recipientEmail);
                                      }
                                      return '';
                                    })()}
                                    readOnly
                                    className="w-full px-4 py-3 border border-gray-200 rounded-xl bg-gray-50 text-sm font-mono text-purple-600 cursor-not-allowed"
                                    placeholder="Will be generated automatically"
                                  />
                                  <p className="text-xs text-gray-500 mt-1">Template code + first 5 characters of email</p>
                                </div>
                              )}

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Recipient Name (optional)</label>
                                <input
                                  type="text"
                                  value={newCertificate.recipientName}
                                  onChange={(e) => setNewCertificate({ ...newCertificate, recipientName: e.target.value })}
                                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-blue-500 focus:ring-0 transition-colors text-sm"
                                  placeholder="e.g., John Doe"
                                />
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Position</label>
                                <Select
                                  value={newCertificate.position}
                                  onValueChange={(value: string) => setNewCertificate({ ...newCertificate, position: value })}
                                >
                                  <SelectTrigger className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:ring-0 focus:border-blue-500">
                                    <SelectValue placeholder="Select position" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="Team Leader">Team Leader</SelectItem>
                                    <SelectItem value="Vice President">Vice President</SelectItem>
                                    <SelectItem value="Secretary">Secretary</SelectItem>
                                    <SelectItem value="Treasurer">Treasurer</SelectItem>
                                    <SelectItem value="Member">Member</SelectItem>
                                    <SelectItem value="Volunteer">Volunteer</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Tenure</label>
                                <Select
                                  value={newCertificate.tenure}
                                  onValueChange={(value: string) => setNewCertificate({ ...newCertificate, tenure: value })}
                                >
                                  <SelectTrigger className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:ring-0 focus:border-blue-500">
                                    <SelectValue placeholder="Select tenure" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="2024-2025">2024-2025</SelectItem>
                                    <SelectItem value="2023-2024">2023-2024</SelectItem>
                                    <SelectItem value="2022-2023">2022-2023</SelectItem>
                                    <SelectItem value="Summer 2024">Summer 2024</SelectItem>
                                    <SelectItem value="Winter 2024">Winter 2024</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>

                            <div className="flex gap-3">
                              <button 
                                type="submit" 
                                disabled={isLoading}
                                className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-cyan-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                {isLoading ? (
                                  <>
                                    <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Generating...
                                  </>
                                ) : (
                                  <>
                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                    Generate Certificate
                                  </>
                                )}
                              </button>
                              
                              {/* PDF Preview Download Button */}
                              {newCertificate.templateId && newCertificate.recipientEmail && (
                                <button 
                                  type="button"
                                  onClick={generatePDFFromLivePreview}
                                  disabled={generatingPDF === 'live-preview'}
                                  className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {generatingPDF === 'live-preview' ? (
                                    <>
                                      <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                      </svg>
                                      Generating PDF...
                                    </>
                                  ) : (
                                    <>
                                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                      Download PDF
                                    </>
                                  )}
                                </button>
                              )}
                              
                              <button type="button" onClick={() => setNewCertificate({ templateId: '', recipientName: '', recipientEmail: '', position: '', tenure: '' })} disabled={isLoading} className="px-6 py-3 rounded-xl border border-gray-200 text-sm hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed">Reset</button>
                            </div>
                          </form>

                          {/* Interactive Live Preview Editor */}
                          {newCertificate.templateId && (
                            <div className="mt-6 bg-white rounded-xl border border-gray-200 overflow-hidden">
                              <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-cyan-50">
                                <h4 className="text-lg font-semibold text-gray-900">Interactive Certificate Editor</h4>
                                <p className="text-sm text-gray-600 mt-1">Edit your certificate live - click elements to customize, drag to reposition</p>
                              </div>
                              
                              {(() => {
                                // Get the template
                                let template = templates.find(t => t.id === newCertificate.templateId);
                                
                                if (!template && newTemplate.title && newTemplate.templateCode && newCertificate.templateId === 'current-template') {
                                  template = {
                                    id: 'current-template',
                                    title: newTemplate.title,
                                    description: newTemplate.description,
                                    templateCode: newTemplate.templateCode,
                                    templateFile: newTemplate.templateFile?.name,
                                    placeholders: newTemplate.placeholders,
                                    templateImageUrl: templatePreviewUrl || undefined,
                                    createdAt: new Date().toISOString(),
                                    createdBy: 'Admin'
                                  } as CertificateTemplate;
                                }
                                
                                if (template) {
                                  return (
                                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-6">
                                      {/* Interactive Certificate Canvas */}
                                      <div className="lg:col-span-3">
                                        <div className="relative bg-white rounded-lg shadow-lg border-2 border-gray-200 overflow-hidden">
                                          <div
                                            className="relative w-full aspect-[4/3]"
                                            onClick={(e) => {
                                              const rect = e.currentTarget.getBoundingClientRect();
                                              const x = ((e.clientX - rect.left) / rect.width) * 100;
                                              const y = ((e.clientY - rect.top) / rect.height) * 100;
                                              if (selectedLivePreviewPlaceholder) {
                                                updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { x, y });
                                              }
                                            }}
                                          >
                                            {/* Template Image Background */}
                                            {template.templateImageUrl ? (
                                              <img
                                                src={template.templateImageUrl}
                                                alt="Certificate Template"
                                                className="absolute inset-0 w-full h-full object-contain"
                                                draggable={false}
                                              />
                                            ) : templatePreviewUrl ? (
                                              <img
                                                src={templatePreviewUrl}
                                                alt="Certificate Template"
                                                className="absolute inset-0 w-full h-full object-contain"
                                                draggable={false}
                                              />
                                            ) : (
                                              <div className="absolute inset-0 bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center">
                                                <div className="text-center">
                                                  <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" viewBox="0 0 24 24" fill="none">
                                                    <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                  </svg>
                                                  <p className="text-gray-500 text-lg">Certificate Template</p>
                                                  <p className="text-gray-400 text-sm mt-2">{template.title}</p>
                                                </div>
                                              </div>
                                            )}
                                            
                                            {/* Interactive Placeholders */}
                                            {livePreviewPlaceholders.map((placeholder) => {
                                              const content = getLivePreviewContent(placeholder);
                                              
                                              return (
                                                <div
                                                  key={placeholder.id}
                                                  className={`absolute cursor-move transition-all duration-150 hover:ring-2 hover:ring-blue-400 hover:ring-opacity-50 ${
                                                    selectedLivePreviewPlaceholder?.id === placeholder.id
                                                      ? 'ring-2 ring-blue-500 ring-opacity-75'
                                                      : ''
                                                  }`}
                                                  style={{
                                                    left: `${placeholder.x}%`,
                                                    top: `${placeholder.y}%`,
                                                    transform: 'translate(-50%, -50%)',
                                                    fontSize: `${placeholder.fontSize * 0.8}px`,
                                                    color: placeholder.fontColor,
                                                    fontFamily: placeholder.fontFamily,
                                                    fontWeight: placeholder.fontWeight,
                                                    textAlign: placeholder.textAlign,
                                                    width: placeholder.type === 'qr' ? `${placeholder.width || 100}px` : 
                                                           placeholder.type === 'description' ? `${placeholder.width || 250}px` : 'auto',
                                                    height: placeholder.type === 'qr' ? `${placeholder.height || 100}px` : 
                                                            placeholder.type === 'description' ? `${placeholder.height || 40}px` : 'auto',
                                                    minWidth: placeholder.type === 'description' ? '100px' : 'auto',
                                                    minHeight: placeholder.type === 'description' ? '20px' : 'auto',
                                                    wordBreak: placeholder.type === 'description' ? 'break-word' : 'normal',
                                                    whiteSpace: placeholder.type === 'description' ? 'normal' : 'nowrap',
                                                    overflow: placeholder.type === 'description' ? 'hidden' : 'visible',
                                                    resize: 'none',
                                                    userSelect: 'none',
                                                  }}
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedLivePreviewPlaceholder(placeholder);
                                                  }}
                                                  onMouseDown={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setSelectedLivePreviewPlaceholder(placeholder);
                                                    
                                                    const canvas = e.currentTarget.parentElement;
                                                    const rect = canvas?.getBoundingClientRect();
                                                    if (!rect) return;
                                                    
                                                    const startX = e.clientX;
                                                    const startY = e.clientY;
                                                    const startPlaceholderX = placeholder.x;
                                                    const startPlaceholderY = placeholder.y;
                                                    
                                                    const handleMouseMove = (moveEvent: MouseEvent) => {
                                                      const deltaX = moveEvent.clientX - startX;
                                                      const deltaY = moveEvent.clientY - startY;
                                                      
                                                      const deltaXPercent = (deltaX / rect.width) * 100;
                                                      const deltaYPercent = (deltaY / rect.height) * 100;
                                                      
                                                      const newX = Math.max(0, Math.min(100, startPlaceholderX + deltaXPercent));
                                                      const newY = Math.max(0, Math.min(100, startPlaceholderY + deltaYPercent));
                                                      
                                                      updateLivePreviewPlaceholder(placeholder.id, { x: newX, y: newY });
                                                    };
                                                    
                                                    const handleMouseUp = () => {
                                                      document.removeEventListener('mousemove', handleMouseMove);
                                                      document.removeEventListener('mouseup', handleMouseUp);
                                                    };
                                                    
                                                    document.addEventListener('mousemove', handleMouseMove);
                                                    document.addEventListener('mouseup', handleMouseUp);
                                                  }}
                                                >
                                                  {placeholder.type === 'qr' ? (
                                                    <div className="w-full h-full flex items-center justify-center border-2 border-dashed border-gray-400 text-gray-600 bg-transparent">
                                                      <span className="text-xs font-medium">QR</span>
                                                    </div>
                                                  ) : (
                                                    <div 
                                                      className="w-full h-full flex items-center text-transparent bg-transparent"
                                                      style={{
                                                        color: placeholder.fontColor,
                                                        justifyContent: placeholder.textAlign === 'center' ? 'center' : 
                                                                       placeholder.textAlign === 'right' ? 'flex-end' : 'flex-start',
                                                        alignItems: placeholder.type === 'description' ? 'flex-start' : 'center',
                                                        paddingTop: placeholder.type === 'description' ? '4px' : '0',
                                                      }}
                                                    >
                                                      <span className="leading-tight">
                                                        {content}
                                                      </span>
                                                    </div>
                                                  )}
                                                  
                                                  {/* Resize handles for selected placeholder */}
                                                  {selectedLivePreviewPlaceholder?.id === placeholder.id && (placeholder.type === 'description' || placeholder.type === 'qr') && (
                                                    <>
                                                      {/* Bottom-right resize handle */}
                                                      <div
                                                        className="absolute -bottom-1 -right-1 w-3 h-3 bg-blue-500 rounded-full cursor-se-resize shadow-sm"
                                                        onMouseDown={(e) => {
                                                          e.preventDefault();
                                                          e.stopPropagation();
                                                          
                                                          const startX = e.clientX;
                                                          const startY = e.clientY;
                                                          const startWidth = placeholder.width || (placeholder.type === 'description' ? 250 : 100);
                                                          const startHeight = placeholder.height || (placeholder.type === 'description' ? 40 : 100);
                                                          
                                                          const handleMouseMove = (moveEvent: MouseEvent) => {
                                                            const deltaX = moveEvent.clientX - startX;
                                                            const deltaY = moveEvent.clientY - startY;
                                                            
                                                            const newWidth = Math.max(50, startWidth + deltaX);
                                                            const newHeight = Math.max(20, startHeight + deltaY);
                                                            
                                                            updateLivePreviewPlaceholder(placeholder.id, { 
                                                              width: newWidth, 
                                                              height: newHeight 
                                                            });
                                                          };
                                                          
                                                          const handleMouseUp = () => {
                                                            document.removeEventListener('mousemove', handleMouseMove);
                                                            document.removeEventListener('mouseup', handleMouseUp);
                                                          };
                                                          
                                                          document.addEventListener('mousemove', handleMouseMove);
                                                          document.addEventListener('mouseup', handleMouseUp);
                                                        }}
                                                      />
                                                    </>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>

                                      {/* Live Preview Controls Panel */}
                                      <div className="lg:col-span-1 space-y-4">
                                        {/* Add Elements */}
                                        <div className="bg-white rounded-lg p-4 shadow-sm border">
                                          <h5 className="text-sm font-semibold text-gray-900 mb-3">Add Elements</h5>
                                          <div className="grid grid-cols-1 gap-2">
                                            {(['name', 'description', 'position', 'tenure', 'certificateId', 'qr'] as const).map((type) => (
                                              <button
                                                key={type}
                                                type="button"
                                                onClick={() => addLivePreviewPlaceholder(type)}
                                                className="text-xs px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-left"
                                              >
                                                + {type === 'certificateId' ? 'Cert ID' : type.toUpperCase()}
                                              </button>
                                            ))}
                                          </div>
                                        </div>

                                        {/* Selected Element Settings */}
                                        {selectedLivePreviewPlaceholder && (
                                          <div className="bg-white rounded-lg p-4 shadow-sm border">
                                            <div className="flex items-center justify-between mb-3">
                                              <h5 className="text-sm font-semibold text-gray-900">
                                                Edit {selectedLivePreviewPlaceholder.type.toUpperCase()}
                                              </h5>
                                              <button
                                                type="button"
                                                onClick={() => deleteLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id)}
                                                className="text-red-600 hover:text-red-800 text-xs"
                                              >
                                                Delete
                                              </button>
                                            </div>

                                            <div className="space-y-3">
                                              {selectedLivePreviewPlaceholder.type !== 'qr' && (
                                                <>
                                                  <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">Font Size</label>
                                                    <input
                                                      type="range"
                                                      min="8"
                                                      max="48"
                                                      value={selectedLivePreviewPlaceholder.fontSize}
                                                      onChange={(e) => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { fontSize: parseInt(e.target.value) })}
                                                      className="w-full"
                                                    />
                                                    <span className="text-xs text-gray-500">{selectedLivePreviewPlaceholder.fontSize}px</span>
                                                  </div>

                                                  <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">Font Color</label>
                                                    <input
                                                      type="color"
                                                      value={selectedLivePreviewPlaceholder.fontColor}
                                                      onChange={(e) => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { fontColor: e.target.value })}
                                                      className="w-full h-8 rounded border"
                                                    />
                                                  </div>

                                                  <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">Font Family</label>
                                                    <select
                                                      value={selectedLivePreviewPlaceholder.fontFamily}
                                                      onChange={(e) => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { fontFamily: e.target.value })}
                                                      className="w-full px-2 py-1 text-xs border border-gray-300 rounded max-h-32 overflow-y-auto"
                                                    >
                                                      {fontFamilies.map(font => (
                                                        <option key={font} value={font} style={{fontFamily: font}}>
                                                          {font}
                                                        </option>
                                                      ))}
                                                    </select>
                                                  </div>

                                                  <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">Font Weight</label>
                                                    <select
                                                      value={selectedLivePreviewPlaceholder.fontWeight}
                                                      onChange={(e) => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { fontWeight: e.target.value as 'normal' | 'bold' })}
                                                      className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                                                    >
                                                      <option value="normal">Normal</option>
                                                      <option value="bold">Bold</option>
                                                    </select>
                                                  </div>

                                                  <div>
                                                    <label className="block text-xs font-medium text-gray-700 mb-1">Text Align</label>
                                                    <div className="flex gap-1">
                                                      {['left', 'center', 'right'].map(align => (
                                                        <button
                                                          key={align}
                                                          type="button"
                                                          onClick={() => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { textAlign: align as 'left' | 'center' | 'right' })}
                                                          className={`flex-1 px-2 py-1 text-xs rounded border ${
                                                            selectedLivePreviewPlaceholder.textAlign === align 
                                                              ? 'bg-blue-500 text-white border-blue-500' 
                                                              : 'bg-white border-gray-300 hover:bg-gray-50'
                                                          }`}
                                                        >
                                                          {align.charAt(0).toUpperCase() + align.slice(1)}
                                                        </button>
                                                      ))}
                                                    </div>
                                                  </div>
                                                </>
                                              )}

                                              {selectedLivePreviewPlaceholder.type === 'qr' && (
                                                <div>
                                                  <label className="block text-xs font-medium text-gray-700 mb-1">QR Code Size</label>
                                                  <input
                                                    type="range"
                                                    min="50"
                                                    max="200"
                                                    value={selectedLivePreviewPlaceholder.width || 100}
                                                    onChange={(e) => {
                                                      const size = parseInt(e.target.value);
                                                      updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { width: size, height: size });
                                                    }}
                                                    className="w-full"
                                                  />
                                                  <span className="text-xs text-gray-500">{selectedLivePreviewPlaceholder.width || 100}px</span>
                                                </div>
                                              )}

                                              <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                  <label className="block text-xs font-medium text-gray-700 mb-1">X Position</label>
                                                  <input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    value={Math.round(selectedLivePreviewPlaceholder.x)}
                                                    onChange={(e) => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { x: parseInt(e.target.value) })}
                                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                                                  />
                                                </div>
                                                <div>
                                                  <label className="block text-xs font-medium text-gray-700 mb-1">Y Position</label>
                                                  <input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    value={Math.round(selectedLivePreviewPlaceholder.y)}
                                                    onChange={(e) => updateLivePreviewPlaceholder(selectedLivePreviewPlaceholder.id, { y: parseInt(e.target.value) })}
                                                    className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        )}

                                        {/* Preview Info */}
                                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                                          <h5 className="text-xs font-semibold text-blue-900 mb-2">Live Editor</h5>
                                          <ul className="text-xs text-blue-700 space-y-1">
                                            <li>• <strong>Click</strong> elements to select</li>
                                            <li>• <strong>Drag</strong> to reposition</li>
                                            <li>• <strong>Resize</strong> by dragging corners</li>
                                            <li>• <strong>Real-time</strong> data preview</li>
                                            <li>• <strong>Download PDF</strong> matches exactly</li>
                                            <li>• This is your final certificate design</li>
                                          </ul>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }
                                return (
                                  <div className="p-6 text-center text-gray-500">
                                    <p>Please select a template to start editing</p>
                                  </div>
                                );
                              })()}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'manage' && (
                      <motion.div key="manage" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h2 className="text-lg font-semibold text-gray-900">Manage Certificates</h2>
                          <span className="text-sm text-gray-600">{certificates.length} certificate{certificates.length !== 1 ? 's' : ''}</span>
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-gray-100">
                          <table className="w-full table-auto bg-white">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Certificate ID</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Template</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Recipient</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Issue Date</th>
                                <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {filteredCertificates.map((certificate) => (
                                <tr key={certificate.id || Math.random().toString()} className="hover:bg-gray-50">
                                  <td className="px-4 py-3 align-top"><span className="font-mono text-sm font-bold text-purple-600">{certificate.id || 'N/A'}</span></td>
                                  <td className="px-4 py-3 align-top">
                                    <div className="font-medium text-gray-900">{certificate.templateTitle || 'N/A'}</div>
                                    <div className="text-xs text-gray-500">ID: {certificate.templateId || 'N/A'}</div>
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <div className="font-semibold text-gray-900">{certificate.recipientName || 'N/A'}</div>
                                    <div className="text-sm text-gray-700">{certificate.recipientEmail || 'N/A'}</div>
                                  </td>
                                  <td className="px-4 py-3 align-top">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(certificate.status || 'unknown')}`}>{certificate.status || 'unknown'}</span>
                                  </td>
                                  <td className="px-4 py-3 align-top text-sm text-gray-900">{certificate.issueDate ? new Date(certificate.issueDate).toLocaleDateString() : 'N/A'}</td>
                                  <td className="px-4 py-3 align-top">
                                    <div className="flex items-center gap-2">
                                      <button 
                                        onClick={() => {
                                          // Create a preview template with the final placeholder configuration
                                          const template = templates.find(t => t.id === certificate.templateId);
                                          if (template) {
                                            const previewTemplate: CertificateTemplate = {
                                              ...template,
                                              placeholders: certificate.finalPlaceholders || template.placeholders,
                                              // Add certificate data for preview
                                              certificateData: {
                                                recipientName: certificate.recipientName,
                                                position: certificate.position,
                                                tenure: certificate.tenure,
                                                certificateId: certificate.id,
                                                description: template.description
                                                  .replace(/{position}/g, certificate.position)
                                                  .replace(/{tenure}/g, certificate.tenure)
                                              }
                                            } as any;
                                            setPreviewTemplate(previewTemplate);
                                          }
                                        }}
                                        className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-purple-50 text-purple-600 hover:bg-purple-100 hover:text-purple-700 transition-colors"
                                        title="View certificate"
                                      >
                                        <Eye size={14} />
                                      </button>
                                      <button 
                                        onClick={() => downloadCertificatePdf(certificate)}
                                        disabled={isGeneratingPdf === certificate.id}
                                        className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                        title={isGeneratingPdf === certificate.id ? 'Generating PDF...' : 'Download certificate'}
                                      >
                                        <Download size={14} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))}

                              {filteredCertificates.length === 0 && (
                                <tr>
                                  <td colSpan={6} className="text-center py-8 text-gray-600">No certificates found.</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </motion.div>
                    )}

                    {activeTab === 'verify' && (
                      <motion.div key="verify" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="space-y-4">
                        <h2 className="text-lg font-semibold text-gray-900">Verify Certificate</h2>

                        <div className="flex gap-3">
                          <input
                            type="text"
                            placeholder="Enter certificate ID"
                            value={verificationId}
                            onChange={(e) => setVerificationId(e.target.value)}
                            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:border-purple-500 focus:ring-0 transition-colors text-sm placeholder-gray-400 text-gray-700"
                          />
                          <button 
                            onClick={handleVerifyCertificate} 
                            disabled={isLoading}
                            className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isLoading ? (
                              <>
                                <svg className="w-4 h-4 animate-spin inline mr-2" viewBox="00 24" fill="none">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Verifying...
                              </>
                            ) : (
                              'Verify'
                            )}
                          </button>
                        </div>

                        {verificationResult && (
                          <div className="bg-white rounded-2xl shadow p-5 border border-gray-100">
                            <div className="flex items-center mb-3">
                              <svg className="w-7 h-7 text-green-500 mr-3" viewBox="0 0 24 24" fill="none"><path stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4"/></svg>
                              <h3 className="text-lg font-semibold text-gray-900">Certificate Found</h3>
                            </div>

                            <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700">
                              <div>
                                <div className="text-xs text-gray-500">Certificate ID</div>
                                <div className="font-mono font-bold text-purple-700">{verificationResult.id}</div>

                                <div className="mt-3 text-xs text-gray-500">Template</div>
                                <div className="font-medium">{verificationResult.templateTitle}</div>

                                <div className="mt-3 text-xs text-gray-500">Recipient</div>
                                <div className="font-medium">{verificationResult.recipientName}</div>

                                <div className="mt-3 text-xs text-gray-500">Position</div>
                                <div className="font-medium">{verificationResult.position}</div>
                              </div>

                              <div>
                                <div className="text-xs text-gray-500">Status</div>
                                <div className={`ml-0 mt-1 inline-block px-2 py-1 rounded text-xs font-semibold ${getStatusColor(verificationResult.status)}`}>{verificationResult.status}</div>

                                <div className="mt-3 text-xs text-gray-500">Tenure</div>
                                <div className="font-medium">{verificationResult.tenure}</div>

                                <div className="mt-3 text-xs text-gray-500">Issue Date</div>
                                <div className="font-medium">{new Date(verificationResult.issueDate).toLocaleDateString()}</div>

                                <div className="mt-3 text-xs text-gray-500">Issued By</div>
                                <div className="font-medium">{verificationResult.issuedBy}</div>
                              </div>
                            </div>

                            {/* Certificate Description Preview */}
                            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                              <div className="text-xs text-gray-500 mb-2">Certificate Description</div>
                              {(() => {
                                const template = templates.find(t => t.id === verificationResult.templateId);
                                if (template) {
                                  // Process the template description by replacing position and tenure placeholders
                                  const description = template.description
                                    .replace(/{position}/g, verificationResult.position || '')
                                    .replace(/{tenure}/g, verificationResult.tenure || '');
                                  return <p className="text-sm text-gray-700">{description}</p>;
                                }
                                return <p className="text-sm text-gray-500">Template not found</p>;
                              })()}
                            </div>
                          </div>
                        )}

                        {verificationId && !verificationResult && verificationId.length > 0 && (
                          <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                            <div className="flex items-center gap-3 text-red-700">Certificate not found</div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <aside className={`lg:col-span-1 lg:max-w-xs ${activeTab === 'manage' ? 'lg:hidden' : ''}`}>
              <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-6 space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Quick Stats</h3>
                  <p className="text-xs text-gray-600 mt-1">Overview of templates and certificates</p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <div className="p-3 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-100">
                    <div className="text-xs text-purple-600">Total Templates</div>
                    <div className="text-xl font-bold text-purple-800">{templates.length}</div>
                  </div>

                  <div className="p-3 rounded-lg bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-100">
                    <div className="text-xs text-blue-600">Total Certificates</div>
                    <div className="text-xl font-bold text-blue-800">{certificates.length}</div>
                  </div>

                  <div className="p-3 rounded-lg bg-green-50 border border-green-100">
                    <div className="text-xs text-green-600">Valid Certificates</div>
                    <div className="text-xl font-bold text-green-800">{certificates.filter(c => c.status === 'valid').length}</div>
                  </div>

                  <div className="p-3 rounded-lg bg-red-50 border border-red-100">
                    <div className="text-xs text-red-600">Revoked Certificates</div>
                    <div className="text-xl font-bold text-red-800">{certificates.filter(c => c.status === 'revoked').length}</div>
                  </div>

                  <div className="p-3 rounded-lg bg-orange-50 border border-orange-100">
                    <div className="text-xs text-orange-600">This Month</div>
                    <div className="text-xl font-bold text-orange-800">{certificates.filter(c => new Date(c.createdAt).getMonth() === new Date().getMonth()).length}</div>
                  </div>
                </div>
              </div>

              <div className="mt-6 bg-white rounded-2xl shadow-md border border-gray-100 p-4">
                <h4 className="text-sm font-semibold text-gray-900">Certificate Workflow</h4>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center text-xs text-gray-600">
                    <div className="w-6 h-6 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center mr-2 font-semibold">1</div>
                    Create templates with placeholders
                  </div>
                  <div className="flex items-center text-xs text-gray-600">
                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-2 font-semibold">2</div>
                    Generate certificates using templates
                  </div>
                  <div className="flex items-center text-xs text-gray-600">
                    <div className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center mr-2 font-semibold">3</div>
                    Manage and verify certificates
                  </div>
                </div>
              </div>

              {activeTab === 'templates' && (
                <div className="mt-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl shadow-md border border-purple-100 p-4">
                  <h4 className="text-sm font-semibold text-purple-900">Template Customization</h4>
                  <div className="mt-2 space-y-1 text-xs text-purple-700">
                    <p>• Upload template image first</p>
                    <p>• Set template code (used as certificate ID prefix)</p>
                    <p>• Use "Show Editor" to customize placeholders</p>
                    <p>• {'{'}description{'}'} shows template description with {'{'}position{'}'} and {'{'}tenure{'}'}</p>
                    <p>• Add {'{'}name{'}'}, {'{'}certificateId{'}'}, QR code elements</p>
                    <p>• Click elements to modify font, size, color</p>
                    <p>• Click on template canvas to position elements</p>
                  </div>
                </div>
              )}

              {activeTab === 'generate' && (
                <div className="mt-6 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl shadow-md border border-blue-100 p-4">
                  <h4 className="text-sm font-semibold text-blue-900">Interactive Editor</h4>
                  <div className="mt-2 space-y-1 text-xs text-blue-700">
                    <p>• Live preview with real recipient data</p>
                    <p>• Click and drag elements to customize</p>
                    <p>• 28+ professional font families</p>
                    <p>• Resize elements by dragging corners</p>
                    <p>• Real-time color and styling changes</p>
                    <p>• Download PDF maintains exact precision</p>
                    <p>• Final design is saved with certificate</p>
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>

      {/* Preview Modal (simple) */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={closePreview}>
          <div className="bg-white rounded-xl overflow-hidden max-w-4xl w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                {(previewTemplate as any).certificateData ? 'Final Certificate' : 'Template Preview'}: {previewTemplate.title}
              </h3>
              <button onClick={closePreview} className="text-sm text-gray-600 hover:text-gray-800">Close</button>
            </div>
            <div className="p-6 bg-gray-50 flex items-center justify-center">
              {previewTemplate.templateImageUrl ? (
                // Use EXACT same positioning system as the template editor
                <div className="relative bg-white border-2 border-gray-200 rounded-lg overflow-hidden shadow-lg max-w-4xl w-full aspect-[4/3]">
                  <img
                    src={previewTemplate.templateImageUrl}
                    alt={previewTemplate.title}
                    className="absolute inset-0 w-full h-full object-contain"
                    onError={() => console.error('Preview image failed to load', previewTemplate.templateImageUrl)}
                  />

                  {/* Overlay placeholders using EXACT same positioning as editor */}
                  {previewTemplate.placeholders && previewTemplate.placeholders.length > 0 && 
                    previewTemplate.placeholders.map((ph) => {
                      // Use same content generation logic as the editor
                      const getPreviewContent = (placeholder: any) => {
                        // If this is a certificate preview (has certificateData), use real data
                        if ((previewTemplate as any).certificateData) {
                          const certData = (previewTemplate as any).certificateData;
                          switch (placeholder.type) {
                            case 'name':
                              return certData.recipientName;
                            case 'description':
                              return certData.description;
                            case 'position':
                              return certData.position;
                            case 'tenure':
                              return certData.tenure;
                            case 'certificateId':
                              return certData.certificateId;
                            case 'qr':
                              return 'QR';
                            default:
                              return `{${placeholder.type}}`;
                          }
                        }
                        
                        // Otherwise use placeholder text
                        switch (placeholder.type) {
                          case 'name':
                            return '{name}';
                          case 'description':
                            return previewTemplate.description || '{description}';
                          case 'position':
                            return '{position}';
                          case 'tenure':
                            return '{tenure}';
                          case 'certificateId':
                            return '{certificateId}';
                          case 'qr':
                            return 'QR';
                          default:
                            return `{${placeholder.type}}`;
                        }
                      };

                      return (
                        <div
                          key={ph.id}
                          className="absolute cursor-move transition-all duration-150"
                          style={{
                            left: `${ph.x}%`,
                            top: `${ph.y}%`,
                            transform: 'translate(-50%, -50%)',
                            fontSize: `${ph.fontSize * 0.8}px`, // EXACT same scaling as editor
                            color: ph.fontColor,
                            fontFamily: ph.fontFamily,
                            fontWeight: ph.fontWeight,
                            textAlign: ph.textAlign,
                            width: ph.type === 'qr' ? `${ph.width || 100}px` : 
                                   ph.type === 'description' ? `${ph.width || 250}px` : 'auto',
                            height: ph.type === 'qr' ? `${ph.height || 100}px` : 
                                    ph.type === 'description' ? `${ph.height || 40}px` : 'auto',
                            minWidth: ph.type === 'description' ? '100px' : 'auto',
                            minHeight: ph.type === 'description' ? '20px' : 'auto',
                            wordBreak: ph.type === 'description' ? 'break-word' : 'normal',
                            whiteSpace: ph.type === 'description' ? 'normal' : 'nowrap',
                            overflow: ph.type === 'description' ? 'hidden' : 'visible',
                            resize: 'none',
                            userSelect: 'none',
                          }}
                        >
                          {ph.type === 'qr' ? (
                            <div className="w-full h-full flex items-center justify-center border-2 border-dashed border-gray-400 text-gray-600 bg-transparent">
                              <span className="text-xs font-medium">QR</span>
                            </div>
                          ) : (
                            <div 
                              className="w-full h-full flex items-center text-transparent bg-transparent"
                              style={{
                                color: ph.fontColor,
                                justifyContent: ph.textAlign === 'center' ? 'center' : 
                                               ph.textAlign === 'right' ? 'flex-end' : 'flex-start',
                                alignItems: ph.type === 'description' ? 'flex-start' : 'center',
                                paddingTop: ph.type === 'description' ? '4px' : '0',
                              }}
                            >
                              <span className="leading-tight">
                                {getPreviewContent(ph)}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  }
                </div>
              ) : (
                <div className="p-8 text-center text-gray-500">No template image available</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Certificate Editor Modal */}
      {showEditorModal && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={closeEditorModal} />
          
          {/* Modal Content */}
          <div className="relative w-full h-full flex flex-col bg-white">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Certificate Template Editor</h2>
                <p className="text-sm text-gray-600 mt-1">Full-screen design environment with all tools and controls</p>
              </div>
              <button
                onClick={closeEditorModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-6 h-6 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Debug Info */}
            <div className="px-6 py-2 bg-yellow-50 border-b text-sm text-gray-700">
              <div className="flex gap-6">
                <span>Template URL: {templatePreviewUrl ? 'Available' : 'None'}</span>
                <span>Canvas Initialized: {canvasRef.current ? 'Yes' : 'No'}</span>
                <span>Canvas Objects: {canvasRef.current ? (canvasRef.current as any)._objects?.length || 0 : 0}</span>
              </div>
            </div>

            {/* Editor Content */}
            <div className="flex-1 flex overflow-hidden">
              {/* Main Canvas Area */}
              <div className="flex-1 p-6 bg-gray-50 flex items-center justify-center">
                <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-4">
                  <canvas
                    ref={canvasRef}
                    className="border border-gray-300 rounded-lg shadow-sm"
                    style={{ 
                      display: 'block',
                      margin: '0 auto'
                    }}
                  />
                  <div className="mt-3 text-center text-xs text-gray-500">
                    Click and drag to move • Use corners to resize • Double-click text to edit
                  </div>
                </div>
              </div>

              {/* Controls Panel */}
              <div className="w-80 bg-white border-l border-gray-200 p-6 overflow-y-auto">
                <div className="space-y-6">
                  {/* Add Elements */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Add Elements</h3>
                    <div className="grid grid-cols-1 gap-3">
                      <button
                        type="button"
                        onClick={() => addFabricText('name')}
                        className="flex items-center gap-2 px-4 py-3 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 2L2 7v10c0 5.55 3.84 10 9 9 1.85 0 3.55-.57 5-1.5V7l-10-5z"/>
                        </svg>
                        Add Name Field
                      </button>
                      <button
                        type="button"
                        onClick={() => addFabricText('position')}
                        className="flex items-center gap-2 px-4 py-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21,15 16,10 5,21"/>
                        </svg>
                        Add Position Field
                      </button>
                      <button
                        type="button"
                        onClick={() => addFabricText('tenure')}
                        className="flex items-center gap-2 px-4 py-3 bg-yellow-50 text-yellow-700 rounded-lg hover:bg-yellow-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <circle cx="12" cy="12" r="10"/>
                          <polyline points="12,6 12,12 16,14"/>
                        </svg>
                        Add Tenure Field
                      </button>
                      <button
                        type="button"
                        onClick={() => addFabricText('certificateId')}
                        className="flex items-center gap-2 px-4 py-3 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                          <polyline points="14,2 14,8 20,8"/>
                          <line x1="16" y1="13" x2="8" y2="13"/>
                          <line x1="16" y1="17" x2="8" y2="17"/>
                          <polyline points="10,9 9,9 8,9"/>
                        </svg>
                        Add Certificate ID
                      </button>
                      <button
                        type="button"
                        onClick={() => addFabricText('description')}
                        className="flex items-center gap-2 px-4 py-3 bg-pink-50 text-pink-700 rounded-lg hover:bg-pink-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                          <polyline points="14,2 14,8 20,8"/>
                          <line x1="16" y1="13" x2="8" y2="13"/>
                          <line x1="16" y1="17" x2="8" y2="17"/>
                        </svg>
                        Add Description
                      </button>
                      <button
                        type="button"
                        onClick={addFabricQRPlaceholder}
                        className="flex items-center gap-2 px-4 py-3 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="5" height="5"/>
                          <rect x="16" y="3" width="5" height="5"/>
                          <rect x="3" y="16" width="5" height="5"/>
                          <path d="M21 16h-3a2 2 0 0 0-2 2v3"/>
                          <path d="M21 21v.01"/>
                          <path d="M12 7v3a2 2 0 0 1-2 2H7"/>
                          <path d="M3 12h.01"/>
                          <path d="M12 3h.01"/>
                          <path d="M12 16v.01"/>
                          <path d="M16 12h1"/>
                          <path d="M21 12v.01"/>
                          <path d="M12 21v-1"/>
                        </svg>
                        Add QR Code
                      </button>
                    </div>
                  </div>

                  {/* Text Styling (only show if text is selected) */}
                  {selectedFabricObject && selectedFabricObject.type === 'text' && (
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Text Styling</h3>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Font Size</label>
                          <input
                            type="number"
                            value={(selectedFabricObject as fabric.Text).fontSize || 24}
                            onChange={(e) => {
                              const textObj = selectedFabricObject as fabric.Text;
                              textObj.set('fontSize', parseInt(e.target.value));
                              fabricCanvasRef.current?.renderAll();
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            min="8"
                            max="72"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Font Family</label>
                          <select
                            value={(selectedFabricObject as fabric.Text).fontFamily || 'Arial'}
                            onChange={(e) => {
                              const textObj = selectedFabricObject as fabric.Text;
                              textObj.set('fontFamily', e.target.value);
                              fabricCanvasRef.current?.renderAll();
                            }}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          >
                            {fontFamilies.map(font => (
                              <option key={font} value={font}>{font}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">Text Color</label>
                          <input
                            type="color"
                            value={(selectedFabricObject as fabric.Text).fill as string || '#000000'}
                            onChange={(e) => {
                              const textObj = selectedFabricObject as fabric.Text;
                              textObj.set('fill', e.target.value);
                              fabricCanvasRef.current?.renderAll();
                            }}
                            className="w-full h-10 border border-gray-300 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Template Actions */}
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Template Actions</h3>
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={exportFabricTemplate}
                        className="w-full flex items-center gap-2 px-4 py-3 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                          <polyline points="7,10 12,15 17,10"/>
                          <line x1="12" y1="15" x2="12" y2="3"/>
                        </svg>
                        Export Template JSON
                      </button>
                      <button
                        type="button"
                        onClick={exportFabricAsPNG}
                        className="w-full flex items-center gap-2 px-4 py-3 bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 transition-colors"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21,15 16,10 5,21"/>
                        </svg>
                        Export as PNG
                      </button>
                      {selectedFabricObject && (
                        <button
                          type="button"
                          onClick={deleteFabricSelected}
                          className="w-full flex items-center gap-2 px-4 py-3 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3,6 5,6 21,6"/>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                            <line x1="10" y1="11" x2="10" y2="17"/>
                            <line x1="14" y1="11" x2="14" y2="17"/>
                          </svg>
                          Delete Selected
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tips */}
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <h4 className="text-sm font-semibold text-blue-900 mb-2">Editor Controls</h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>• <strong>Click</strong> elements to select them</li>
                      <li>• <strong>Drag</strong> to move objects around</li>
                      <li>• <strong>Use corners</strong> to resize elements</li>
                      <li>• <strong>Double-click</strong> text to edit content</li>
                      <li>• Background image is locked in place</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Template: <span className="font-medium">{newTemplate.title || 'Untitled Template'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={closeEditorModal}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    Close Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeEditorModal();
                      // Optionally trigger form submission or save
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all"
                  >
                    Save & Continue
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCertificates;