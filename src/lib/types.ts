export type CustomFieldType =
  | "text"
  | "number"
  | "long_number"
  | "long_text"
  | "dropdown"
  | "file";

export interface CustomField {
  id: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface CoreFieldsConfig {
  name: boolean;
  ingame_name: boolean;
  payment_status: boolean;
  email: boolean;
  phone: boolean;
}

export interface TournamentForm {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  banner_url: string | null;
  qr_code_url: string | null;
  registration_fee: number;
  max_slots: number | null;
  status: "active" | "ended";
  core_fields: CoreFieldsConfig;
  custom_fields: CustomField[];
  created_at: string;
  updated_at?: string;
}

export interface Participant {
  id: string;
  form_id: string;
  registration_code: string;
  full_name: string;
  ingame_name: string;
  email?: string | null;
  phone?: string | null;
  custom_answers: Record<string, string>;
  payment_choice: "pay_now" | "pay_later";
  payment_status: "paid" | "unpaid";
  transaction_id?: string | null;
  payment_screenshot_url?: string | null;
  submitter_ip?: string;
  added_by_admin?: boolean;
  created_at: string;
}

export type SocialPlatform =
  | "facebook"
  | "messenger"
  | "instagram"
  | "youtube"
  | "discord"
  | "tiktok"
  | "whatsapp"
  | "twitter"
  | "website";

export interface SocialLinkItem {
  id: string;
  platform: SocialPlatform;
  name: string;
  url: string;
}

export interface SiteSettings {
  id: number;
  org_name: string;
  logo_url: string | null;
  social_links: SocialLinkItem[];
}
