import { Type, Square, Trash2, Download, Upload, AlignLeft, AlignCenter, AlignRight, Bold, Italic } from 'lucide-react';
import type { FabricCanvasRef } from './FabricCanvas';
import * as fabric from 'fabric';

interface EditorToolbarProps {
  canvasRef: React.RefObject<FabricCanvasRef>;
  selectedObject: fabric.Object | null;
  onTemplateExport?: (json: object, png: string) => void;
  onTemplateImport?: (json: object) => void;
  fontFamilies?: string[];
}

const EditorToolbar = ({ 
  canvasRef, 
  selectedObject, 
  onTemplateExport,
  onTemplateImport,
  fontFamilies = [
    'Arial', 'Helvetica Neue', 'Times New Roman', 'Georgia', 'Garamond',
    'Trebuchet MS', 'Verdana', 'Tahoma', 'Calibri', 'Cambria',
    'Book Antiqua', 'Century Gothic', 'Franklin Gothic Medium', 'Impact'
  ]
}: EditorToolbarProps) => {

  const isTextSelected = selectedObject && selectedObject.type === 'text';

  const handleAddText = (placeholder: string) => {
    try {
      canvasRef.current?.addText(`{{${placeholder}}}`, {
        placeholderType: placeholder,
        name: placeholder
      } as any);
    } catch (error) {
      console.error('Error adding text:', error);
    }
  };

  const handleAddQR = () => {
    try {
      canvasRef.current?.addQRPlaceholder();
    } catch (error) {
      console.error('Error adding QR placeholder:', error);
    }
  };

  const handleDeleteSelected = () => {
    try {
      canvasRef.current?.deleteSelected();
    } catch (error) {
      console.error('Error deleting selected object:', error);
    }
  };

  const handleExportTemplate = () => {
    try {
      if (!canvasRef.current) return;
      
      const json = canvasRef.current.exportJSON();
      const png = canvasRef.current.exportPNG();
      onTemplateExport?.(json, png);
    } catch (error) {
      console.error('Error exporting template:', error);
      alert('Failed to export template');
    }
  };

  const handleImportTemplate = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !canvasRef.current) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        canvasRef.current?.loadFromJSON(json);
        onTemplateImport?.(json);
      } catch (error) {
        console.error('Error importing template:', error);
        alert('Failed to import template. Please check the file format.');
      }
    };
    reader.readAsText(file);
    
    // Clear input so same file can be selected again
    event.target.value = '';
  };

  const updateTextProperty = (property: string, value: any) => {
    if (!isTextSelected || !canvasRef.current?.canvas) return;
    
    try {
      const textObj = selectedObject as fabric.Text;
      textObj.set(property as any, value);
      textObj.setCoords();
      canvasRef.current.canvas.renderAll();
    } catch (error) {
      console.error('Error updating text property:', error);
    }
  };

  const getTextProperty = (property: string, defaultValue: any) => {
    if (!isTextSelected) return defaultValue;
    return (selectedObject as any)[property] ?? defaultValue;
  };

  const toggleTextStyle = (property: 'fontWeight' | 'fontStyle') => {
    if (!isTextSelected) return;
    
    const currentValue = getTextProperty(property, property === 'fontWeight' ? 'normal' : 'normal');
    const newValue = property === 'fontWeight' 
      ? (currentValue === 'bold' ? 'normal' : 'bold')
      : (currentValue === 'italic' ? 'normal' : 'italic');
    
    updateTextProperty(property, newValue);
  };

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-2">
      <div className="flex flex-wrap items-center gap-3">
        {/* Add Elements Section */}
        <div className="flex items-center gap-2 border-r border-gray-200 pr-3">
          <span className="text-xs font-medium text-gray-600">Add:</span>
          
          <div className="flex gap-1">
            <button
              onClick={() => handleAddText('name')}
              className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors text-xs"
              title="Add Name Field"
            >
              <Type size={12} />
              Name
            </button>
            
            <button
              onClick={() => handleAddText('position')}
              className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 rounded hover:bg-green-100 transition-colors text-xs"
              title="Add Position Field"
            >
              <Type size={12} />
              Position
            </button>
            
            <button
              onClick={() => handleAddText('certificateId')}
              className="flex items-center gap-1 px-2 py-1 bg-purple-50 text-purple-700 rounded hover:bg-purple-100 transition-colors text-xs"
              title="Add Certificate ID"
            >
              <Type size={12} />
              ID
            </button>
            
            <button
              onClick={() => handleAddText('tenure')}
              className="flex items-center gap-1 px-2 py-1 bg-orange-50 text-orange-700 rounded hover:bg-orange-100 transition-colors text-xs"
              title="Add Tenure Field"
            >
              <Type size={12} />
              Tenure
            </button>
            
            <button
              onClick={() => canvasRef.current?.addDescription()}
              className="flex items-center gap-1 px-2 py-1 bg-indigo-50 text-indigo-700 rounded hover:bg-indigo-100 transition-colors text-xs"
              title="Add Description with Placeholders"
            >
              <Type size={12} />
              Description
            </button>
            
            <button
              onClick={handleAddQR}
              className="flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded hover:bg-red-100 transition-colors text-xs"
              title="Add QR Code"
            >
              <Square size={12} />
              QR
            </button>
          </div>
        </div>

        {/* Text Formatting (shown when text is selected) */}
        {isTextSelected && (
          <div className="flex items-center gap-2 border-r border-gray-200 pr-3">
            <span className="text-xs font-medium text-gray-600">Format:</span>
            
            {/* Font Size */}
            <input
              type="number"
              value={getTextProperty('fontSize', 24)}
              onChange={(e) => updateTextProperty('fontSize', parseInt(e.target.value) || 24)}
              className="w-12 px-1 py-1 border border-gray-300 rounded text-xs"
              min="8"
              max="72"
              title="Font Size"
            />

            {/* Font Family */}
            <select
              value={getTextProperty('fontFamily', 'Arial')}
              onChange={(e) => updateTextProperty('fontFamily', e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded text-xs max-w-24"
              title="Font Family"
            >
              {fontFamilies.slice(0, 6).map(font => (
                <option key={font} value={font}>{font}</option>
              ))}
            </select>

            {/* Bold/Italic */}
            <div className="flex gap-0.5">
              <button
                onClick={() => toggleTextStyle('fontWeight')}
                className={`p-1 rounded text-xs ${getTextProperty('fontWeight', 'normal') === 'bold' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Bold"
              >
                <Bold size={12} />
              </button>
              <button
                onClick={() => toggleTextStyle('fontStyle')}
                className={`p-1 rounded text-xs ${getTextProperty('fontStyle', 'normal') === 'italic' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Italic"
              >
                <Italic size={12} />
              </button>
            </div>

            {/* Color */}
            <input
              type="color"
              value={getTextProperty('fill', '#000000')}
              onChange={(e) => updateTextProperty('fill', e.target.value)}
              className="w-6 h-6 border border-gray-300 rounded cursor-pointer"
              title="Text Color"
            />

            {/* Text Alignment */}
            <div className="flex gap-0.5">
              <button
                onClick={() => updateTextProperty('textAlign', 'left')}
                className={`p-1 rounded ${getTextProperty('textAlign', 'left') === 'left' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Align Left"
              >
                <AlignLeft size={12} />
              </button>
              <button
                onClick={() => updateTextProperty('textAlign', 'center')}
                className={`p-1 rounded ${getTextProperty('textAlign', 'left') === 'center' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Align Center"
              >
                <AlignCenter size={12} />
              </button>
              <button
                onClick={() => updateTextProperty('textAlign', 'right')}
                className={`p-1 rounded ${getTextProperty('textAlign', 'left') === 'right' ? 'bg-blue-100 text-blue-700' : 'hover:bg-gray-100'}`}
                title="Align Right"
              >
                <AlignRight size={12} />
              </button>
            </div>
          </div>
        )}

        {/* Actions Section */}
        {selectedObject && (
          <div className="flex items-center gap-1 border-r border-gray-200 pr-3">
            <button
              onClick={handleDeleteSelected}
              className="flex items-center gap-1 px-2 py-1 bg-red-50 text-red-700 rounded hover:bg-red-100 transition-colors text-xs"
              title="Delete Selected"
            >
              <Trash2 size={12} />
              Delete
            </button>
          </div>
        )}

        {/* Background Upload */}
        <div className="flex items-center gap-1">
          <label className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded hover:bg-blue-100 transition-colors cursor-pointer text-xs font-medium">
            <Upload size={12} />
            Add Background
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file && canvasRef.current) {
                  console.log('Uploading background image:', file.name);
                  canvasRef.current.setBackgroundImage(file);
                }
                // Clear input so same file can be selected again
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>
      </div>
    </div>
  );
};

export default EditorToolbar;