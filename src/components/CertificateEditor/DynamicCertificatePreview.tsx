import React, { useRef, useEffect, useState } from 'react';
import * as fabric from 'fabric';
import { FabricTemplate } from '../../types';
import { replacePlaceholdersInFabricJson } from '../../utils/placeholderUtils';

interface DynamicCertificatePreviewProps {
  template: FabricTemplate;
  values: Record<string, string>;
  onCanvasReady?: (canvas: fabric.Canvas) => void;
}

const DynamicCertificatePreview: React.FC<DynamicCertificatePreviewProps> = ({
  template,
  values,
  onCanvasReady
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!canvasRef.current || !template) return;

    const initializePreview = async () => {
      setIsLoading(true);

      try {
        // Get fabric JSON from template
        const fabricJson = template.fabric_json || template.fabricJson;
        if (!fabricJson) {
          console.warn('No fabric JSON found in template');
          setIsLoading(false);
          return;
        }

        // Safely dispose existing canvas
        if (fabricCanvasRef.current) {
          try {
            fabricCanvasRef.current.clear();
            fabricCanvasRef.current.dispose();
          } catch (e) {
            console.warn('Canvas disposal error:', e);
          }
          fabricCanvasRef.current = null;
        }

        // Wait a bit before creating new canvas
        await new Promise(resolve => setTimeout(resolve, 50));

        if (!canvasRef.current) return;

        // Create canvas with template dimensions
        const canvasSize = template.canvas_size || template.canvasSize || { width: 800, height: 600 };
        const canvas = new fabric.Canvas(canvasRef.current, {
          width: canvasSize.width,
          height: canvasSize.height,
          backgroundColor: '#ffffff',
          selection: false,
          interactive: false
        });

        fabricCanvasRef.current = canvas;

        // Replace placeholders in fabric JSON
        const updatedFabricJson = replacePlaceholdersInFabricJson(fabricJson, values);

        // Load the updated JSON into canvas
        canvas.loadFromJSON(updatedFabricJson, () => {
          if (canvas && !canvas.isDisposed) {
            canvas.renderAll();
            onCanvasReady?.(canvas);
          }
          setIsLoading(false);
        });

      } catch (error) {
        console.error('Error loading certificate preview:', error);
        setIsLoading(false);
      }
    };

    // Debounce the preview update
    const timeoutId = setTimeout(initializePreview, 200);

    return () => {
      clearTimeout(timeoutId);
    };
  }, [template, values]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (fabricCanvasRef.current) {
        try {
          fabricCanvasRef.current.dispose();
        } catch (e) {
          console.warn('Canvas cleanup error:', e);
        }
        fabricCanvasRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative">
      {isLoading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10 rounded-lg">
          <div className="flex items-center gap-2 text-gray-600">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm">Loading preview...</span>
          </div>
        </div>
      )}
      
      <div className="bg-white rounded-lg shadow-lg p-2 overflow-hidden" style={{ minHeight: '200px' }}>
        <canvas
          ref={canvasRef}
          className="border border-gray-200 rounded"
          style={{
            transform: 'scale(0.3)',
            transformOrigin: 'top left',
            display: isLoading ? 'none' : 'block',
            width: 'fit-content'
          }}
        />
      </div>
      
      <div className="mt-2 text-center text-xs text-gray-500">
        Live Preview • Updates as you type
      </div>
    </div>
  );
};

export default DynamicCertificatePreview;