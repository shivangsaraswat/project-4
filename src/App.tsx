import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { SignedIn, SignedOut, RedirectToSignIn } from "@clerk/clerk-react";
import { Toaster } from "sonner";
import LandingPage from './pages/LandingPage';
import About from './pages/About';
import ImpLinks from './pages/ImpLinks';
import Teams from './pages/Teams';
import HouseCouncil from './pages/HouseCouncil';
import Events from './pages/Events';
import ResourceHub from './pages/ResourceHub';
import WhatsappVerify from './pages/WhatsappVerify';
import CertificateVerification from './pages/CertificateVerification';
import AdminLogin from './adminpages/AdminLogin';
import AdminDashboard from './adminpages/AdminDashboard';
import AdminImportantLinks from './adminpages/AdminImportantLinks';
import AdminResourceHub from './adminpages/AdminResourceHub';
import AdminEvents from "./adminpages/AdminEvents";
import AdminSettings from './adminpages/AdminSetting';
import AdminHouseCouncil from './adminpages/AdminHouseCouncil';
import AdminTeams from './adminpages/AdminTeams';
import AdminCertificatesV2 from './adminpages/AdminCertificatesV2';
import CertificateEditor from './components/CertificateEditor';
import { ThemeProvider } from "./components/ThemeProvider";

function App() {
  return (
    <ThemeProvider>
      <Routes>
        {/* Default route (Landing Page) */}
        <Route path="/home" element={<LandingPage />} />
        
        {/* Redirect from root to home */}
        <Route path="/" element={<Navigate replace to="/home" />} />

        {/* routes */}
        <Route path="/about" element={<About/>} />
        <Route path="/imp-links" element={<ImpLinks />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/house-council" element={<HouseCouncil />} />
        <Route path="/events" element={<Events />} />
        <Route path="/resource-hub" element={<ResourceHub />} />
        <Route path="/whatsapp-verify" element={<WhatsappVerify />} />
        <Route path="/certificate-verification" element={<CertificateVerification />} />
        <Route path="/admin" element={<AdminLogin />} />
        <Route
          path="/admin/dashboard"
          element={
            <>
              <SignedIn>
                <AdminDashboard />
              </SignedIn>
              <SignedOut>
                <RedirectToSignIn redirectUrl="/admin" />
              </SignedOut>
            </>
          }
        />
        <Route path="/admin/important-links" element={<AdminImportantLinks />} />
        <Route path="/admin/resource-hub" element={<AdminResourceHub />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/settings" element={<AdminSettings />} />
        <Route path="/admin/house-council" element={<AdminHouseCouncil />} /> {/* Added House Council route */}
        <Route path="/admin/teams" element={<AdminTeams />} /> {/* Added Teams route */}
        <Route path="/admin/certificates" element={<AdminCertificatesV2 />} /> {/* Added Certificates route (V2) */}
        <Route path="/certificate-editor" element={<CertificateEditor />} /> {/* Certificate Editor route */}
      </Routes>
      <Toaster richColors position="top-right" />
    </ThemeProvider>
  );
}

export default App;