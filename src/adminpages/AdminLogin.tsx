import React from "react";
import { SignIn, useUser } from "@clerk/clerk-react";
import { Navigate } from "react-router-dom";
import { DotPattern } from "../components/magicui/dot-pattern"; // Import DotPattern

const AdminLogin: React.FC = () => {
  const { isSignedIn } = useUser();

  if (isSignedIn) {
    return <Navigate to="/admin/dashboard" />;
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-white overflow-hidden">
      {/* DotPattern background */}
      <div className="absolute inset-0 z-0">
        <DotPattern glow />
      </div>
      {/* Centered SignIn */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full" style={{ marginTop: "-60px" }}>
        <SignIn
          path="/admin"
          routing="path"
          redirectUrl="/admin/dashboard"
          signUpUrl={null} // removes "Sign up" link
          appearance={{
            elements: {
              footerAction: { display: "none" }, // hides the footer entirely
            },
          }}
        />
      </div>
    </div>
  );
};

export default AdminLogin;