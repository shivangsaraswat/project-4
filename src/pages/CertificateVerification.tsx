import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Layout from '../components/Layout';
import Footer from '../components/ui/Footer';
import { generateCertificatePDF } from '../utils/pdfGenerator';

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
    recipientName: 'John Doe',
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
        return;
      }

      // If not found locally, try the backend API
      const response = await fetch(`http://localhost:5050/api/certificates/verify/${certificateId}`);
      
      if (response.ok) {
        const data = await response.json();
        setCertificate(data.certificate);
        setIsVerified(data.isValid);
      } else if (response.status === 404) {
        setError('Certificate not found. Please check the ID and try again.');
        setCertificate(null);
        setIsVerified(false);
      } else {
        throw new Error('Verification service unavailable');
      }
    } catch (error) {
      console.error('Verification error:', error);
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
      // Fetch additional certificate data from backend
      const response = await fetch(`http://localhost:5050/api/certificates/${certificate.id}`);
      if (!response.ok) throw new Error('Failed to fetch certificate details');
      
      const certData = await response.json();
      
      // Fetch template data
      const templateResponse = await fetch(`http://localhost:5050/api/templates/${certData.templateId}`);
      if (!templateResponse.ok) throw new Error('Failed to fetch template details');
      
      const templateData = await templateResponse.json();

      const certificateData = {
        recipientName: certData.recipientName,
        position: certData.position,
        tenure: certData.tenure,
        certificateId: certData.id,
        description: templateData.description
          .replace(/{position}/g, certData.position)
          .replace(/{tenure}/g, certData.tenure),
        templateImageUrl: templateData.templateImageUrl,
        placeholders: certData.finalPlaceholders || templateData.placeholders
      };

      await generateCertificatePDF(certificateData, `certificate-${certificate.id}.pdf`);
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
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-purple-50/40">
      <Layout>
        <div className="pt-24 pb-20">
          <div className="max-w-6xl mx-auto px-6">
            {/* Hero */}
            <div className="flex flex-col lg:flex-row items-start gap-8 mb-12">
              <div className="flex-1">
                <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-purple-100 to-pink-50 text-purple-700 text-sm font-semibold mb-5 shadow-sm">
                  <svg className="w-3 h-3 mr-2 text-purple-600" viewBox="0 0 8 8" fill="currentColor"><circle cx="4" cy="4" r="4"/></svg>
                  Certificate Verification
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-4">
                  Verify your certificate instantly
                </h1>
                <p className="text-lg text-gray-700 max-w-2xl">Enter a certificate ID to validate authenticity, view issuance details and download a verified copy. Secure, fast and verifiable.</p>
              </div>

              <div className="w-full lg:w-96">
                <div className="bg-white/80 backdrop-blur-sm border border-white/30 rounded-2xl shadow-md p-5">
                  <form onSubmit={handleVerification} className="space-y-4">
                    <label htmlFor="certificateId" className="sr-only">Certificate ID</label>
                    <div className="relative">
                      <input
                        id="certificateId"
                        className="w-full pr-36 pl-4 py-3 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-transparent bg-white/40 placeholder-gray-400 text-gray-700"
                        placeholder="e.g., NH2024001"
                        value={certificateId}
                        onChange={(e) => setCertificateId(e.target.value)}
                        disabled={isLoading}
                        aria-label="Certificate ID"
                      />

                      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        {certificateId && (
                          <button type="button" onClick={() => setCertificateId('')} className="text-sm px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700">
                            Clear
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={isLoading}
                          className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow hover:scale-[1.02] transition-transform disabled:opacity-60"
                        >
                          {isLoading ? (
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle></svg>
                          ) : (
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          )}
                          <span>{isLoading ? 'Verifying' : 'Verify'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="text-xs text-gray-600">Tip: Try <span className="font-mono text-purple-700">NH2024001</span> for a demo verification.</div>

                    <AnimatePresence>
                      {error && (
                        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-2 p-3 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm">
                          {error}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </form>
                </div>
              </div>
            </div>

            {/* Main content: preview + details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Certificate preview */}
              <div className="lg:col-span-1">
                <AnimatePresence>
                  {certificate && isVerified ? (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="p-1 rounded-3xl bg-gradient-to-br from-white to-white/70 shadow-[0_8px_30px_rgba(15,15,15,0.08)]">
                      <div className={`rounded-2xl overflow-hidden border border-gray-100 bg-white`}>
                        <div className={`p-6 bg-gradient-to-r ${getCertificateTypeColor(certificate.certificateType)} text-white`}> 
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                                  <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                                </div>
                                <div>
                                  <div className="text-sm text-gray-700">Verified</div>
                                  <div className="text-lg font-bold leading-tight text-gray-900">{certificate.recipientName}</div>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="text-right text-sm text-gray-700">{certificate.eventName}</div>
                            </div>
                          </div>
                        </div>

                        <div className="p-5">
                          <div className="text-sm text-gray-700 mb-3">Certificate ID</div>
                          <div className="font-mono font-semibold text-purple-700 break-words">{certificate.id}</div>

                          <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-gray-700">
                            <div>
                              <div className="text-xs text-gray-600">Issue</div>
                              <div className="font-medium">{formatDate(certificate.issueDate)}</div>
                            </div>
                            <div>
                              <div className="text-xs text-gray-600">Valid Until</div>
                              <div className="font-medium">{formatDate(certificate.validUntil)}</div>
                            </div>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(certificate.status).bg} ${getStatusColor(certificate.status).text} ring-1 ${getStatusColor(certificate.status).ring}`}>
                                {certificate.status.toUpperCase()}
                              </span>
                              <span className="text-xs text-gray-700">{certificate.certificateType}</span>
                            </div>

                            <div className="flex gap-2">
                              <button 
                                onClick={downloadCertificatePdf}
                                disabled={isDownloadingPdf}
                                className="px-3 py-1 rounded-lg bg-white border border-gray-100 text-sm text-gray-700 shadow-sm hover:shadow disabled:opacity-50"
                              >
                                {isDownloadingPdf ? 'Generating...' : 'Download PDF'}
                              </button>
                              <button className="px-3 py-1 rounded-lg bg-transparent border border-gray-100 text-sm text-gray-700 hover:bg-gray-50">Share</button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="p-1 rounded-3xl bg-gradient-to-br from-white to-white/70 shadow-[0_8px_30px_rgba(15,15,15,0.04)]">
                      <div className="rounded-2xl overflow-hidden border border-dashed border-gray-100 p-8 text-center bg-white">
                        <svg className="mx-auto mb-4 w-12 h-12 text-gray-300" viewBox="0 0 24 24" fill="none"><path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        <div className="text-gray-700 font-medium">No certificate selected</div>
                        <div className="text-sm text-gray-600 mt-2">Enter a certificate ID to preview verified certificate</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Details panel */}
              <div className="lg:col-span-2">
                <AnimatePresence>
                  {certificate && isVerified ? (
                    <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} className="space-y-6">
                      <div className="p-6 bg-white/80 border border-white/30 rounded-2xl shadow-md">
                        <h2 className="text-2xl font-bold text-gray-900 mb-4">Certificate Details</h2>
                        
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="text-sm text-gray-600 mb-1">Recipient Name</div>
                              <div className="font-semibold text-gray-900">{certificate.recipientName}</div>
                            </div>
                            <div>
                              <div className="text-sm text-gray-600 mb-1">Event Name</div>
                              <div className="font-semibold text-gray-900">{certificate.eventName}</div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="text-sm text-gray-600 mb-1">Issue Date</div>
                              <div className="font-semibold text-gray-900">{formatDate(certificate.issueDate)}</div>
                            </div>
                            <div>
                              <div className="text-sm text-gray-600 mb-1">Valid Until</div>
                              <div className="font-semibold text-gray-900">{formatDate(certificate.validUntil)}</div>
                            </div>
                          </div>

                          <div>
                            <div className="text-sm text-gray-600 mb-1">Certificate ID</div>
                            <div className="font-mono font-semibold text-purple-700">{certificate.id}</div>
                          </div>

                          {certificate.description && (
                            <div>
                              <div className="text-sm text-gray-600 mb-1">Description</div>
                              <div className="text-gray-900">{certificate.description}</div>
                            </div>
                          )}
                        </div>

                        <div className="mt-6 pt-6 border-t border-gray-100 flex justify-center">
                          <button 
                            onClick={downloadCertificatePdf}
                            disabled={isDownloadingPdf}
                            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 px-6 rounded-xl font-semibold hover:shadow-lg transition-transform disabled:opacity-50"
                          > 
                            {isDownloadingPdf ? (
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
                                Download Verified Copy
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} className="p-8 bg-white/40 border border-dashed border-gray-100 rounded-2xl text-center">
                      <svg className="mx-auto mb-4 w-12 h-12 text-gray-300" viewBox="0 0 24 24" fill="none"><path d="M12 8v4l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5"/></svg>
                      <div className="text-gray-700 font-medium mb-2">No certificate verified yet</div>
                      <div className="text-sm text-gray-600">Enter a certificate ID above to see detailed verification results and download options</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </Layout>
    </div>
  );
};

export default CertificateVerification;
