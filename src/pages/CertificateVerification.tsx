import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '../components/Layout';
import Footer from '../components/ui/Footer';

interface Certificate {
  id: string;
  recipientName: string;
  eventName: string;
  issueDate?: string;
  validUntil?: string;
  status: 'valid' | 'expired' | 'revoked';
  certificateType: string;
  description?: string;
  templateImageUrl?: string;
}

const certificatesData: Record<string, Certificate> = {
  'NH2024001': {
    id: 'NH2024001',
    recipientName: 'Shivang Saraswat',
    eventName: 'Tech Leadership Summit',
    issueDate: '2024-01-15',
    validUntil: '2025-01-15',
    status: 'valid',
    certificateType: 'achievement',
    description: 'Awarded for outstanding contribution to technology innovation and leadership excellence.'
  }
};

const CertificateVerification: React.FC = () => {
  const [certificateId, setCertificateId] = useState('');
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleVerification = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!certificateId.trim()) {
      setError('Please enter a certificate ID');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // First check local data
      if (certificatesData[certificateId]) {
        setCertificate(certificatesData[certificateId]);
        setIsVerified(true);
        setIsLoading(false);
        return;
      }

      // If not found locally, call the backend certificate endpoint
      const response = await fetch(`http://localhost:5050/api/certificates/${encodeURIComponent(certificateId)}`);

      if (response.ok) {
        const data = await response.json();
        // Server returns the mapped certificate object directly
        setCertificate(data);
        // mark as verified only if status is valid
        setIsVerified(data.status === 'valid');
      } else if (response.status === 404) {
        setError('Certificate not found. Please check the ID and try again.');
        setCertificate(null);
        setIsVerified(false);
      } else {
        throw new Error('Verification service unavailable');
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError('Unable to verify certificate. Please try again later.');
      setCertificate(null);
      setIsVerified(false);
    } finally {
      setIsLoading(false);
    }
  };

  const downloadCertificatePdf = async () => {
    if (!certificate) return;

    setIsDownloadingPdf(true);
    try {
      // Call the backend PDF generation endpoint
      const response = await fetch(`http://localhost:5050/api/certificates/${certificate.id}/generate-pdf`);

      if (!response.ok) {
        throw new Error(`Failed to generate PDF: ${response.status} ${response.statusText}`);
      }

      // Get the PDF as a blob
      const pdfBlob = await response.blob();

      // Create a download link and trigger download
      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `certificate-${certificate.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

    } catch (error) {
      console.error('Error downloading PDF:', error);
      alert('Failed to download PDF. Please try again.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const getCertificateTypeColor = (type: string) => {
    switch (type) {
      case 'excellence': return 'from-yellow-400 to-orange-500';
      case 'achievement': return 'from-violet-500 to-indigo-600';
      case 'completion': return 'from-green-400 to-emerald-500';
      case 'participation': return 'from-sky-400 to-cyan-500';
      default: return 'from-gray-400 to-slate-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid': return { text: 'text-green-700', bg: 'bg-green-50', ring: 'ring-green-200' };
      case 'expired': return { text: 'text-orange-700', bg: 'bg-orange-50', ring: 'ring-orange-200' };
      case 'revoked': return { text: 'text-red-700', bg: 'bg-red-50', ring: 'ring-red-200' };
      default: return { text: 'text-gray-700', bg: 'bg-gray-50', ring: 'ring-gray-200' };
    }
  };

  const formatDate = (d?: string) => (d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Layout>
        <div className="pt-20 pb-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Hero Section */}
            <div className="text-center mb-16">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-sm font-medium mb-8"
              >
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                🔒 AI-Powered Certificate Verification
              </motion.div>
              
              <motion.h1 
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-5xl md:text-7xl font-bold text-gray-900 leading-tight mb-6"
              >
Verify <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent">Certificates</span>
                <br />Instantly & Securely
              </motion.h1>
              
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-xl text-gray-600 max-w-4xl mx-auto leading-relaxed mb-12"
              >
Verify and download certificates issued under Namdapha House. Enter certificate ID
                <br />to validate authenticity and access verified digital copies instantly.
              </motion.p>
              

            </div>

            {/* Search Section */}
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="max-w-2xl mx-auto mb-16"
            >
              <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
                <form onSubmit={handleVerification} className="space-y-6">
                  <div className="relative">
                    <label htmlFor="certificateId" className="block text-sm font-semibold text-gray-700 mb-3">
                      Certificate ID
                    </label>
                    <div className="relative">
                      <input
                        id="certificateId"
                        className="w-full pl-4 pr-32 py-4 text-lg border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-gray-50 placeholder-gray-400 text-gray-900 transition-all duration-200"
                        placeholder="Enter certificate ID (e.g., NH2024001)"
                        value={certificateId}
                        onChange={(e) => setCertificateId(e.target.value)}
                        disabled={isLoading}
                      />
                      
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        {certificateId && (
                          <button 
                            type="button" 
                            onClick={() => setCertificateId('')} 
                            className="p-2 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-600 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={isLoading || !certificateId.trim()}
                          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isLoading ? (
                            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                          ) : (
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4" />
                            </svg>
                          )}
                          {isLoading ? 'Verifying...' : 'Verify'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="text-gray-500">
                      💡 Try <code className="px-2 py-1 bg-blue-50 text-blue-700 rounded font-mono">NH2024001</code> for demo
                    </div>
                    <div className="flex items-center text-green-600">
                      <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                      Secure verification
                    </div>
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.95 }} 
                        animate={{ opacity: 1, y: 0, scale: 1 }} 
                        exit={{ opacity: 0, y: -10, scale: 0.95 }}
                        className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3"
                      >
                        <svg className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                        <div>
                          <div className="font-semibold">Verification Failed</div>
                          <div className="text-sm">{error}</div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </form>
              </div>
            </motion.div>



            {/* Results Section */}
            <AnimatePresence>
              {(certificate && isVerified) && (
                <motion.div 
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -40 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16"
                >
                  {/* Certificate Image */}
                  <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
                    <div className="aspect-[3/4] bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
                          <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Certificate Preview</h3>
                        <p className="text-gray-600 text-sm">Certificate ID: {certificate.id}</p>
                        <p className="text-gray-500 text-xs mt-2">Full certificate will be displayed here</p>
                      </div>
                    </div>
                  </div>

                  {/* Certificate Details & Actions */}
                  <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                        <svg className="w-6 h-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Certificate Verified</h3>
                        <p className="text-gray-600">This certificate is authentic and valid</p>
                      </div>
                    </div>

                    <div className="space-y-4 mb-6">
                      <div>
                        <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Recipient</label>
                        <div className="text-lg font-semibold text-gray-900">{certificate.recipientName}</div>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Event</label>
                        <div className="text-lg font-semibold text-gray-900">{certificate.eventName}</div>
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Certificate ID</label>
                        <div className="font-mono text-lg font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-lg inline-block">{certificate.id}</div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Issued</label>
                          <div className="font-semibold text-gray-900">{formatDate(certificate.issueDate)}</div>
                        </div>
                        <div>
                          <label className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Valid Until</label>
                          <div className="font-semibold text-gray-900">{formatDate(certificate.validUntil)}</div>
                        </div>
                      </div>
                    </div>



                    <div className="space-y-4 mb-6">
                      <button
                        onClick={downloadCertificatePdf}
                        disabled={isDownloadingPdf}
                        className="w-full inline-flex items-center justify-center gap-3 bg-blue-600 hover:bg-blue-700 text-white py-4 px-6 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isDownloadingPdf ? (
                          <>
                            <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Generating PDF...
                          </>
                        ) : (
                          <>
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            Download Verified PDF
                          </>
                        )}
                      </button>
                      
                      <button className="w-full inline-flex items-center justify-center gap-3 bg-gray-100 hover:bg-gray-200 text-gray-700 py-4 px-6 rounded-xl font-semibold text-lg transition-all duration-200">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                        </svg>
                        Share Verification Link
                      </button>
                    </div>

                    <div className="pt-6 border-t border-gray-100">
                      <div className="flex items-center justify-center gap-4 text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                          <span>Verified</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                          <span>Secure</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                          <span>Authentic</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <Footer />
      </Layout>
    </div>
  );
};

export default CertificateVerification;