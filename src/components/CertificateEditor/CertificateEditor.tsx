import { useRef, useState, useEffect } from 'react';
import { X, Save, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import FabricCanvas, { type FabricCanvasRef } from './FabricCanvas';
import EditorToolbar from './EditorToolbar';
import * as fabric from 'fabric';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import './slider.css';

interface CertificateEditorProps {
  isOpen: boolean;
  onClose: () => void;
  backgroundImage?: string;
  initialTemplate?: object;
  editingTemplate?: any;
  onSave: (templateData: {
    json: object;
    preview: string;
    canvasSize: { width: number; height: number };
    templateInfo: {
      title: string;
      description: string;
      templateCode: string;
    };
    backgroundFile?: File | null;
  }) => void;
  title?: string;
  initialTemplateInfo?: {
    title: string;
    description: string;
    templateCode: string;
  };
}

const CertificateEditor = ({
  isOpen,
  onClose,
  backgroundImage,
  initialTemplate,
  editingTemplate,
  onSave,
  title = 'Certificate Template Editor',
  initialTemplateInfo = { title: '', description: '', templateCode: '' }
}: CertificateEditorProps) => {
  const canvasRef = useRef<FabricCanvasRef>(null);
  const [selectedObject, setSelectedObject] = useState<fabric.Object | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 800, height: 600 });
  const [zoomLevel, setZoomLevel] = useState(0.5);
  const [originalImageSize, setOriginalImageSize] = useState<{ width: number; height: number } | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [currentBackgroundFile, setCurrentBackgroundFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  
  // Template info state for dialog
  const [dialogTemplateInfo, setDialogTemplateInfo] = useState({
    title: '',
    description: '',
    templateCode: ''
  });

  // Load initial template when editor opens
  useEffect(() => {
    if (isOpen) {
      setDialogTemplateInfo(initialTemplateInfo);
      setError(null);
      setHasUnsavedChanges(false);
      
      // Load template JSON if it exists
      if (initialTemplate) {
        setTimeout(() => {
          if (canvasRef.current?.canvas) {
            setIsLoading(true);
            console.log('Loading template:', initialTemplate);
            
            // Set canvas size first if available
            if (editingTemplate?.canvasSize) {
              canvasRef.current.setCanvasSize(
                editingTemplate.canvasSize.width || 800,
                editingTemplate.canvasSize.height || 600
              );
              setCanvasSize(editingTemplate.canvasSize);
            } else if (editingTemplate?.canvas_size) {
              canvasRef.current.setCanvasSize(
                editingTemplate.canvas_size.width || 800,
                editingTemplate.canvas_size.height || 600
              );
              setCanvasSize(editingTemplate.canvas_size);
            }
            
            // Try direct canvas loading first
            if (canvasRef.current.canvas) {
              canvasRef.current.canvas.loadFromJSON(initialTemplate, () => {
                // Force multiple renders to ensure everything shows up
                setTimeout(() => {
                  canvasRef.current!.canvas!.renderAll();
                  canvasRef.current!.canvas!.requestRenderAll();
                }, 50);
                
                setTimeout(() => {
                  canvasRef.current!.canvas!.renderAll();
                  canvasRef.current!.canvas!.requestRenderAll();
                }, 200);
                
                console.log('Template loaded successfully via direct canvas');
                setIsLoading(false);
              });
            }
          }
        }, 100); // Minimal delay for canvas initialization
      }
    }
  }, [isOpen, initialTemplate, initialTemplateInfo, editingTemplate]);

  // Handle background image changes from drag and drop
  const handleBackgroundImageChange = (file: File, imageDimensions?: { width: number; height: number }) => {
    setCurrentBackgroundFile(file);
    setHasUnsavedChanges(true);
    
    // Auto-resize canvas and set appropriate zoom
    if (imageDimensions) {
      setCanvasSize(imageDimensions);
      setOriginalImageSize(imageDimensions);
      
      // Calculate fit zoom based on available viewport
      const maxWidth = 800; // Fixed max canvas display width
      const maxHeight = 600; // Fixed max canvas display height
      
      const scaleX = maxWidth / imageDimensions.width;
      const scaleY = maxHeight / imageDimensions.height;
      const fitZoom = Math.min(scaleX, scaleY, 1); // Never zoom above 100%
      
      setZoomLevel(Math.max(0.2, fitZoom)); // Minimum 20% zoom
      canvasRef.current?.setCanvasSize(imageDimensions.width, imageDimensions.height);
    }
  };

  // Handle object modification to track unsaved changes
  const handleObjectModified = () => {
    setHasUnsavedChanges(true);
  };

  // Handle selection changes
  const handleSelectionChanged = (object: fabric.Object | null) => {
    setSelectedObject(object);
  };

  // Handle template export
  const handleTemplateExport = (json: object, png: string) => {
    try {
      const link = document.createElement('a');
      link.href = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(json, null, 2))}`;
      link.download = `${dialogTemplateInfo.templateCode || 'template'}.json`;
      link.click();
    } catch (error) {
      console.error('Error exporting template:', error);
      setError('Failed to export template');
    }
  };

  // Handle template import
  const handleTemplateImport = (json: object) => {
    setHasUnsavedChanges(true);
  };

  // Handle save button click - show dialog
  const handleSave = () => {
    if (!canvasRef.current) {
      setError('Canvas not available');
      return;
    }
    setShowSaveDialog(true);
  };

  // Handle actual save from dialog
  const handleConfirmSave = async () => {
    if (!canvasRef.current) {
      setError('Canvas not available');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const json = canvasRef.current.exportJSON();
      const preview = canvasRef.current.exportPNG();

      if (!json || !preview) {
        throw new Error('Failed to export template data');
      }

      // Extract placeholders before saving
      const placeholders = extractPlaceholders();
      
      await onSave({
        json,
        preview,
        canvasSize,
        templateInfo: dialogTemplateInfo,
        backgroundFile: currentBackgroundFile,
        placeholders
      });

      setHasUnsavedChanges(false);
      setShowSaveDialog(false);
      setIsLoading(false);
    } catch (error) {
      console.error('Error saving template:', error);
      setError('Failed to save template');
      setIsLoading(false);
    }
  };

  // Handle close with unsaved changes warning
  const handleClose = () => {
    if (hasUnsavedChanges) {
      toast('You have unsaved changes. Are you sure you want to close?', {
        action: {
          label: 'Close',
          onClick: () => onClose()
        },
        cancel: {
          label: 'Cancel',
          onClick: () => {}
        }
      });
      return;
    }
    onClose();
  };

  // Handle zoom changes
  const handleZoomChange = (newZoom: number) => {
    setZoomLevel(Math.max(0.1, Math.min(5, newZoom))); // Limit zoom between 10% and 500%
  };

  // Extract placeholders from canvas
  const extractPlaceholders = () => {
    if (!canvasRef.current?.canvas) return [];
    
    const objects = canvasRef.current.canvas.getObjects();
    const placeholders = new Set<string>();
    
    objects.forEach(obj => {
      if (obj.type === 'text') {
        const text = (obj as fabric.Text).text || '';
        const matches = text.match(/\{([^}]+)\}/g);
        if (matches) {
          matches.forEach(match => {
            const key = match.slice(1, -1);
            if (key.trim()) {
              placeholders.add(key.trim());
            }
          });
        }
      }
    });
    
    return Array.from(placeholders).map(key => ({
      key,
      type: key.toLowerCase().includes('qr') || key.toLowerCase().includes('code') ? 'qrcode' : 'text',
      label: key.charAt(0).toUpperCase() + key.slice(1),
      required: key !== 'tenure'
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black bg-opacity-50">
      <div className="absolute inset-0 flex flex-col bg-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-purple-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Design and customize your certificate template with precision
            </p>
          </div>
          <div className="flex items-center gap-3">
            {hasUnsavedChanges && (
              <span className="text-sm text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
                Unsaved changes
              </span>
            )}
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 text-sm"
            >
              <Save size={14} />
              {isLoading ? (editingTemplate ? 'Saving...' : 'Creating...') : (editingTemplate ? 'Save Template' : 'Create Template')}
            </button>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Close Editor"
            >
              <X size={20} className="text-gray-500" />
            </button>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-400 p-4">
            <div className="flex">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-auto text-red-400 hover:text-red-600"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <EditorToolbar
          canvasRef={canvasRef}
          selectedObject={selectedObject}
          onTemplateExport={handleTemplateExport}
          onTemplateImport={handleTemplateImport}
        />

        {/* Main Editor Area - Fixed Canva Layout */}
        <div className="flex-1 flex h-full overflow-hidden">
          {/* Canvas Area - Fixed Center */}
          <div className="flex-1 flex flex-col bg-gray-100 min-w-0">
            {/* Top Zoom Bar */}
            <div className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between flex-shrink-0">
              <div className="text-sm text-gray-600">
                Canvas: {canvasSize.width} × {canvasSize.height}px
              </div>
              
              {/* Zoom Controls */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleZoomChange(zoomLevel - 0.1)}
                  className="p-1 hover:bg-gray-100 rounded"
                  disabled={zoomLevel <= 0.1}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                    <line x1="8" y1="11" x2="14" y2="11"/>
                  </svg>
                </button>
                
                <input
                  type="range"
                  min="0.1"
                  max="3"
                  step="0.1"
                  value={zoomLevel}
                  onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                  className="w-24 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                />
                
                <span className="text-xs font-mono bg-gray-50 px-2 py-1 rounded min-w-[45px] text-center">
                  {Math.round(zoomLevel * 100)}%
                </span>
                
                <button
                  onClick={() => handleZoomChange(zoomLevel + 0.1)}
                  className="p-1 hover:bg-gray-100 rounded"
                  disabled={zoomLevel >= 3}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="11" cy="11" r="8"/>
                    <path d="M21 21l-4.35-4.35"/>
                    <line x1="11" y1="8" x2="11" y2="14"/>
                    <line x1="8" y1="11" x2="14" y2="11"/>
                  </svg>
                </button>
                
                <button
                  onClick={() => handleZoomChange(1)}
                  className="px-2 py-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded"
                >
                  Fit
                </button>
              </div>
            </div>
            
            {/* Canvas Viewport - Always Centered */}
            <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
              <div 
                className="bg-white shadow-lg border border-gray-300 rounded-lg"
                style={{ 
                  transform: `scale(${zoomLevel})`,
                  transformOrigin: 'center',
                  width: `${canvasSize.width}px`,
                  height: `${canvasSize.height}px`
                }}
              >
                <FabricCanvas
                  ref={canvasRef}
                  width={canvasSize.width}
                  height={canvasSize.height}
                  backgroundImage={backgroundImage}
                  onSelectionChanged={handleSelectionChanged}
                  onObjectModified={handleObjectModified}
                  onBackgroundImageChange={handleBackgroundImageChange}
                />
              </div>
            </div>
            
            {/* Bottom Status Bar */}
            <div className="bg-white border-t border-gray-200 px-4 py-2 text-xs text-gray-500 flex-shrink-0">
              Drag & drop images to auto-resize canvas • Click and drag to move • Use corners to resize • Double-click text to edit
            </div>
          </div>

          {/* Properties Panel */}
          <div className="w-80 bg-white border-l border-gray-200 p-6 overflow-y-auto">
            <div className="space-y-6">


              {/* Object Properties */}
              {selectedObject ? (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Object Properties
                  </h3>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Object Type
                      </label>
                      <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded">
                        {selectedObject.type}
                      </div>
                    </div>
                    
                    {selectedObject.type === 'text' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Text Content
                        </label>
                        <textarea
                          value={(selectedObject as fabric.Text).text || ''}
                          onChange={(e) => {
                            try {
                              (selectedObject as fabric.Text).set('text', e.target.value);
                              canvasRef.current?.canvas?.renderAll();
                              setHasUnsavedChanges(true);
                            } catch (error) {
                              console.error('Error updating text:', error);
                            }
                          }}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg resize-none"
                          rows={3}
                        />
                      </div>
                    )}

                    {/* Position */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Position
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          placeholder="X"
                          value={Math.round(selectedObject.left || 0)}
                          onChange={(e) => {
                            try {
                              const newValue = parseInt(e.target.value) || 0;
                              selectedObject.set('left', newValue);
                              selectedObject.setCoords();
                              canvasRef.current?.canvas?.renderAll();
                              setHasUnsavedChanges(true);
                            } catch (error) {
                              console.error('Error updating position:', error);
                            }
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Y"
                          value={Math.round(selectedObject.top || 0)}
                          onChange={(e) => {
                            try {
                              const newValue = parseInt(e.target.value) || 0;
                              selectedObject.set('top', newValue);
                              selectedObject.setCoords();
                              canvasRef.current?.canvas?.renderAll();
                              setHasUnsavedChanges(true);
                            } catch (error) {
                              console.error('Error updating position:', error);
                            }
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </div>
                    </div>

                    {/* Size */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Size
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          placeholder="Width"
                          value={Math.round((selectedObject.width || 0) * (selectedObject.scaleX || 1))}
                          onChange={(e) => {
                            try {
                              const newWidth = parseInt(e.target.value) || 1;
                              const scaleX = newWidth / (selectedObject.width || 1);
                              selectedObject.set('scaleX', scaleX);
                              selectedObject.setCoords();
                              canvasRef.current?.canvas?.renderAll();
                              setHasUnsavedChanges(true);
                            } catch (error) {
                              console.error('Error updating size:', error);
                            }
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                        <input
                          type="number"
                          placeholder="Height"
                          value={Math.round((selectedObject.height || 0) * (selectedObject.scaleY || 1))}
                          onChange={(e) => {
                            try {
                              const newHeight = parseInt(e.target.value) || 1;
                              const scaleY = newHeight / (selectedObject.height || 1);
                              selectedObject.set('scaleY', scaleY);
                              selectedObject.setCoords();
                              canvasRef.current?.canvas?.renderAll();
                              setHasUnsavedChanges(true);
                            } catch (error) {
                              console.error('Error updating size:', error);
                            }
                          }}
                          className="px-2 py-1 border border-gray-300 rounded text-sm"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    No Object Selected
                  </h3>
                  <p className="text-sm text-gray-600">
                    Click on an object in the canvas to edit its properties.
                  </p>
                </div>
              )}

              {/* Detected Placeholders */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Detected Placeholders
                </h3>
                <div className="space-y-2">
                  {(() => {
                    const placeholders = extractPlaceholders();
                    if (placeholders.length === 0) {
                      return (
                        <p className="text-sm text-gray-500">
                          Add text with {'{placeholder}'} syntax to create dynamic fields
                        </p>
                      );
                    }
                    return placeholders.map((placeholder, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <span className="w-2 h-2 bg-blue-400 rounded-full"></span>
                        <span className="font-medium">{placeholder.label}</span>
                        <span className="text-gray-500">({placeholder.key})</span>
                        {placeholder.type === 'qrcode' && <span className="text-purple-600">📱</span>}
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Template Info */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Template Info
                </h3>
                <div className="space-y-2 text-sm text-gray-600">
                  <div>Canvas: {canvasSize.width} × {canvasSize.height}px</div>
                  <div>Zoom: {Math.round(zoomLevel * 100)}%</div>
                  <div>Objects: {canvasRef.current?.canvas?.getObjects().length || 0}</div>
                  {originalImageSize && (
                    <div className="text-blue-600">
                      ✓ Original: {originalImageSize.width} × {originalImageSize.height}px
                    </div>
                  )}
                  {(backgroundImage || currentBackgroundFile) && (
                    <div className="text-green-600">
                      ✓ Background: {currentBackgroundFile ? 'Custom uploaded' : 'Loaded'}
                    </div>
                  )}
                  {!backgroundImage && !currentBackgroundFile && (
                    <div className="text-orange-600">
                      Drag & drop an image to auto-resize canvas
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create/Save Template Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-gray-900">
              {editingTemplate ? 'Save Template Changes' : 'Create Certificate Template'}
            </DialogTitle>
            <DialogDescription className="text-gray-600">
              {editingTemplate 
                ? 'Update your template information. Note: Template code cannot be changed once created.' 
                : 'Please provide the template information to create your certificate design.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Template Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={dialogTemplateInfo.title}
                onChange={(e) => setDialogTemplateInfo(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                placeholder="Enter template title"
                required
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Template Code <span className="text-red-500">*</span>
                {editingTemplate && (
                  <span className="text-xs text-amber-600 ml-2">(Cannot be changed)</span>
                )}
              </label>
              <input
                type="text"
                value={dialogTemplateInfo.templateCode}
                onChange={(e) => !editingTemplate && setDialogTemplateInfo(prev => ({ ...prev, templateCode: e.target.value.toUpperCase() }))}
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg font-mono transition-colors ${
                  editingTemplate 
                    ? 'bg-gray-100 cursor-not-allowed text-gray-600' 
                    : 'focus:border-blue-500 focus:ring-1 focus:ring-blue-500'
                }`}
                placeholder="e.g., NH24C"
                disabled={editingTemplate}
                required
              />
              {editingTemplate && (
                <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
                  <AlertCircle size={12} />
                  Template code is permanent and cannot be modified after creation
                </p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={dialogTemplateInfo.description}
                onChange={(e) => setDialogTemplateInfo(prev => ({ ...prev, description: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none transition-colors"
                rows={3}
                placeholder="Describe this template (optional)"
              />
            </div>
          </div>
          
          <DialogFooter>
            <button
              type="button"
              onClick={() => setShowSaveDialog(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmSave}
              disabled={isLoading || !dialogTemplateInfo.title.trim() || (!editingTemplate && !dialogTemplateInfo.templateCode.trim())}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              {isLoading ? (editingTemplate ? 'Saving...' : 'Creating...') : (editingTemplate ? 'Save Changes' : 'Create Template')}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CertificateEditor;