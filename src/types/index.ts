export interface SocialLink {
  platform: string;
  url: string;
  icon: string;
}

export interface LinkButton {
  id: string;
  title: string;
  url: string;
  description?: string;
  icon?: string;
  featured?: boolean;
}

export interface ProfileConfig {
  name: string;
  bio: string;
  profileImage: string;
  backgroundType: 'gradient' | 'image';
  backgroundValue: string;
  socialLinks: SocialLink[];
  links: LinkButton[];
  contactEmail: string;
  enableAnalytics: boolean;
  enableQRCode: boolean;
}

export interface AnalyticsData {
  totalViews: number;
  linkClicks: Record<string, number>;
  lastUpdated: string;
}

// Certificate Template Types
export interface TemplatePlaceholder {
  key: string;
  type: 'text' | 'qrcode';
  label: string;
  required?: boolean;
}

export interface FabricTemplate {
  id: string;
  title: string;
  description?: string;
  templateCode?: string;
  fabricJson?: any;
  canvasSize?: { width: number; height: number };
  backgroundImageUrl?: string;
  previewImageUrl?: string;
  placeholders?: TemplatePlaceholder[];
  createdBy?: string;
  createdAt?: string;
  // Keep snake_case versions for API compatibility
  template_code?: string;
  fabric_json?: any;
  canvas_size?: { width: number; height: number };
  background_image_url?: string;
  preview_image_url?: string;
  created_by?: string;
  created_at?: string;
}

export interface CertificateFormData {
  templateId: string;
  recipientName: string;
  recipientEmail: string;
  position: string;
  tenure?: string;
  [key: string]: string | undefined;
}

export interface GeneratedCertificate {
  id: string;
  templateId?: string;
  templateTitle?: string;
  recipientName: string;
  recipientEmail: string;
  position: string;
  tenure?: string;
  issueDate: string;
  issuedBy: string;
  status: string;
  certificateImageUrl?: string;
  certificatePdfUrl?: string;
  createdAt: string;
  // Keep snake_case versions for API compatibility
  template_id?: string;
  recipient_name?: string;
  recipient_email?: string;
  recipient_position?: string;
  issue_date?: string;
  issued_by?: string;
  certificate_image_url?: string;
  certificate_pdf_url?: string;
  dynamic_values?: Record<string, string>;
  created_at?: string;
}