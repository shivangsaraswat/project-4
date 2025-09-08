import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as fabric from 'fabric';
import { TemplatePlaceholder } from '../../types';
import { extractPlaceholdersFromFabricJson } from '../../utils/placeholderUtils';

interface EnhancedCertificateEditorProps {
  onSave: (templateData: {
    title: string;
    description: string;
    templateCode: string;
    fabricJson: any;
    canvasSize: { width: number; height: number };
    placeholders: TemplatePlaceholder[];
    backgroundImage?: File;
  }) => void;
  onCancel: () => void;
  initialData?: {
    title?: string;
    description?: string;
    templateCode?: string;
    fabricJson?: any;
    canvasSize?: { width: number; height: number };
  };
}

const EnhancedCertificateEditor: React.FC<EnhancedCertificateEditorProps> = ({
  onSave,
  onCancel,
  initialData
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [templateInfo, setTemplateInfo] = useState({
    title: initialData?.title || '',
    description: initialData?.description || '',
    templateCode: initialData?.templateCode || ''
  });
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);
  const [detectedPlaceholders, setDetectedPlaceholders] = useState<TemplatePlaceholder[]>([]);

  // Text style states
  const [textStyles, setTextStyles] = useState({
    fontSize: 24,
    fontFamily: 'Arial',
    fill: '#000000',
    textAlign: 'left' as 'left' | 'center' | 'right'
  });

  const fontFamilies = ['Arial', 'Times New Roman', 'Helvetica', 'Georgia', 'Verdana', 'Comic Sans MS'];

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: 2000,
      height: 1414, // A4 landscape ratio
      backgroundColor: '#ffffff'
    });

    fabricCanvasRef.current = canvas;

    // Handle object selection
    canvas.on('selection:created', (e: any) => {
      setSelectedObject(e.selected?.[0] || null);
    });

    canvas.on('selection:updated', (e: any) => {
      setSelectedObject(e.selected?.[0] || null);
    });

    canvas.on('selection:cleared', () => {
      setSelectedObject(null);
    });

    // Update text styles when object is selected
    canvas.on('selection:created', (e: any) => {
      const obj = e.selected?.[0];
      if (obj && obj.type === 'text') {
        const textObj = obj as fabric.Text;
        setTextStyles({
          fontSize: textObj.fontSize || 24,
          fontFamily: textObj.fontFamily || 'Arial',
          fill: textObj.fill as string || '#000000',
          textAlign: (textObj.textAlign as 'left' | 'center' | 'right') || 'left'
        });
      }
    });

    // Detect placeholders when canvas changes
    canvas.on('object:added', detectPlaceholders);
    canvas.on('object:modified', detectPlaceholders);
    canvas.on('object:removed', detectPlaceholders);

    // Load initial data if provided
    if (initialData?.fabricJson) {
      canvas.loadFromJSON(initialData.fabricJson, () => {
        canvas.renderAll();
        detectPlaceholders();
      });
    }

    return () => {
      canvas.dispose();
    };
  }, []);

  // Detect placeholders in current canvas
  const detectPlaceholders = useCallback(() => {
    if (!fabricCanvasRef.current) return;

    const fabricJson = fabricCanvasRef.current.toJSON();
    const placeholders = extractPlaceholdersFromFabricJson(fabricJson);
    setDetectedPlaceholders(placeholders);
  }, []);

  // Add text with placeholder syntax
  const addPlaceholderText = (placeholderKey: string) => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    const centerX = canvas.width! / 2;
    const centerY = canvas.height! / 2;

    const text = new fabric.Text(`{${placeholderKey}}`, {
      left: centerX,
      top: centerY,
      fontSize: textStyles.fontSize,
      fontFamily: textStyles.fontFamily,
      fill: textStyles.fill,
      textAlign: textStyles.textAlign,
      selectable: true,
      editable: true,
      originX: 'center',
      originY: 'center'
    });

    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.renderAll();
  };

  // Add QR code placeholder
  const addQRPlaceholder = () => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    const centerX = canvas.width! / 2;
    const centerY = canvas.height! / 2;

    const qrRect = new fabric.Rect({
      width: 150,
      height: 150,
      fill: '#f8f9fa',
      stroke: '#6c757d',
      strokeWidth: 2,
      strokeDashArray: [8, 4],
      selectable: true,
      hasControls: true
    });

    const qrText = new fabric.Text('{qrcode}', {
      fontSize: 16,
      fontFamily: 'Arial',
      fill: '#6c757d',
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
  };

  // Upload background image
  const uploadBackground = () => {
    fileInputRef.current?.click();
  };

  const handleBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;

    setBackgroundFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      const imgUrl = e.target?.result as string;
      
      fabric.Image.fromURL(imgUrl).then((img: fabric.Image) => {
        if (!fabricCanvasRef.current) return;

        const canvas = fabricCanvasRef.current;
        const imgWidth = img.width || 1;
        const imgHeight = img.height || 1;
        
        // Calculate scale to fit image properly in canvas
        const scaleX = canvas.width! / imgWidth;
        const scaleY = canvas.height! / imgHeight;
        const scale = Math.min(scaleX, scaleY);

        img.scale(scale);
        
        const scaledWidth = imgWidth * scale;
        const scaledHeight = imgHeight * scale;
        
        img.set({
          left: (canvas.width! - scaledWidth) / 2,
          top: (canvas.height! - scaledHeight) / 2,
          selectable: false,
          evented: false,
          name: 'background'
        });

        // Remove existing background
        const existingBg = canvas.getObjects().find(obj => (obj as any).name === 'background');
        if (existingBg) {
          canvas.remove(existingBg);
        }

        canvas.add(img);
        canvas.sendObjectToBack(img);
        canvas.renderAll();
      });
    };
    reader.readAsDataURL(file);
  };

  // Update selected text object styles
  const updateTextStyles = useCallback((newStyles: Partial<typeof textStyles>) => {
    if (!fabricCanvasRef.current || !selectedObject || selectedObject.type !== 'text') return;

    const textObj = selectedObject as fabric.Text;
    const updatedStyles = { ...textStyles, ...newStyles };
    
    textObj.set(updatedStyles);
    fabricCanvasRef.current.renderAll();
    setTextStyles(updatedStyles);
  }, [selectedObject, textStyles]);

  // Delete selected object
  const deleteSelected = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    
    fabricCanvasRef.current.remove(selectedObject);
    fabricCanvasRef.current.renderAll();
    setSelectedObject(null);
  };

  // Save template
  const handleSave = () => {
    if (!fabricCanvasRef.current) return;

    if (!templateInfo.title.trim() || !templateInfo.templateCode.trim()) {
      alert('Please fill in template title and code');
      return;
    }

    const fabricJson = fabricCanvasRef.current.toJSON();
    const canvasSize = {
      width: fabricCanvasRef.current.width!,
      height: fabricCanvasRef.current.height!
    };

    onSave({
      title: templateInfo.title,
      description: templateInfo.description,
      templateCode: templateInfo.templateCode,
      fabricJson,
      canvasSize,
      placeholders: detectedPlaceholders,
      backgroundImage: backgroundFile || undefined
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full h-full max-w-7xl max-h-[95vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Create Certificate Template</h2>
            <p className="text-sm text-gray-600">Design and customize your certificate template with precision</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-orange-600 font-medium">Unsaved changes</span>
            <button
              onClick={handleSave}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium"
            >
              Create Template
            </button>
            <button
              onClick={onCancel}
              className="text-gray-600 hover:text-gray-800 p-2"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <div className="w-80 bg-gray-50 border-r p-4 overflow-y-auto">
            {/* Template Info */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Template Info</h3>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Template Title"
                  value={templateInfo.title}
                  onChange={(e) => setTemplateInfo({...templateInfo, title: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <input
                  type="text"
                  placeholder="Template Code (e.g., CERT-001)"
                  value={templateInfo.templateCode}
                  onChange={(e) => setTemplateInfo({...templateInfo, templateCode: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <textarea
                  placeholder="Description (optional)"
                  value={templateInfo.description}
                  onChange={(e) => setTemplateInfo({...templateInfo, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm h-20 resize-none"
                />
              </div>
            </div>

            {/* Add Elements */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Add:</h3>
              <div className="flex flex-wrap gap-2 mb-3">
                <button onClick={() => addPlaceholderText('name')} className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm hover:bg-green-200">📝 Name</button>
                <button onClick={() => addPlaceholderText('position')} className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm hover:bg-green-200">📝 Position</button>
                <button onClick={() => addPlaceholderText('tenure')} className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm hover:bg-green-200">📝 Tenure</button>
                <button onClick={() => addPlaceholderText('certificateId')} className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm hover:bg-green-200">🆔 ID</button>
                <button onClick={addQRPlaceholder} className="bg-purple-100 text-purple-700 px-3 py-1 rounded text-sm hover:bg-purple-200">📱 QR</button>
              </div>
              <button
                onClick={uploadBackground}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm"
              >
                🖼️ Add Background
              </button>
            </div>

            {/* Canvas Info */}
            <div className="mb-6 bg-white p-3 rounded-lg border">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Template Info</h3>
              <div className="text-xs text-gray-600 space-y-1">
                <div>Canvas: 2000 × 1414px</div>
                <div>Zoom: 40%</div>
                <div>Objects: {fabricCanvasRef.current?.getObjects().length || 0}</div>
                <div className="text-green-600">✓ Original: 2000 × 1414px</div>
                <div className="text-green-600">✓ Background: Custom uploaded</div>
              </div>
            </div>

            {/* Detected Placeholders */}
            {detectedPlaceholders.length > 0 && (
              <div className="mb-6 bg-blue-50 p-3 rounded-lg border border-blue-200">
                <h3 className="text-sm font-semibold text-blue-700 mb-2">Detected Placeholders</h3>
                <div className="space-y-1">
                  {detectedPlaceholders.map((placeholder, index) => (
                    <div key={index} className="text-xs text-blue-600 flex items-center gap-2">
                      <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                      <span>{placeholder.label} ({placeholder.key})</span>
                      {placeholder.type === 'qrcode' && <span className="text-purple-600">📱</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Text Styling */}
            {selectedObject && selectedObject.type === 'text' && (
              <div className="bg-white p-3 rounded-lg border">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">Text Styling</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Font Size</label>
                    <input
                      type="number"
                      value={textStyles.fontSize}
                      onChange={(e) => updateTextStyles({ fontSize: parseInt(e.target.value) })}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                      min="8" max="72"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Font Family</label>
                    <select
                      value={textStyles.fontFamily}
                      onChange={(e) => updateTextStyles({ fontFamily: e.target.value })}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    >
                      {fontFamilies.map(font => (
                        <option key={font} value={font}>{font}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Color</label>
                    <input
                      type="color"
                      value={textStyles.fill}
                      onChange={(e) => updateTextStyles({ fill: e.target.value })}
                      className="w-full h-8 border border-gray-300 rounded"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Delete Action */}
            {selectedObject && (
              <button
                onClick={deleteSelected}
                className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg mt-4"
              >
                Delete Selected
              </button>
            )}
          </div>

          {/* Canvas Area */}
          <div className="flex-1 bg-gray-100 p-4 overflow-auto">
            <div className="flex items-center justify-center h-full">
              <div className="bg-white rounded-lg shadow-lg p-4">
                <canvas
                  ref={canvasRef}
                  className="border border-gray-300 rounded"
                  style={{ 
                    transform: 'scale(0.4)',
                    transformOrigin: 'top left',
                    display: 'block'
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50">
          <div className="text-center text-sm text-gray-500">
            Drag & drop images to auto-resize canvas • Click and drag to move • Use corners to resize • Double-click text to edit
          </div>
        </div>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleBackgroundUpload}
          className="hidden"
        />
      </div>
    </div>
  );
};

export default EnhancedCertificateEditor;