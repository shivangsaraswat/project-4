import { useState } from 'react';
import { ToggleLeft, ToggleRight } from 'lucide-react';
import AdminCertificates from './AdminCertificates';
import AdminCertificatesV2 from './AdminCertificatesV2';

const AdminCertificatesWithSwitcher = () => {
  const [useNewVersion, setUseNewVersion] = useState(true);

  return (
    <div>
      {/* Version Switcher */}
      <div className="fixed top-4 right-4 z-50 bg-white rounded-lg shadow-lg border border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">
            {useNewVersion ? 'New Fabric.js Version' : 'Legacy Version'}
          </span>
          <button
            onClick={() => setUseNewVersion(!useNewVersion)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-colors ${
              useNewVersion 
                ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
            }`}
          >
            {useNewVersion ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
            Switch to {useNewVersion ? 'Legacy' : 'New'}
          </button>
        </div>
        <div className="mt-2 text-xs text-gray-500">
          {useNewVersion 
            ? 'Using modular Fabric.js architecture with visual editor' 
            : 'Using original monolithic implementation'
          }
        </div>
      </div>

      {/* Render the selected version */}
      {useNewVersion ? <AdminCertificatesV2 /> : <AdminCertificates />}
    </div>
  );
};

export default AdminCertificatesWithSwitcher;
