import React from 'react';
import { TemplatePlaceholder } from '../../types';

interface DynamicFormGeneratorProps {
  placeholders: TemplatePlaceholder[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  certificateId: string;
  errors?: Record<string, string>;
}

const DynamicFormGenerator: React.FC<DynamicFormGeneratorProps> = ({
  placeholders,
  values,
  onChange,
  certificateId,
  errors = {}
}) => {
  // Filter out certificateId, qrcode, and email as they are handled separately
  const userInputPlaceholders = (placeholders || []).filter(
    p => p.key !== 'certificateId' && p.type !== 'qrcode' && !p.key.toLowerCase().includes('email')
  );

  const getFieldIcon = (key: string) => {
    switch (key.toLowerCase()) {
      case 'name': return '👤';
      case 'position': return '💼';
      case 'tenure': return '📅';
      case 'description': return '📝';
      case 'course': return '📚';
      case 'department': return '🏢';
      case 'grade': return '🎯';
      case 'date': return '📆';
      default: return '📝';
    }
  };

  const getFieldType = (key: string) => {
    if (key.toLowerCase().includes('date')) return 'date';
    if (key.toLowerCase().includes('phone')) return 'tel';
    return 'text';
  };

  const getPlaceholderText = (placeholder: TemplatePlaceholder) => {
    switch (placeholder.key.toLowerCase()) {
      case 'name': return 'Enter recipient full name';
      case 'position': return 'Enter position or role';
      case 'tenure': return 'Enter tenure period (optional)';
      case 'description': return 'Enter certificate description';
      case 'course': return 'Enter course name';
      case 'department': return 'Enter department name';
      case 'grade': return 'Enter grade or score';
      default: return `Enter ${placeholder.label.toLowerCase()}`;
    }
  };

  return (
    <div className="space-y-4">
      {/* Certificate ID Display */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-blue-600">🆔</span>
          <label className="text-sm font-medium text-blue-700">Certificate ID</label>
          <span className="text-xs bg-blue-100 text-blue-600 px-2 py-1 rounded">Auto-generated</span>
        </div>
        <div className="bg-white border border-blue-200 rounded px-3 py-2 text-sm font-mono text-gray-700">
          {certificateId || 'Will be generated automatically'}
        </div>
        <p className="text-xs text-blue-600 mt-1">
          This ID will be embedded in the QR code for verification
        </p>
      </div>

      {/* Basic Required Fields */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span>👤</span>
          <label className="text-sm font-medium text-gray-700">
            Full Name
            <span className="text-red-500 ml-1">*</span>
          </label>
        </div>
        <input
          type="text"
          value={values.name || ''}
          onChange={(e) => onChange('name', e.target.value)}
          placeholder="Enter recipient full name"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          required
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span>💼</span>
          <label className="text-sm font-medium text-gray-700">
            Position
            <span className="text-red-500 ml-1">*</span>
          </label>
        </div>
        <input
          type="text"
          value={values.position || ''}
          onChange={(e) => onChange('position', e.target.value)}
          placeholder="Enter position or role"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
          required
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span>📅</span>
          <label className="text-sm font-medium text-gray-700">
            Tenure Period
          </label>
        </div>
        <input
          type="text"
          value={values.tenure || ''}
          onChange={(e) => onChange('tenure', e.target.value)}
          placeholder="Enter tenure period (optional)"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
        />
        <p className="text-xs text-gray-500">Optional field</p>
      </div>

      {/* Dynamic Input Fields */}
      {userInputPlaceholders.map((placeholder) => (
        <div key={placeholder.key} className="space-y-2">
          <div className="flex items-center gap-2">
            <span>{getFieldIcon(placeholder.key)}</span>
            <label className="text-sm font-medium text-gray-700">
              {placeholder.label}
              {placeholder.required && <span className="text-red-500 ml-1">*</span>}
            </label>
          </div>
          
          {placeholder.key === 'description' || placeholder.key.toLowerCase().includes('note') ? (
            <textarea
              value={values[placeholder.key] || ''}
              onChange={(e) => onChange(placeholder.key, e.target.value)}
              placeholder={getPlaceholderText(placeholder)}
              className={`w-full px-3 py-2 border rounded-lg text-sm resize-none h-20 ${
                errors[placeholder.key] 
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
                  : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
              } focus:outline-none focus:ring-2`}
              required={placeholder.required}
            />
          ) : (
            <input
              type={getFieldType(placeholder.key)}
              value={values[placeholder.key] || ''}
              onChange={(e) => onChange(placeholder.key, e.target.value)}
              placeholder={getPlaceholderText(placeholder)}
              className={`w-full px-3 py-2 border rounded-lg text-sm ${
                errors[placeholder.key] 
                  ? 'border-red-300 focus:border-red-500 focus:ring-red-200' 
                  : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
              } focus:outline-none focus:ring-2`}
              required={placeholder.required}
            />
          )}
          
          {errors[placeholder.key] && (
            <p className="text-xs text-red-600 flex items-center gap-1">
              <span>⚠️</span>
              {errors[placeholder.key]}
            </p>
          )}
          
          {!placeholder.required && (
            <p className="text-xs text-gray-500">Optional field</p>
          )}
        </div>
      ))}

      {/* QR Code Info */}
      {(placeholders || []).some(p => p.type === 'qrcode') && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-purple-600">📱</span>
            <label className="text-sm font-medium text-purple-700">QR Code</label>
            <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded">Auto-generated</span>
          </div>
          <p className="text-xs text-purple-600">
            QR code will be automatically generated with verification link and placed in the template
          </p>
        </div>
      )}

      {/* Form Summary */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Form Summary</h4>
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-gray-500">Required fields:</span>
            <span className="ml-2 font-medium text-gray-700">3</span>
          </div>
          <div>
            <span className="text-gray-500">Optional fields:</span>
            <span className="ml-2 font-medium text-gray-700">
              {userInputPlaceholders.filter(p => !p.required).length + 1}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Auto-generated:</span>
            <span className="ml-2 font-medium text-gray-700">1</span>
          </div>
          <div>
            <span className="text-gray-500">Total fields:</span>
            <span className="ml-2 font-medium text-gray-700">{userInputPlaceholders.length + 4}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DynamicFormGenerator;