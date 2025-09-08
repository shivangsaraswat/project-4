import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as fabric from 'fabric';

interface PlaceholderData {
  name?: string;
  course?: string;
  date?: string;
  id?: string;
  qrcode?: string;
}

const CertificateEditor: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const templateFileRef = useRef<HTMLInputElement>(null);
  
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [placeholderData, setPlaceholderData] = useState<PlaceholderData>({
    name: 'John Doe',
    course: 'Advanced Web Development',
    date: '2025-09-03',
    id: 'CERT12345',
    qrcode: 'QR_CODE_DATA'
  });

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
      width: 1200,  // Increased width for landscape certificates
      height: 850,  // Increased height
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

    return () => {
      canvas.dispose();
    };
  }, []);

  // Add text with placeholder
  const addText = (placeholder: string) => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    const centerX = canvas.width! / 2;
    const centerY = canvas.height! / 2;

    const text = new fabric.Text(`{{${placeholder}}}`, {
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
      width: 100,
      height: 100,
      fill: '#f0f0f0',
      stroke: '#888888',
      strokeWidth: 2,
      strokeDashArray: [5, 5],
      selectable: true,
      hasControls: true
    });

    // Add text label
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
  };

  // Upload background image
  const uploadBackground = () => {
    fileInputRef.current?.click();
  };

  const handleBackgroundUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;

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

        // Scale and center the image
        img.scale(scale);
        
        const scaledWidth = imgWidth * scale;
        const scaledHeight = imgHeight * scale;
        
        img.set({
          left: (canvas.width! - scaledWidth) / 2,
          top: (canvas.height! - scaledHeight) / 2,
          selectable: false, // Lock background image
          evented: false,
          name: 'background'
        });

        // Clear canvas and add background
        canvas.clear();
        canvas.add(img);
        canvas.sendObjectToBack(img);
        canvas.renderAll();
      }).catch((error) => {
        console.error('Error loading image:', error);
        alert('Failed to load image. Please try a different file.');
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

  // Save template as JSON
  const saveTemplate = () => {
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

  // Load template from JSON
  const loadTemplate = () => {
    templateFileRef.current?.click();
  };

  const handleTemplateLoad = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !fabricCanvasRef.current) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        fabricCanvasRef.current?.loadFromJSON(json, () => {
          fabricCanvasRef.current?.renderAll();
        });
      } catch (error) {
        alert('Invalid template file');
        console.error('Error loading template:', error);
      }
    };
    reader.readAsText(file);
  };

  // Generate certificate with real data
  const generateCertificate = () => {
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

  // Export canvas as PNG
  const exportAsPNG = () => {
    if (!fabricCanvasRef.current) return;

    const dataURL = fabricCanvasRef.current.toDataURL({
      format: 'png',
      quality: 1,
      multiplier: 2
    });

    const link = document.createElement('a');
    link.href = dataURL;
    link.download = 'certificate-design.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Delete selected object
  const deleteSelected = () => {
    if (!fabricCanvasRef.current || !selectedObject) return;
    
    fabricCanvasRef.current.remove(selectedObject);
    fabricCanvasRef.current.renderAll();
    setSelectedObject(null);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-80 bg-white shadow-lg border-r border-gray-200 p-6 overflow-y-auto">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Certificate Editor</h2>
        
        {/* Main Actions */}
        <div className="space-y-3 mb-6">
          <button
            onClick={uploadBackground}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Upload Background
          </button>
          
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => addText('name')}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              Add Name
            </button>
            <button
              onClick={() => addText('course')}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              Add Course
            </button>
            <button
              onClick={() => addText('date')}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              Add Date
            </button>
            <button
              onClick={() => addText('id')}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
            >
              Add ID
            </button>
          </div>
          
          <button
            onClick={addQRPlaceholder}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Add QR Code
          </button>
        </div>

        {/* Text Styling (only show if text is selected) */}
        {selectedObject && selectedObject.type === 'text' && (
          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Text Styling</h3>
            
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Font Size</label>
                <input
                  type="number"
                  value={textStyles.fontSize}
                  onChange={(e) => updateTextStyles({ fontSize: parseInt(e.target.value) })}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                  min="8"
                  max="72"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Font Family</label>
                <select
                  value={textStyles.fontFamily}
                  onChange={(e) => updateTextStyles({ fontFamily: e.target.value })}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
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
              
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Alignment</label>
                <select
                  value={textStyles.textAlign}
                  onChange={(e) => updateTextStyles({ textAlign: e.target.value as any })}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Certificate Data for Generation */}
        <div className="bg-blue-50 p-4 rounded-lg mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Certificate Data</h3>
          <div className="space-y-2">
            {Object.entries(placeholderData).map(([key, value]) => (
              <div key={key}>
                <label className="block text-xs font-medium text-gray-600 mb-1 capitalize">{key}</label>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => setPlaceholderData({...placeholderData, [key]: e.target.value})}
                  className="w-full px-3 py-1 border border-gray-300 rounded text-sm"
                  placeholder={`Enter ${key}`}
                />
              </div>
            ))}
          </div>
          <button
            onClick={generateCertificate}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg mt-3 transition-colors"
          >
            Generate Certificate
          </button>
        </div>

        {/* Template Actions */}
        <div className="space-y-2 mb-6">
          <button
            onClick={saveTemplate}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Save Template
          </button>
          <button
            onClick={loadTemplate}
            className="w-full bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Load Template
          </button>
          <button
            onClick={exportAsPNG}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Export as PNG
          </button>
        </div>

        {/* Delete Action */}
        {selectedObject && (
          <button
            onClick={deleteSelected}
            className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors"
          >
            Delete Selected
          </button>
        )}
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 p-4 flex items-center justify-center bg-gray-100 min-h-screen">
        <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-none">
          <div className="mb-4">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Certificate Designer</h1>
            <p className="text-gray-600 text-sm">Design your certificate template using the tools on the left</p>
          </div>
          
          <div className="flex items-center justify-center border-2 border-gray-300 rounded-lg overflow-auto bg-gray-50 p-6">
            <canvas
              ref={canvasRef}
              className="border border-gray-300 rounded-lg shadow-lg bg-white"
              style={{ 
                display: 'block',
                maxWidth: 'none',
                maxHeight: 'none'
              }}
            />
          </div>
          
          <div className="mt-4 text-center text-sm text-gray-500">
            Canvas: 1200×850px • Click and drag to move objects • Use corner handles to resize • Double-click text to edit
          </div>
        </div>
      </div>

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleBackgroundUpload}
        className="hidden"
      />
      <input
        ref={templateFileRef}
        type="file"
        accept=".json"
        onChange={handleTemplateLoad}
        className="hidden"
      />
    </div>
  );
};

export default CertificateEditor;
