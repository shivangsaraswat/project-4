import { useRef, useEffect, forwardRef, useImperativeHandle, useState, useCallback } from 'react';
import { Upload } from 'lucide-react';
import * as fabric from 'fabric';

export interface FabricCanvasRef {
  canvas: fabric.Canvas | null;
  exportJSON: () => object;
  exportPNG: () => string;
  loadFromJSON: (json: object) => Promise<void>;
  addText: (text: string, options?: Partial<fabric.ITextOptions>) => void;
  addDescription: () => void;
  addQRPlaceholder: () => void;
  deleteSelected: () => void;
  setCanvasSize: (width: number, height: number) => void;
  setBackgroundImage: (file: File) => void;
}

interface FabricCanvasProps {
  width?: number;
  height?: number;
  backgroundImage?: string;
  onSelectionChanged?: (object: fabric.Object | null) => void;
  onObjectModified?: () => void;
  onBackgroundImageChange?: (file: File, imageDimensions?: { width: number; height: number }) => void;
  className?: string;
}

const FabricCanvas = forwardRef<FabricCanvasRef, FabricCanvasProps>(({
  width = 800,
  height = 600,
  backgroundImage,
  onSelectionChanged,
  onObjectModified,
  onBackgroundImageChange,
  className = ""
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current || fabricCanvasRef.current) return;

    try {
      const canvas = new fabric.Canvas(canvasRef.current, {
        width,
        height,
        backgroundColor: '#ffffff',
        preserveObjectStacking: true,
        selection: true,
        defaultCursor: 'default',
        hoverCursor: 'move',
        moveCursor: 'move'
      });

      fabricCanvasRef.current = canvas;

      // Event handlers
      canvas.on('selection:created', (e) => {
        const activeObject = canvas.getActiveObject();
        onSelectionChanged?.(activeObject || null);
      });

      canvas.on('selection:updated', (e) => {
        const activeObject = canvas.getActiveObject();
        onSelectionChanged?.(activeObject || null);
      });

      canvas.on('selection:cleared', () => {
        onSelectionChanged?.(null);
      });

      canvas.on('object:modified', () => {
        onObjectModified?.();
      });

      canvas.on('object:moving', () => {
        onObjectModified?.();
      });

      canvas.on('object:scaling', () => {
        onObjectModified?.();
      });

      canvas.on('object:rotating', () => {
        onObjectModified?.();
      });

      console.log('Fabric.js canvas initialized successfully', { width, height });

    } catch (error) {
      console.error('Error initializing Fabric.js canvas:', error);
    }

    return () => {
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.dispose();
        fabricCanvasRef.current = null;
      }
    };
  }, []);

  // Load background image to fill entire canvas (Canva-style)
  const loadBackgroundFromURL = useCallback((imageURL: string) => {
    if (!fabricCanvasRef.current) return;

    setIsLoading(true);
    const canvas = fabricCanvasRef.current;

    fabric.Image.fromURL(imageURL, {
      crossOrigin: 'anonymous'
    }).then((img) => {
      if (!img || !canvas) {
        setIsLoading(false);
        return;
      }

      // Scale image to cover entire canvas while maintaining aspect ratio
      const canvasAspect = canvas.width! / canvas.height!;
      const imageAspect = img.width! / img.height!;
      
      let scaleX, scaleY;
      if (canvasAspect > imageAspect) {
        // Canvas is wider than image - scale to fit width
        scaleX = canvas.width! / img.width!;
        scaleY = scaleX;
      } else {
        // Canvas is taller than image - scale to fit height
        scaleY = canvas.height! / img.height!;
        scaleX = scaleY;
      }

      img.set({
        scaleX: scaleX,
        scaleY: scaleY,
        left: (canvas.width! - img.width! * scaleX) / 2,
        top: (canvas.height! - img.height! * scaleY) / 2,
        selectable: false,
        evented: false
      });

      canvas.backgroundImage = img;
      canvas.renderAll();
      setIsLoading(false);
      console.log('Background image fitted to canvas dimensions');
    }).catch((error) => {
      console.error('Failed to load background image:', error);
      setIsLoading(false);
    });
  }, []);

  // Load background image from file with maximum quality and auto-resize canvas
  const loadBackgroundFromFile = useCallback((file: File) => {
    const img = new Image();
    const objectURL = URL.createObjectURL(file);
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Get original image dimensions
      const originalWidth = img.naturalWidth;
      const originalHeight = img.naturalHeight;
      
      // Set canvas size to original image size to preserve quality
      canvas.width = originalWidth;
      canvas.height = originalHeight;
      
      // Draw image at full resolution
      ctx?.drawImage(img, 0, 0);
      
      // Convert to high-quality data URL
      const dataURL = canvas.toDataURL('image/png', 1.0);
      
      // Auto-resize Fabric canvas to match image dimensions
      if (fabricCanvasRef.current) {
        fabricCanvasRef.current.setWidth(originalWidth);
        fabricCanvasRef.current.setHeight(originalHeight);
      }
      
      loadBackgroundFromURL(dataURL);
      onBackgroundImageChange?.(file, { width: originalWidth, height: originalHeight });
      
      URL.revokeObjectURL(objectURL);
    };
    
    img.src = objectURL;
  }, [loadBackgroundFromURL, onBackgroundImageChange]);

  // Load background image when prop changes
  useEffect(() => {
    if (fabricCanvasRef.current && backgroundImage) {
      loadBackgroundFromURL(backgroundImage);
    }
  }, [backgroundImage, loadBackgroundFromURL]);

  // Drag and drop handlers
  useEffect(() => {
    const canvasContainer = canvasRef.current?.parentElement;
    if (!canvasContainer) return;

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(true);
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
          loadBackgroundFromFile(file);
        }
      }
    };

    canvasContainer.addEventListener('dragover', handleDragOver);
    canvasContainer.addEventListener('dragleave', handleDragLeave);
    canvasContainer.addEventListener('drop', handleDrop);

    return () => {
      canvasContainer.removeEventListener('dragover', handleDragOver);
      canvasContainer.removeEventListener('dragleave', handleDragLeave);
      canvasContainer.removeEventListener('drop', handleDrop);
    };
  }, [loadBackgroundFromFile]);

  // Expose canvas methods
  useImperativeHandle(ref, () => ({
    canvas: fabricCanvasRef.current,
    
    exportJSON: () => {
      if (!fabricCanvasRef.current) return {};
      try {
        return fabricCanvasRef.current.toJSON(['name', 'placeholderType']);
      } catch (error) {
        console.error('Error exporting JSON:', error);
        return {};
      }
    },
    
    exportPNG: () => {
      if (!fabricCanvasRef.current) return '';
      try {
        return fabricCanvasRef.current.toDataURL({
          format: 'png',
          quality: 1.0,
          multiplier: 1,
          enableRetinaScaling: false
        });
      } catch (error) {
        console.error('Error exporting PNG:', error);
        return '';
      }
    },
    
    loadFromJSON: async (json: object) => {
      if (!fabricCanvasRef.current) return;
      
      try {
        console.log('Loading JSON:', json);
        return new Promise<void>((resolve, reject) => {
          fabricCanvasRef.current!.loadFromJSON(json, () => {
            fabricCanvasRef.current!.renderAll();
            console.log('JSON loaded successfully');
            resolve();
          }, (error: any) => {
            console.error('Error loading JSON:', error);
            reject(error);
          });
        });
      } catch (error) {
        console.error('Error loading JSON:', error);
        throw error;
      }
    },
    
    addText: (text: string, options = {}) => {
      if (!fabricCanvasRef.current) return;
      
      try {
        const canvas = fabricCanvasRef.current;
        
        const textObj = new fabric.Text(text, {
          left: canvas.width! / 2,
          top: canvas.height! / 2,
          fontSize: 24,
          fontFamily: 'Arial',
          fill: '#000000',
          originX: 'center',
          originY: 'center',
          selectable: true,
          editable: true,
          ...options
        });
        
        canvas.add(textObj);
        canvas.setActiveObject(textObj);
        canvas.renderAll();
        console.log('Text added successfully');
      } catch (error) {
        console.error('Error adding text:', error);
      }
    },
    
    addDescription: () => {
      if (!fabricCanvasRef.current) return;
      
      try {
        const canvas = fabricCanvasRef.current;
        
        const descriptionText = new fabric.Text('This certificate is awarded in recognition of your dedicated service and valuable contributions as the {position} under Namdapha House, during the period of {tenure}', {
          left: canvas.width! / 2,
          top: canvas.height! / 2 + 100,
          fontSize: 16,
          fontFamily: 'Arial',
          fill: '#000000',
          originX: 'center',
          originY: 'center',
          selectable: true,
          editable: true,
          textAlign: 'center',
          width: canvas.width! * 0.8
        });
        
        // Add custom property for identification
        (descriptionText as any).placeholderType = 'description';
        (descriptionText as any).name = 'description';
        
        canvas.add(descriptionText);
        canvas.setActiveObject(descriptionText);
        canvas.renderAll();
        console.log('Description added successfully');
      } catch (error) {
        console.error('Error adding description:', error);
      }
    },
    
    addQRPlaceholder: () => {
      if (!fabricCanvasRef.current) return;
      
      try {
        const canvas = fabricCanvasRef.current;
        
        const qrRect = new fabric.Rect({
          width: 100,
          height: 100,
          fill: '#f0f0f0',
          stroke: '#888888',
          strokeWidth: 2,
          strokeDashArray: [5, 5],
          selectable: false,
          evented: false
        });

        const qrText = new fabric.Text('{{qrcode}}', {
          fontSize: 12,
          fontFamily: 'Arial',
          fill: '#666666',
          originX: 'center',
          originY: 'center',
          selectable: false,
          evented: false
        });

        const group = new fabric.Group([qrRect, qrText], {
          left: canvas.width! / 2,
          top: canvas.height! / 2,
          originX: 'center',
          originY: 'center',
          selectable: true
        });
        
        // Add custom property for identification
        (group as any).placeholderType = 'qr';
        (group as any).name = 'qrcode';

        canvas.add(group);
        canvas.setActiveObject(group);
        canvas.renderAll();
        console.log('QR placeholder added successfully');
      } catch (error) {
        console.error('Error adding QR placeholder:', error);
      }
    },
    
    deleteSelected: () => {
      if (!fabricCanvasRef.current) return;
      
      try {
        const activeObject = fabricCanvasRef.current.getActiveObject();
        if (activeObject) {
          fabricCanvasRef.current.remove(activeObject);
          fabricCanvasRef.current.renderAll();
          console.log('Selected object deleted');
        }
      } catch (error) {
        console.error('Error deleting selected object:', error);
      }
    },
    
    setCanvasSize: (newWidth: number, newHeight: number) => {
      if (!fabricCanvasRef.current) return;
      
      try {
        fabricCanvasRef.current.setWidth(newWidth);
        fabricCanvasRef.current.setHeight(newHeight);
        fabricCanvasRef.current.renderAll();
        console.log(`Canvas size set to ${newWidth}x${newHeight}`);
      } catch (error) {
        console.error('Error setting canvas size:', error);
      }
    },
    
    setBackgroundImage: (file: File) => {
      loadBackgroundFromFile(file);
    }
  }), [loadBackgroundFromFile]);

  return (
    <div className={`relative inline-block ${className}`}>
      <canvas
        ref={canvasRef}
        className="border border-gray-300 rounded-lg shadow-sm"
        style={{ display: 'block' }}
      />
      
      {isLoading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
          <div className="text-gray-600">Loading...</div>
        </div>
      )}
      
      {isDragOver && (
        <div className="absolute inset-0 bg-blue-500 bg-opacity-20 border-2 border-blue-500 border-dashed rounded-lg flex items-center justify-center z-20">
          <div className="text-blue-700 text-lg font-semibold bg-white bg-opacity-90 px-6 py-4 rounded-lg shadow-lg border border-blue-300">
            <Upload className="mx-auto mb-2" size={32} />
            Drop image here to set as background
          </div>
        </div>
      )}
    </div>
  );
});

FabricCanvas.displayName = 'FabricCanvas';

export default FabricCanvas;