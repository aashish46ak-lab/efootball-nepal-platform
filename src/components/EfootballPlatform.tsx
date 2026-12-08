"use client";
import { SocialLinksEditor } from "./SocialLinksEditor";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Image as ImageIcon,
  Lock,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  Monitor,
  Trash2,
  Trophy,
  Upload,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { BrandCrest } from "./BrandCrest";
import { SocialIcon } from "./SocialIcon";
import { DEFAULT_LOGO_DATA_URI } from "@/lib/default-logo";
import { exportRosterAsPng } from "@/lib/export-png";
import {
  CoreFieldsConfig,
  CustomField,
  CustomFieldType,
  Participant,
  SiteSettings,
  SocialLinkItem,
  SocialPlatform,
  TournamentForm,
} from "@/lib/types";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const CUSTOM_FIELD_TYPES: { type: CustomFieldType; label: string }[] = [
  { type: "text", label: "Text" },
  { type: "number", label: "Number" },
  { type: "long_number", label: "Long Number" },
  { type: "long_text", label: "Long Text / Characters" },
  { type: "dropdown", label: "Dropdown" },
  { type: "file", label: "File / Image" },
];

const SOCIAL_PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: "facebook", label: "Facebook Page" },
  { value: "messenger", label: "Messenger" },
  { value: "instagram", label: "Instagram" },
  { value: "youtube", label: "YouTube" },
  { value: "discord", label: "Discord" },
  { value: "tiktok", label: "TikTok" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "twitter", label: "X / Twitter" },
  { value: "website", label: "Website" },
];

export function EfootballPlatform() {
  // Core Data State
  const [forms, setForms] = useState<TournamentForm[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({
    id: 1,
    org_name: "eFootball Nepal",
    logo_url: null,
    social_links: [],
  });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Auth & PWA State
  const [isAdmin, setIsAdmin] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [pwaHelpOpen, setPwaHelpOpen] = useState(false);
  const [isStandalonePwa, setIsStandalonePwa] = useState(false);

  // Navigation State
  const [adminTab, setAdminTab] = useState<"dashboard" | "builder" | "preview" | "settings">(
    "dashboard"
  );
  const [publicView, setPublicView] = useState<
    | { mode: "home" }
    | { mode: "register"; formId: string }
    | { mode: "list"; formId: string }
  >({ mode: "home" });
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");

  // Form Builder State (Create or Edit)
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [fbTitle, setFbTitle] = useState("");
  const [fbDescription, setFbDescription] = useState("");
  const [fbBannerUrl, setFbBannerUrl] = useState<string>("");
  const [fbQrUrl, setFbQrUrl] = useState<string>("");
  const [fbFee, setFbFee] = useState<string>("");
  const [fbMaxSlots, setFbMaxSlots] = useState<string>("");
  const [fbCoreFields, setFbCoreFields] = useState<CoreFieldsConfig>({
    name: true,
    ingame_name: true,
    payment_status: true,
    email: false,
    phone: false,
  });
  const [fbCustomFields, setFbCustomFields] = useState<CustomField[]>([]);
  const [addFieldDropdownOpen, setAddFieldDropdownOpen] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [uploadingAsset, setUploadingAsset] = useState<string | null>(null);

  // Admin Roster & Add Player State
  const [selectedAdminFormId, setSelectedAdminFormId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [addPlayerModalOpen, setAddPlayerModalOpen] = useState(false);
  const [manualName, setManualName] = useState("");
  const [manualIngame, setManualIngame] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualPaymentStatus, setManualPaymentStatus] = useState<"paid" | "unpaid">("unpaid");
  const [manualCustomAnswers, setManualCustomAnswers] = useState<Record<string, string>>({});
  const [savingPlayer, setSavingPlayer] = useState(false);

  // Public Registration State
  const [regName, setRegName] = useState("");
  const [regIngame, setRegIngame] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regCustomAnswers, setRegCustomAnswers] = useState<Record<string, string>>({});
  const [regPaymentChoice, setRegPaymentChoice] = useState<"pay_later" | "pay_now">("pay_later");
  const [regTransactionId, setRegTransactionId] = useState("");
  const [regScreenshotUrl, setRegScreenshotUrl] = useState("");
  const [submittingReg, setSubmittingReg] = useState(false);
  const [regSuccessCode, setRegSuccessCode] = useState<string | null>(null);

  // Brand & Social Settings State
  const [orgNameInput, setOrgNameInput] = useState("eFootball Nepal");
  const [logoUrlInput, setLogoUrlInput] = useState<string | null>(null);
  const [socialLinksInput, setSocialLinksInput] = useState<SocialLinkItem[]>([]);
  const [newSocialPlatform, setNewSocialPlatform] = useState<SocialPlatform>("facebook");
  const [newSocialName, setNewSocialName] = useState("");
  const [newSocialUrl, setNewSocialUrl] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  // Dynamically sync favicon & og:image in document head when logo changes
  useEffect(() => {
    const activeLogo = settings.logo_url || DEFAULT_LOGO_DATA_URI;
    let iconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
    if (!iconLink) {
      iconLink = document.createElement("link");
      iconLink.rel = "icon";
      document.head.appendChild(iconLink);
    }
    iconLink.href = activeLogo;

    let ogMeta = document.querySelector("meta[property='og:image']") as HTMLMetaElement | null;
    if (!ogMeta) {
      ogMeta = document.createElement("meta");
      ogMeta.setAttribute("property", "og:image");
      document.head.appendChild(ogMeta);
    }
    ogMeta.content = activeLogo;
  }, [settings.logo_url]);

  // Load All Data
  const loadData = useCallback(async () => {
    try {
      const [sessionRes, settingsRes, formsRes, partsRes] = await Promise.all([
        fetch("/api/auth/session", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/forms", { cache: "no-store" }),
        fetch("/api/participants", { cache: "no-store" }),
      ]);

      const sessionData = await sessionRes.json();
      setIsAdmin(Boolean(sessionData.authenticated));

      const settingsData = await settingsRes.json();
      if (settingsData.settings) {
        setSettings(settingsData.settings);
        setOrgNameInput(settingsData.settings.org_name || "eFootball Nepal");
        setLogoUrlInput(settingsData.settings.logo_url || null);
        setSocialLinksInput(settingsData.settings.social_links || []);
      }

      const formsData = await formsRes.json();
      const loadedForms: TournamentForm[] = formsData.forms || [];
      setForms(loadedForms);
      setSelectedAdminFormId((prev) =>
        prev && loadedForms.some((f) => f.id === prev) ? prev : loadedForms[0]?.id || null
      );

      const partsData = await partsRes.json();
      setParticipants(partsData.participants || []);
    } catch {
      notify("error", "Could not connect to database. Check Supabase environment variables.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  // Register Service Worker + Handle PWA Auto-Admin Restore
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      window.location.search.includes("pwa=1");

    setIsStandalonePwa(standalone);

    const restorePwaAdmin = async () => {
      const savedPwaToken = localStorage.getItem("efn_pwa_admin_token");
      const isInstalledFlag = localStorage.getItem("efn_pwa_installed") === "1";

      if ((standalone || isInstalledFlag) && savedPwaToken) {
        try {
          const res = await fetch("/api/auth/pwa-restore", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pwaToken: savedPwaToken }),
          });
          if (res.ok) {
            setIsAdmin(true);
          }
        } catch {
          // Ignore
        }
      }
      await loadData();
    };

    restorePwaAdmin();

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, [loadData]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAddFieldDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // File Upload Helper
  const handleFileUpload = async (
    file: File,
    folder: "brand" | "banners" | "qr" | "player-proofs"
  ): Promise<string | null> => {
    setUploadingAsset(folder);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      return data.url;
    } catch (err: unknown) {
      notify("error", err instanceof Error ? err.message : "Upload failed");
      return null;
    } finally {
      setUploadingAsset(null);
    }
  };

  // Admin Login Submit
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid credentials.");
        return;
      }

      if (data.token) {
        localStorage.setItem("efn_pwa_admin_token", data.token);
      }
      setIsAdmin(true);
      setLoginModalOpen(false);
      setLoginEmail("");
      setLoginPassword("");
      setAdminTab("dashboard");
      notify("success", "Signed in to Admin Dashboard.");
      await loadData();
    } catch {
      setLoginError("Unable to sign in.");
    } finally {
      setLoggingIn(false);
    }
  };

  // Admin Logout
  const handleAdminLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    localStorage.removeItem("efn_pwa_admin_token");
    localStorage.removeItem("efn_pwa_installed");
    setIsAdmin(false);
    setPublicView({ mode: "home" });
    await loadData();
  };

  // PWA Install Trigger
  const handleDownloadPwa = async () => {
    localStorage.setItem("efn_pwa_installed", "1");
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        notify("success", "App installed! Opening the app will auto-open your Admin Dashboard.");
      }
      setDeferredPrompt(null);
    } else {
      setPwaHelpOpen(true);
    }
  };

  // Open Form Builder for New or Edit
  const openCreateBuilder = () => {
    setEditingFormId(null);
    setFbTitle("");
    setFbDescription("");
    setFbBannerUrl("");
    setFbQrUrl("");
    setFbFee("");
    setFbMaxSlots("");
    setFbCoreFields({
      name: true,
      ingame_name: true,
      payment_status: true,
      email: false,
      phone: false,
    });
    setFbCustomFields([]);
    setAdminTab("builder");
  };

  const openEditBuilder = (form: TournamentForm) => {
    setEditingFormId(form.id);
    setFbTitle(form.title);
    setFbDescription(form.description || "");
    setFbBannerUrl(form.banner_url || "");
    setFbQrUrl(form.qr_code_url || "");
    setFbFee(form.registration_fee ? String(form.registration_fee) : "");
    setFbMaxSlots(form.max_slots ? String(form.max_slots) : "");
    setFbCoreFields(form.core_fields);
    setFbCustomFields(form.custom_fields || []);
    setAdminTab("builder");
  };

  const addCustomField = (type: CustomFieldType) => {
    const newField: CustomField = {
      id: `cf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      label: "",
      type,
      required: false,
      placeholder: "",
      options: type === "dropdown" ? ["Option 1", "Option 2"] : undefined,
    };
    setFbCustomFields((prev) => [...prev, newField]);
    setAddFieldDropdownOpen(false);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbTitle.trim()) {
      notify("error", "Please enter a tournament heading.");
      return;
    }

    const cleanedCustom = fbCustomFields
      .filter((f) => f.label.trim() !== "")
      .map((f) => ({
        ...f,
        label: f.label.trim(),
      }));

    setSavingForm(true);
    try {
      const url = editingFormId ? `/api/forms/${editingFormId}` : "/api/forms";
      const method = editingFormId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fbTitle.trim(),
          description: fbDescription.trim() || null,
          banner_url: fbBannerUrl || null,
          qr_code_url: fbQrUrl || null,
          registration_fee: fbFee ? Number(fbFee) : 0,
          max_slots: fbMaxSlots ? Number(fbMaxSlots) : null,
          core_fields: fbCoreFields,
          custom_fields: cleanedCustom,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save form");

      notify("success", editingFormId ? "Tournament updated." : "Tournament published!");
      await loadData();
      if (data.form?.id) setSelectedAdminFormId(data.form.id);
      setAdminTab("dashboard");
    } catch (err: unknown) {
      notify("error", err instanceof Error ? err.message : "Failed to save form");
    } finally {
      setSavingForm(false);
    }
  };

  const toggleFormStatus = async (form: TournamentForm) => {
    const nextStatus = form.status === "active" ? "ended" : "active";
    try {
      const res = await fetch(`/api/forms/${form.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Could not update status");
      notify("success", nextStatus === "ended" ? "Tournament ended." : "Tournament reopened.");
      await loadData();
    } catch {
      notify("error", "Failed to update tournament status.");
    }
  };

  const deleteForm = async (form: TournamentForm) => {
    if (!window.confirm(`Delete "${form.title}" and all its registered players permanently?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/forms/${form.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete form");
      notify("success", "Tournament deleted.");
      await loadData();
    } catch {
      notify("error", "Failed to delete tournament.");
    }
  };

  // Toggle Paid / Unpaid
  const togglePaymentStatus = async (participant: Participant) => {
    const nextStatus = participant.payment_status === "paid" ? "unpaid" : "paid";
    // Optimistic update
    setParticipants((prev) =>
      prev.map((p) => (p.id === participant.id ? { ...p, payment_status: nextStatus } : p))
    );

    try {
      const res = await fetch(`/api/participants/${participant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payment_status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update payment status");
    } catch {
      notify("error", "Could not update payment status.");
      await loadData();
    }
  };

  const deleteParticipant = async (participantId: string) => {
    if (!window.confirm("Remove this player from the list?")) return;
    try {
      const res = await fetch(`/api/participants/${participantId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setParticipants((prev) => prev.filter((p) => p.id !== participantId));
      notify("success", "Player removed.");
    } catch {
      notify("error", "Could not remove player.");
    }
  };

  // Manual Player Add by Admin
  const handleManualAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdminFormId) return;
    setSavingPlayer(true);
    try {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form_id: selectedAdminFormId,
          full_name: manualName,
          ingame_name: manualIngame,
          email: manualEmail,
          phone: manualPhone,
          payment_status: manualPaymentStatus,
          custom_answers: manualCustomAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add player");

      setAddPlayerModalOpen(false);
      setManualName("");
      setManualIngame("");
      setManualEmail("");
      setManualPhone("");
      setManualPaymentStatus("unpaid");
      setManualCustomAnswers({});
      notify("success", "Player added to tournament.");
      await loadData();
    } catch (err: unknown) {
      notify("error", err instanceof Error ? err.message : "Failed to add player");
    } finally {
      setSavingPlayer(false);
    }
  };

  // Public Registration Submit
  const openPublicRegister = (form: TournamentForm) => {
    setRegName("");
    setRegIngame("");
    setRegEmail("");
    setRegPhone("");
    setRegCustomAnswers({});
    setRegPaymentChoice("pay_later");
    setRegTransactionId("");
    setRegScreenshotUrl("");
    setRegSuccessCode(null);
    setPublicView({ mode: "register", formId: form.id });
  };

  const handlePublicRegisterSubmit = async (e: React.FormEvent, form: TournamentForm) => {
    e.preventDefault();
    setSubmittingReg(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form_id: form.id,
          full_name: regName,
          ingame_name: regIngame,
          email: regEmail,
          phone: regPhone,
          custom_answers: regCustomAnswers,
          payment_choice: regPaymentChoice,
          transaction_id: regPaymentChoice === "pay_now" ? regTransactionId : null,
          payment_screenshot_url: regPaymentChoice === "pay_now" ? regScreenshotUrl : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");

      setRegSuccessCode(data.registration_code);
      notify("success", "Registration submitted!");
      await loadData();
    } catch (err: unknown) {
      notify("error", err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmittingReg(false);
    }
  };

  // CSV Export
  const exportCsv = (form: TournamentForm, list: Participant[]) => {
    const headers = [
      "S.N.",
      "Registration ID",
      "Name",
      "Ingame Name",
      ...(form.core_fields.email ? ["Email"] : []),
      ...(form.core_fields.phone ? ["Phone"] : []),
      ...form.custom_fields.map((f) => f.label),
      "Payment Choice",
      "Payment Status",
    ];

    const rows = list.map((p, idx) => [
      idx + 1,
      p.registration_code,
      p.full_name,
      p.ingame_name,
      ...(form.core_fields.email ? [p.email || ""] : []),
      ...(form.core_fields.phone ? [p.phone || ""] : []),
      ...form.custom_fields.map((f) => p.custom_answers?.[f.id] || ""),
      p.payment_choice === "pay_now" ? "Pay Now" : "Pay Later",
      p.payment_status.toUpperCase(),
    ]);

    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${form.slug || "tournament"}-participants.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Save Brand & Social Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          org_name: orgNameInput.trim() || "eFootball Nepal",
          logo_url: logoUrlInput || null,
          social_links: socialLinksInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save settings");
      if (data.settings) setSettings(data.settings);
      notify("success", "Brand & social settings updated.");
    } catch (err: unknown) {
      notify("error", err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const addSocialLink = () => {
    if (!newSocialName.trim() || !newSocialUrl.trim()) {
      notify("error", "Enter both a display name and a URL.");
      return;
    }
    const formattedUrl = newSocialUrl.startsWith("http")
      ? newSocialUrl.trim()
      : `https://${newSocialUrl.trim()}`;
    setSocialLinksInput((prev) => [
      ...prev,
      {
        id: `soc_${Date.now()}`,
        platform: newSocialPlatform,
        name: newSocialName.trim(),
        url: formattedUrl,
      },
    ]);
    setNewSocialName("");
    setNewSocialUrl("");
  };

  // Derived Collections
  const activeForms = useMemo(() => forms.filter((f) => f.status === "active"), [forms]);

  const selectedAdminForm = useMemo(
    () => forms.find((f) => f.id === selectedAdminFormId) || null,
    [forms, selectedAdminFormId]
  );

  const selectedAdminParticipants = useMemo(() => {
    if (!selectedAdminForm) return [];
    return participants.filter((p) => {
      if (p.form_id !== selectedAdminForm.id) return false;
      if (paymentFilter !== "all" && p.payment_status !== paymentFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = p.full_name.toLowerCase().includes(q);
        const matchIngame = p.ingame_name.toLowerCase().includes(q);
        const matchCode = p.registration_code.toLowerCase().includes(q);
        return matchName || matchIngame || matchCode;
      }
      return true;
    });
  }, [participants, selectedAdminForm, paymentFilter, searchQuery]);

  // =========================================================================
  // REUSABLE PUBLIC EXPERIENCE RENDERER (Used on Home & Inside Admin Preview)
  // =========================================================================
  const renderPublicExperience = (isPreviewInsideAdmin = false) => {
    const activeViewForm =
      publicView.mode !== "home"
        ? activeForms.find((f) => f.id === publicView.formId) || null
        : null;

    return (
      <div className="flex flex-col min-h-[70vh] justify-between">
        <div>
          {/* HOME: ACTIVE TOURNAMENT CARDS */}
          {publicView.mode === "home" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-hairline pb-4">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                    Active Tournaments
                  </h1>
                  <p className="text-sm text-slate-400">
                    Register for open competitions or inspect live verified player lists.
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 w-fit">
                  <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                  {activeForms.length} Active
                </span>
              </div>

              {activeForms.length === 0 ? (
                <div className="rounded-2xl border border-hairline bg-slatecard p-12 text-center">
                  <Trophy className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-slate-200">
                    No Active Tournaments Right Now
                  </h3>
                  <p className="text-sm text-slate-400 mt-1">
                    Check back soon when {settings.org_name} opens the next registration.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {activeForms.map((form) => {
                    const count = participants.filter((p) => p.form_id === form.id).length;
                    return (
                      <div
                        key={form.id}
                        className="group rounded-2xl border border-hairline bg-slatecard overflow-hidden flex flex-col justify-between transition hover:border-blue-500/40"
                      >
                        <div>
                          {form.banner_url && (
                            <div className="w-full h-44 bg-graphite overflow-hidden border-b border-hairline">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={form.banner_url}
                                alt={form.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="p-5 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                              <h2 className="text-lg font-bold text-white leading-snug">
                                {form.title}
                              </h2>
                              <span className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                Active
                              </span>
                            </div>

                            {form.description && (
                              <p className="text-sm text-slate-400 line-clamp-2">
                                {form.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-mono text-slate-300">
                              <span className="px-2.5 py-1 rounded-lg bg-graphite border border-hairline">
                                {form.registration_fee > 0
                                  ? `Fee: NPR ${form.registration_fee}`
                                  : "Entry: Free"}
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-graphite border border-hairline">
                                Players: {count}
                                {form.max_slots ? ` / ${form.max_slots}` : ""}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="px-5 pb-5 pt-2 grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => openPublicRegister(form)}
                            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
                          >
                            Register
                          </button>
                          <button
                            type="button"
                            onClick={() => setPublicView({ mode: "list", formId: form.id })}
                            className="w-full py-2.5 px-4 rounded-xl bg-graphite hover:bg-white/10 text-slate-200 border border-hairline text-sm font-semibold transition"
                          >
                            View Lists ({count})
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PUBLIC REGISTRATION VIEW */}
          {publicView.mode === "register" && activeViewForm && (
            <div className="max-w-2xl mx-auto space-y-5">
              <button
                type="button"
                onClick={() => setPublicView({ mode: "home" })}
                className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Tournaments
              </button>

              <div className="rounded-2xl border border-hairline bg-slatecard overflow-hidden">
                {activeViewForm.banner_url && (
                  <div className="w-full h-48 bg-graphite border-b border-hairline">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeViewForm.banner_url}
                      alt={activeViewForm.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-6 sm:p-8 space-y-6">
                  <div className="space-y-2 border-b border-hairline pb-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-2xl font-bold text-white">{activeViewForm.title}</h2>
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/25">
                        {activeViewForm.registration_fee > 0
                          ? `Fee: NPR ${activeViewForm.registration_fee}`
                          : "Free Registration"}
                      </span>
                    </div>
                    {activeViewForm.description && (
                      <p className="text-sm text-slate-300 whitespace-pre-line">
                        {activeViewForm.description}
                      </p>
                    )}
                  </div>

                  {regSuccessCode ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
                      <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                      <h3 className="text-lg font-bold text-white">Registration Confirmed</h3>
                      <p className="text-sm text-slate-300">
                        Your registration ID is{" "}
                        <span className="font-mono font-bold text-emerald-300">
                          {regSuccessCode}
                        </span>
                      </p>
                      <div className="pt-2 flex justify-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setPublicView({ mode: "list", formId: activeViewForm.id })
                          }
                          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
                        >
                          View Player List
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => handlePublicRegisterSubmit(e, activeViewForm)}
                      className="space-y-4"
                    >
                      {activeViewForm.core_fields.name && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            Name <span className="text-rose-400">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="Enter your full name"
                            className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      )}

                      {activeViewForm.core_fields.ingame_name && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            Ingame Name <span className="text-rose-400">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={regIngame}
                            onChange={(e) => setRegIngame(e.target.value)}
                            placeholder="Enter your eFootball ingame name"
                            className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      )}

                      {activeViewForm.core_fields.email && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            Email <span className="text-rose-400">*</span>
                          </label>
                          <input
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="Enter your email"
                            className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      )}

                      {activeViewForm.core_fields.phone && (
                        <div>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            Phone No <span className="text-rose-400">*</span>
                          </label>
                          <input
                            type="tel"
                            required
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="Enter your phone number"
                            className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      )}

                      {/* Dynamic Custom Fields */}
                      {activeViewForm.custom_fields.map((cf) => (
                        <div key={cf.id}>
                          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                            {cf.label} {cf.required && <span className="text-rose-400">*</span>}
                          </label>

                          {cf.type === "long_text" ? (
                            <textarea
                              rows={3}
                              required={cf.required}
                              value={regCustomAnswers[cf.id] || ""}
                              onChange={(e) =>
                                setRegCustomAnswers((prev) => ({
                                  ...prev,
                                  [cf.id]: e.target.value,
                                }))
                              }
                              placeholder={cf.placeholder || `Enter ${cf.label}`}
                              className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                            />
                          ) : cf.type === "dropdown" ? (
                            <select
                              required={cf.required}
                              value={regCustomAnswers[cf.id] || ""}
                              onChange={(e) =>
                                setRegCustomAnswers((prev) => ({
                                  ...prev,
                                  [cf.id]: e.target.value,
                                }))
                              }
                              className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                            >
                              <option value="">Select {cf.label}</option>
                              {(cf.options || []).map((opt, idx) => (
                                <option key={idx} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : cf.type === "file" ? (
                            <div className="space-y-2">
                              <input
                                type="file"
                                accept="image/*"
                                required={cf.required && !regCustomAnswers[cf.id]}
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await handleFileUpload(file, "player-proofs");
                                  if (url) {
                                    setRegCustomAnswers((prev) => ({ ...prev, [cf.id]: url }));
                                  }
                                }}
                                className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-graphite file:text-slate-200"
                              />
                              {regCustomAnswers[cf.id] && (
                                <p className="text-xs text-emerald-400">File uploaded</p>
                              )}
                            </div>
                          ) : (
                            <input
                              type={
                                cf.type === "number" || cf.type === "long_number"
                                  ? "number"
                                  : "text"
                              }
                              required={cf.required}
                              value={regCustomAnswers[cf.id] || ""}
                              onChange={(e) =>
                                setRegCustomAnswers((prev) => ({
                                  ...prev,
                                  [cf.id]: e.target.value,
                                }))
                              }
                              placeholder={cf.placeholder || `Enter ${cf.label}`}
                              className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                            />
                          )}
                        </div>
                      ))}

                      {/* PAY NOW / PAY LATER SWITCH WITH ADMIN QR CODE */}
                      {(activeViewForm.core_fields.payment_status ||
                        activeViewForm.qr_code_url ||
                        activeViewForm.registration_fee > 0) && (
                        <div className="rounded-xl border border-hairline bg-obsidian p-4 space-y-4">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-sm font-semibold text-white">Payment Option</p>
                              <p className="text-xs text-slate-400">
                                Choose Pay Later or toggle Pay Now to scan QR
                              </p>
                            </div>

                            {/* Normal Segmented Switch: Pay Later initially selected */}
                            <div className="inline-flex rounded-xl bg-graphite p-1 border border-hairline">
                              <button
                                type="button"
                                onClick={() => setRegPaymentChoice("pay_later")}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  regPaymentChoice === "pay_later"
                                    ? "bg-blue-600 text-white shadow-sm"
                                    : "text-slate-400 hover:text-white"
                                }`}
                              >
                                Pay Later
                              </button>
                              <button
                                type="button"
                                onClick={() => setRegPaymentChoice("pay_now")}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                  regPaymentChoice === "pay_now"
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "text-slate-400 hover:text-white"
                                }`}
                              >
                                Pay Now
                              </button>
                            </div>
                          </div>

                          {/* QR Code Revealed Only When "Pay Now" is Selected */}
                          {regPaymentChoice === "pay_now" && (
                            <div className="pt-3 border-t border-hairline space-y-4">
                              {activeViewForm.qr_code_url ? (
                                <div className="flex flex-col items-center text-center bg-slatecard rounded-xl p-4 border border-hairline">
                                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">
                                    Scan QR Code to Pay
                                    {activeViewForm.registration_fee > 0
                                      ? ` (NPR ${activeViewForm.registration_fee})`
                                      : ""}
                                  </p>
                                  <div className="bg-white p-2.5 rounded-xl">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={activeViewForm.qr_code_url}
                                      alt="Payment QR Code"
                                      className="w-48 h-48 object-contain"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <p className="text-xs text-amber-400 bg-amber-500/10 border border-amber-500/25 rounded-lg p-3">
                                  Admin has not uploaded a QR image for this form yet. You can
                                  still enter your transaction reference below.
                                </p>
                              )}

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Transaction ID (Optional)
                                  </label>
                                  <input
                                    type="text"
                                    value={regTransactionId}
                                    onChange={(e) => setRegTransactionId(e.target.value)}
                                    placeholder="e.g. TXN982341"
                                    className="w-full rounded-xl bg-slatecard border border-hairline px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-slate-300 mb-1">
                                    Payment Screenshot (Optional)
                                  </label>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const url = await handleFileUpload(file, "player-proofs");
                                      if (url) setRegScreenshotUrl(url);
                                    }}
                                    className="w-full text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-graphite file:text-slate-200"
                                  />
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {isPreviewInsideAdmin ? (
                        <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 px-4 py-3 text-xs text-blue-300">
                          Public Preview Mode: Players submit here (1 submission per IP address).
                        </div>
                      ) : (
                        <button
                          type="submit"
                          disabled={submittingReg || uploadingAsset !== null}
                          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm transition"
                        >
                          {submittingReg ? "Submitting..." : "Submit Registration"}
                        </button>
                      )}
                    </form>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PUBLIC VIEW LISTS TABLE */}
          {publicView.mode === "list" && activeViewForm && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPublicView({ mode: "home" })}
                  className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Tournaments
                </button>
                <button
                  type="button"
                  onClick={() => openPublicRegister(activeViewForm)}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
                >
                  Register Now
                </button>
              </div>

              <div className="rounded-2xl border border-hairline bg-slatecard overflow-hidden">
                <div className="p-5 border-b border-hairline flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">{activeViewForm.title}</h2>
                    <p className="text-xs text-slate-400">Official Registered Player Roster</p>
                  </div>
                  <span className="text-xs font-mono px-3 py-1 rounded-lg bg-graphite border border-hairline text-slate-300">
                    Total:{" "}
                    {participants.filter((p) => p.form_id === activeViewForm.id).length} Players
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-hairline bg-graphite/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-3.5 px-4">S.N.</th>
                        <th className="py-3.5 px-4">Name</th>
                        <th className="py-3.5 px-4">Ingame Name</th>
                        {activeViewForm.custom_fields.map((cf) => (
                          <th key={cf.id} className="py-3.5 px-4">
                            {cf.label}
                          </th>
                        ))}
                        <th className="py-3.5 px-4 text-right">Payment Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline text-sm">
                      {participants
                        .filter((p) => p.form_id === activeViewForm.id)
                        .map((player, index) => (
                          <tr key={player.id} className="hover:bg-white/[0.02]">
                            <td className="py-3.5 px-4 font-mono text-slate-400">
                              {String(index + 1).padStart(2, "0")}
                            </td>
                            <td className="py-3.5 px-4 font-medium text-white">
                              {player.full_name}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-blue-300">
                              {player.ingame_name}
                            </td>
                            {activeViewForm.custom_fields.map((cf) => (
                              <td key={cf.id} className="py-3.5 px-4 text-slate-300">
                                {cf.type === "file" && player.custom_answers?.[cf.id] ? (
                                  <a
                                    href={player.custom_answers[cf.id]}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-blue-400 underline"
                                  >
                                    View File
                                  </a>
                                ) : (
                                  player.custom_answers?.[cf.id] || "—"
                                )}
                              </td>
                            ))}
                            <td className="py-3.5 px-4 text-right">
                              {player.payment_status === "paid" ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                  PAID
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
                                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                                  UNPAID
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}

                      {participants.filter((p) => p.form_id === activeViewForm.id).length === 0 && (
                        <tr>
                          <td
                            colSpan={4 + activeViewForm.custom_fields.length}
                            className="py-10 text-center text-sm text-slate-500"
                          >
                            No players registered yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM LIVE SOCIAL MEDIA NAVBAR (Just Below Form Cards on Home Page) */}
        {settings.social_links && settings.social_links.length > 0 && (
          <div className="mt-10 pt-4">
            <div className="rounded-2xl border border-hairline bg-slatecard/95 backdrop-blur px-4 py-3 flex flex-wrap items-center justify-center gap-2.5 shadow-lg">
              {settings.social_links.map((soc) => (
                <a
                  key={soc.id}
                  href={soc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-graphite hover:bg-white/10 border border-hairline text-xs font-semibold text-slate-200 transition"
                >
                  <SocialIcon platform={soc.platform} className="w-4 h-4" />
                  <span>{soc.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // MAIN SHELL
  // =========================================================================
  return (
    <div className="min-h-screen bg-obsidian text-slate-100 flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl border text-sm font-medium shadow-xl ${
            toast.type === "success"
              ? "bg-slatecard border-emerald-500/40 text-emerald-300"
              : "bg-slatecard border-rose-500/40 text-rose-300"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <XCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-30 border-b border-hairline bg-obsidian/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              if (isAdmin) setAdminTab("dashboard");
              else setPublicView({ mode: "home" });
            }}
            className="flex items-center gap-3 text-left"
          >
            <BrandCrest logoUrl={settings.logo_url} size={38} />
            <div>
              <span className="block text-sm sm:text-base font-bold tracking-tight text-white">
                {settings.org_name}
              </span>
              <span className="block text-[11px] text-slate-400">
                {isAdmin ? "Admin Control Panel" : "Tournament Portal"}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2.5">
            {isAdmin ? (
              <>
                {!isStandalonePwa && (
                  <button
                    type="button"
                    onClick={handleDownloadPwa}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-blue-400 border border-blue-500/30 text-xs font-semibold transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Download App</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-graphite hover:bg-white/10 text-slate-300 border border-hairline text-xs font-semibold transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoginError("");
                  setLoginModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slatecard hover:bg-graphite text-slate-200 border border-hairline text-xs font-semibold transition"
              >
                <Lock className="w-3.5 h-3.5 text-blue-400" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center text-slate-400 gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-500" />
            <p className="text-sm">Loading portal...</p>
          </div>
        ) : !isAdmin ? (
          // PUBLIC VIEWER MODE
          renderPublicExperience(false)
        ) : (
          // ADMIN DASHBOARD MODE
          <div className="space-y-6">
            {/* Admin Sub-Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdminTab("dashboard")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    adminTab === "dashboard"
                      ? "bg-blue-600 text-white"
                      : "bg-slatecard text-slate-300 border border-hairline hover:bg-graphite"
                  }`}
                >
                  Forms & Players ({forms.length})
                </button>
                <button
                  type="button"
                  onClick={openCreateBuilder}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    adminTab === "builder"
                      ? "bg-blue-600 text-white"
                      : "bg-slatecard text-slate-300 border border-hairline hover:bg-graphite"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {editingFormId ? "Edit Form" : "Create Form"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPublicView({ mode: "home" });
                    setAdminTab("preview");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    adminTab === "preview"
                      ? "bg-blue-600 text-white"
                      : "bg-slatecard text-slate-300 border border-hairline hover:bg-graphite"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Public Preview
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab("settings")}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                    adminTab === "settings"
                      ? "bg-blue-600 text-white"
                      : "bg-slatecard text-slate-300 border border-hairline hover:bg-graphite"
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  Logo & Socials
                </button>
              </div>
            </div>

            {/* TAB 1: FORMS & PLAYERS MANAGEMENT */}
            {adminTab === "dashboard" && (
              <div className="space-y-6">
                {forms.length === 0 ? (
                  <div className="rounded-2xl border border-hairline bg-slatecard p-12 text-center space-y-3">
                    <Trophy className="w-10 h-10 text-slate-600 mx-auto" />
                    <h2 className="text-base font-bold text-white">No Tournament Forms Yet</h2>
                    <p className="text-sm text-slate-400 max-w-md mx-auto">
                      Create your first eFootball tournament registration form with custom fields,
                      payment QR code, and live participant tracking.
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={openCreateBuilder}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
                      >
                        <Plus className="w-4 h-4" />
                        Create First Form
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Tournament Form Selector Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {forms.map((form) => {
                        const fCount = participants.filter((p) => p.form_id === form.id).length;
                        const isSelected = selectedAdminForm?.id === form.id;
                        return (
                          <div
                            key={form.id}
                            onClick={() => setSelectedAdminFormId(form.id)}
                            className={`cursor-pointer rounded-2xl border p-4 transition flex flex-col justify-between gap-4 ${
                              isSelected
                                ? "bg-slatecard border-blue-500 ring-1 ring-blue-500/40"
                                : "bg-slatecard border-hairline hover:border-slate-700"
                            }`}
                          >
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-bold text-white text-sm line-clamp-1">
                                  {form.title}
                                </h3>
                                <span
                                  className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                    form.status === "active"
                                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                      : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                                  }`}
                                >
                                  {form.status === "active" ? "Active" : "Ended"}
                                </span>
                              </div>
                              <p className="text-xs font-mono text-slate-400">
                                {fCount} Registered
                                {form.max_slots ? ` / ${form.max_slots} Max` : ""}
                              </p>
                            </div>

                            <div
                              className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-hairline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => openEditBuilder(form)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-graphite hover:bg-white/10 text-xs text-slate-200 border border-hairline"
                              >
                                <Edit3 className="w-3 h-3" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleFormStatus(form)}
                                className="px-2.5 py-1.5 rounded-lg bg-graphite hover:bg-white/10 text-xs text-slate-200 border border-hairline"
                              >
                                {form.status === "active" ? "End Form" : "Reopen"}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteForm(form)}
                                className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-xs text-rose-400 border border-rose-500/25"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Selected Tournament Participant Management Table */}
                    {selectedAdminForm && (
                      <div className="rounded-2xl border border-hairline bg-slatecard overflow-hidden">
                        <div className="p-5 border-b border-hairline flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div>
                            <h2 className="text-lg font-bold text-white">
                              {selectedAdminForm.title} — Players
                            </h2>
                            <p className="text-xs text-slate-400">
                              Toggle Paid/Unpaid switches, add players manually, or export CSV/PNG.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setManualCustomAnswers({});
                                setAddPlayerModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              Add Player
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                exportCsv(selectedAdminForm, selectedAdminParticipants)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-graphite hover:bg-white/10 text-slate-200 border border-hairline text-xs font-semibold"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                              CSV
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                exportRosterAsPng(
                                  selectedAdminForm,
                                  selectedAdminParticipants,
                                  settings.logo_url,
                                  settings.org_name
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-graphite hover:bg-white/10 text-slate-200 border border-hairline text-xs font-semibold"
                            >
                              <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
                              PNG
                            </button>
                          </div>
                        </div>

                        {/* Search & Filter Bar */}
                        <div className="px-5 py-3 bg-obsidian/50 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                          <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search name or ingame ID..."
                              className="w-full rounded-xl bg-slatecard border border-hairline pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 text-xs">
                            {(["all", "paid", "unpaid"] as const).map((status) => (
                              <button
                                key={status}
                                type="button"
                                onClick={() => setPaymentFilter(status)}
                                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition ${
                                  paymentFilter === status
                                    ? "bg-blue-600 text-white"
                                    : "bg-slatecard text-slate-400 border border-hairline hover:text-white"
                                }`}
                              >
                                {status}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-hairline bg-graphite/60 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                <th className="py-3 px-4">S.N.</th>
                                <th className="py-3 px-4">Name</th>
                                <th className="py-3 px-4">Ingame Name</th>
                                {selectedAdminForm.core_fields.email && (
                                  <th className="py-3 px-4">Email</th>
                                )}
                                {selectedAdminForm.core_fields.phone && (
                                  <th className="py-3 px-4">Phone</th>
                                )}
                                {selectedAdminForm.custom_fields.map((cf) => (
                                  <th key={cf.id} className="py-3 px-4">
                                    {cf.label}
                                  </th>
                                ))}
                                <th className="py-3 px-4">Proof</th>
                                <th className="py-3 px-4">Payment Switch</th>
                                <th className="py-3 px-4 text-right">Remove</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-hairline text-sm">
                              {selectedAdminParticipants.map((p, idx) => {
                                const isPaid = p.payment_status === "paid";
                                return (
                                  <tr key={p.id} className="hover:bg-white/[0.02]">
                                    <td className="py-3 px-4 font-mono text-slate-400">
                                      {String(idx + 1).padStart(2, "0")}
                                    </td>
                                    <td className="py-3 px-4 font-medium text-white">
                                      <div>{p.full_name}</div>
                                      <div className="text-[11px] font-mono text-slate-500">
                                        {p.registration_code}
                                      </div>
                                    </td>
                                    <td className="py-3 px-4 font-mono text-blue-300">
                                      {p.ingame_name}
                                    </td>
                                    {selectedAdminForm.core_fields.email && (
                                      <td className="py-3 px-4 text-xs text-slate-300">
                                        {p.email || "—"}
                                      </td>
                                    )}
                                    {selectedAdminForm.core_fields.phone && (
                                      <td className="py-3 px-4 text-xs font-mono text-slate-300">
                                        {p.phone || "—"}
                                      </td>
                                    )}
                                    {selectedAdminForm.custom_fields.map((cf) => (
                                      <td key={cf.id} className="py-3 px-4 text-xs text-slate-300">
                                        {cf.type === "file" && p.custom_answers?.[cf.id] ? (
                                          <a
                                            href={p.custom_answers[cf.id]}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-blue-400 underline"
                                          >
                                            View File
                                          </a>
                                        ) : (
                                          p.custom_answers?.[cf.id] || "—"
                                        )}
                                      </td>
                                    ))}
                                    <td className="py-3 px-4 text-xs">
                                      {p.payment_screenshot_url ? (
                                        <a
                                          href={p.payment_screenshot_url}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-emerald-400 underline"
                                        >
                                          Receipt
                                        </a>
                                      ) : p.transaction_id ? (
                                        <span className="font-mono text-slate-300">
                                          {p.transaction_id}
                                        </span>
                                      ) : (
                                        <span className="text-slate-500">
                                          {p.payment_choice === "pay_now"
                                            ? "Pay Now"
                                            : "Pay Later"}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-3 px-4">
                                      <button
                                        type="button"
                                        onClick={() => togglePaymentStatus(p)}
                                        className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                                          isPaid
                                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/35 hover:bg-emerald-500/25"
                                            : "bg-rose-500/15 text-rose-400 border-rose-500/35 hover:bg-rose-500/25"
                                        }`}
                                      >
                                        <span
                                          className={`w-7 h-4 rounded-full p-0.5 flex items-center transition ${
                                            isPaid ? "bg-emerald-500" : "bg-rose-500/60"
                                          }`}
                                        >
                                          <span
                                            className={`w-3 h-3 rounded-full bg-white transition-transform ${
                                              isPaid ? "translate-x-3" : "translate-x-0"
                                            }`}
                                          />
                                        </span>
                                        {isPaid ? "PAID" : "UNPAID"}
                                      </button>
                                    </td>
                                    <td className="py-3 px-4 text-right">
                                      <button
                                        type="button"
                                        onClick={() => deleteParticipant(p.id)}
                                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}

                              {selectedAdminParticipants.length === 0 && (
                                <tr>
                                  <td
                                    colSpan={8 + selectedAdminForm.custom_fields.length}
                                    className="py-10 text-center text-sm text-slate-500"
                                  >
                                    No players found for this tournament.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* TAB 2: STREAMLINED CHECKBOX FORM BUILDER */}
            {adminTab === "builder" && (
              <form
                onSubmit={handleSaveForm}
                className="max-w-3xl mx-auto rounded-2xl border border-hairline bg-slatecard p-6 sm:p-8 space-y-6"
              >
                <div className="flex items-center justify-between border-b border-hairline pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      {editingFormId ? "Edit Tournament Form" : "Create Tournament Form"}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Configure banner, details, QR payment code, and active registration fields.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAdminTab("dashboard")}
                    className="text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                {/* Banner & QR Code Uploads */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-hairline bg-obsidian p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-200">
                        Tournament Banner (Optional)
                      </span>
                      {fbBannerUrl && (
                        <button
                          type="button"
                          onClick={() => setFbBannerUrl("")}
                          className="text-[11px] text-rose-400"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {fbBannerUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={fbBannerUrl}
                        alt="Banner preview"
                        className="w-full h-28 object-cover rounded-lg border border-hairline"
                      />
                    ) : (
                      <label className="flex flex-col items-center justify-center h-28 rounded-lg border border-dashed border-hairline hover:border-blue-500/50 cursor-pointer text-xs text-slate-400 gap-1.5">
                        <Upload className="w-4 h-4 text-blue-400" />
                        <span>
                          {uploadingAsset === "banners" ? "Uploading..." : "Upload Banner Image"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await handleFileUpload(f, "banners");
                            if (url) setFbBannerUrl(url);
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* QR Code Upload for Pay Now Option */}
                  <div className="rounded-xl border border-hairline bg-obsidian p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                        <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                        Payment QR Code (Optional)
                      </span>
                      {fbQrUrl && (
                        <button
                          type="button"
                          onClick={() => setFbQrUrl("")}
                          className="text-[11px] text-rose-400"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {fbQrUrl ? (
                      <div className="flex items-center justify-center h-28 bg-white rounded-lg p-1.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={fbQrUrl}
                          alt="QR preview"
                          className="h-full object-contain"
                        />
                      </div>
                    ) : (
                      <label className="flex flex-col items-center justify-center h-28 rounded-lg border border-dashed border-hairline hover:border-emerald-500/50 cursor-pointer text-xs text-slate-400 gap-1.5">
                        <QrCode className="w-4 h-4 text-emerald-400" />
                        <span>
                          {uploadingAsset === "qr" ? "Uploading..." : "Upload eSewa / Bank QR"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await handleFileUpload(f, "qr");
                            if (url) setFbQrUrl(url);
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Heading, Fee, Max Slots & Details */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Tournament Heading / Name <span className="text-rose-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={fbTitle}
                      onChange={(e) => setFbTitle(e.target.value)}
                      placeholder="e.g. Nepal Championship Cup 2026"
                      className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                        Registration Fee (NPR — Optional)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={fbFee}
                        onChange={(e) => setFbFee(e.target.value)}
                        placeholder="0 for Free"
                        className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                        Max Player Slots (Optional)
                      </label>
                      <input
                        type="number"
                        min="2"
                        value={fbMaxSlots}
                        onChange={(e) => setFbMaxSlots(e.target.value)}
                        placeholder="Leave empty for unlimited"
                        className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                      Details / Rules (Optional)
                    </label>
                    <textarea
                      rows={3}
                      value={fbDescription}
                      onChange={(e) => setFbDescription(e.target.value)}
                      placeholder="Match rules, prize pool, schedule, or payment notes..."
                      className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Core Field Checkboxes */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Active Registration Fields
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { key: "name", label: "Name" },
                        { key: "ingame_name", label: "Ingame Name" },
                        { key: "payment_status", label: "Payment Status & QR" },
                        { key: "email", label: "Email" },
                        { key: "phone", label: "Phone No" },
                      ] as { key: keyof CoreFieldsConfig; label: string }[]
                    ).map((item) => {
                      const checked = fbCoreFields[item.key];
                      return (
                        <label
                          key={item.key}
                          className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-xs font-semibold transition ${
                            checked
                              ? "bg-blue-600/15 border-blue-500/40 text-white"
                              : "bg-obsidian border-hairline text-slate-400"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setFbCoreFields((prev) => ({
                                ...prev,
                                [item.key]: e.target.checked,
                              }))
                            }
                            className="rounded accent-blue-600"
                          />
                          <span>{item.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Fields + "+ Add New Entry" Type Dropdown */}
                <div className="space-y-3 pt-2 border-t border-hairline">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Custom Entries ({fbCustomFields.length})
                    </span>

                    <div className="relative" ref={dropdownRef}>
                      <button
                        type="button"
                        onClick={() => setAddFieldDropdownOpen((o) => !o)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-graphite hover:bg-white/10 text-xs font-semibold text-blue-400 border border-blue-500/30"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add New Entry
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>

                      {addFieldDropdownOpen && (
                        <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-slatecard border border-hairline shadow-2xl py-1.5 z-20">
                          {CUSTOM_FIELD_TYPES.map((t) => (
                            <button
                              key={t.type}
                              type="button"
                              onClick={() => addCustomField(t.type)}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-200 hover:bg-blue-600/20 hover:text-white transition"
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {fbCustomFields.map((cf, idx) => (
                    <div
                      key={cf.id}
                      className="rounded-xl border border-hairline bg-obsidian p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 rounded bg-graphite text-[10px] font-mono uppercase text-blue-400 border border-hairline">
                          {cf.type.replace("_", " ")}
                        </span>
                        <input
                          type="text"
                          required
                          value={cf.label}
                          onChange={(e) =>
                            setFbCustomFields((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, label: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Field label (e.g. Team Name, Game ID, District)"
                          className="flex-1 rounded-lg bg-slatecard border border-hairline px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                        />
                        <label className="flex items-center gap-1.5 text-xs text-slate-400">
                          <input
                            type="checkbox"
                            checked={cf.required}
                            onChange={(e) =>
                              setFbCustomFields((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, required: e.target.checked } : item
                                )
                              )
                            }
                          />
                          Req
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setFbCustomFields((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {cf.type === "dropdown" && (
                        <input
                          type="text"
                          value={(cf.options || []).join(", ")}
                          onChange={(e) =>
                            setFbCustomFields((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      options: e.target.value
                                        .split(",")
                                        .map((s) => s.trim())
                                        .filter(Boolean),
                                    }
                                  : item
                              )
                            )
                          }
                          placeholder="Comma-separated options (e.g. Solo, Duo, Squad)"
                          className="w-full rounded-lg bg-slatecard border border-hairline px-3 py-1.5 text-xs text-slate-300"
                        />
                      )}
                    </div>
                  ))}
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    type="submit"
                    disabled={savingForm || uploadingAsset !== null}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition"
                  >
                    {savingForm
                      ? "Saving..."
                      : editingFormId
                      ? "Save Changes"
                      : "Publish Form"}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 3: SMALL PUBLIC VIEW INSIDE ADMIN MODE */}
            {adminTab === "preview" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-blue-300 font-medium">
                    <Eye className="w-4 h-4 shrink-0" />
                    <span>
                      Live Public View Preview — Inspect exactly how players see your active forms,
                      QR switch, and roster table.
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 bg-obsidian p-1 rounded-xl border border-hairline">
                    <button
                      type="button"
                      onClick={() => setPreviewViewport("desktop")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        previewViewport === "desktop"
                          ? "bg-blue-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewViewport("mobile")}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        previewViewport === "mobile"
                          ? "bg-blue-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Mobile
                    </button>
                  </div>
                </div>

                <div
                  className={`mx-auto rounded-2xl border border-hairline bg-obsidian p-5 sm:p-6 transition-all ${
                    previewViewport === "mobile" ? "max-w-sm" : "w-full"
                  }`}
                >
                  {renderPublicExperience(true)}
                </div>
              </div>
            )}

            {/* TAB 4: CUSTOM LOGO UPLOAD & SOCIAL MEDIA LINKS */}
            {adminTab === "settings" && (
              <form
                onSubmit={handleSaveSettings}
                className="max-w-2xl mx-auto rounded-2xl border border-hairline bg-slatecard p-6 sm:p-8 space-y-6"
              >
                <div className="border-b border-hairline pb-4">
                  <h2 className="text-lg font-bold text-white">Organization Logo & Social Links</h2>
                  <p className="text-xs text-slate-400">
                    Upload a custom logo (automatically updates header, favicon, OG preview & PNG
                    exports) and add social links shown below home page form cards.
                  </p>
                </div>

                {/* Logo Uploader */}
                <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl border border-hairline bg-obsidian p-4">
                  <BrandCrest logoUrl={logoUrlInput} size={76} />
                  <div className="space-y-2 text-center sm:text-left flex-1">
                    <p className="text-sm font-semibold text-white">Organization Crest / Logo</p>
                    <p className="text-xs text-slate-400">
                      Uses the eFootball NEPAL 2020 crest by default unless you upload a new logo.
                    </p>
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingAsset === "brand" ? "Uploading..." : "Upload New Logo"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await handleFileUpload(f, "brand");
                            if (url) setLogoUrlInput(url);
                          }}
                        />
                      </label>
                      {logoUrlInput && (
                        <button
                          type="button"
                          onClick={() => setLogoUrlInput(null)}
                          className="px-3 py-1.5 rounded-lg bg-graphite text-xs text-slate-300 border border-hairline"
                        >
                          Use Default Crest
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Organization Name */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    value={orgNameInput}
                    onChange={(e) => setOrgNameInput(e.target.value)}
                    className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Social Media Links Manager */}
                <div className="space-y-3 pt-2 border-t border-hairline">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Social Media Links (Live Bar Below Form Cards)
                    </label>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Each link displays its icon and name at the bottom of the home page.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={newSocialPlatform}
                      onChange={(e) => setNewSocialPlatform(e.target.value as SocialPlatform)}
                      className="rounded-xl bg-obsidian border border-hairline px-3 py-2 text-xs text-white"
                    >
                      {SOCIAL_PLATFORMS.map((sp) => (
                        <option key={sp.value} value={sp.value}>
                          {sp.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newSocialName}
                      onChange={(e) => setNewSocialName(e.target.value)}
                      placeholder="Label (e.g. Facebook Page)"
                      className="rounded-xl bg-obsidian border border-hairline px-3 py-2 text-xs text-white"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSocialUrl}
                        onChange={(e) => setNewSocialUrl(e.target.value)}
                        placeholder="https://..."
                        className="flex-1 min-w-0 rounded-xl bg-obsidian border border-hairline px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={addSocialLink}
                        className="px-3 py-2 rounded-xl bg-graphite hover:bg-white/10 text-blue-400 border border-hairline text-xs font-semibold"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  {socialLinksInput.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {socialLinksInput.map((soc) => (
                        <div
                          key={soc.id}
                          className="flex items-center justify-between gap-3 rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SocialIcon platform={soc.platform} className="w-4 h-4 shrink-0" />
                            <span className="font-semibold text-white">{soc.name}</span>
                            <span className="text-slate-500 truncate">{soc.url}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setSocialLinksInput((prev) => prev.filter((s) => s.id !== soc.id))
                            }
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingSettings || uploadingAsset !== null}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold"
                  >
                    {savingSettings ? "Saving..." : "Save Brand & Socials"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </main>

      {/* CLEAN ADMIN LOGIN MODAL (Zero Autofill or Hints) */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-hairline bg-slatecard p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <BrandCrest logoUrl={settings.logo_url} size={32} />
                <h2 className="text-base font-bold text-white">Admin Access</h2>
              </div>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-3.5">
              <div>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Admin email"
                  className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <input
                  type="password"
                  required
                  autoComplete="new-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {loginError && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold transition"
              >
                {loggingIn ? "Signing in..." : "Sign In"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MANUAL ADD PLAYER MODAL */}
      {addPlayerModalOpen && selectedAdminForm && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-hairline bg-slatecard p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-hairline pb-3">
              <h3 className="text-base font-bold text-white">Add Player Manually</h3>
              <button
                type="button"
                onClick={() => setAddPlayerModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleManualAddPlayer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  className="w-full rounded-xl bg-obsidian border border-hairline px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Ingame Name *
                </label>
                <input
                  type="text"
                  required
                  value={manualIngame}
                  onChange={(e) => setManualIngame(e.target.value)}
                  className="w-full rounded-xl bg-obsidian border border-hairline px-3 py-2 text-sm text-white font-mono"
                />
              </div>

              {selectedAdminForm.core_fields.email && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={manualEmail}
                    onChange={(e) => setManualEmail(e.target.value)}
                    className="w-full rounded-xl bg-obsidian border border-hairline px-3 py-2 text-sm text-white"
                  />
                </div>
              )}

              {selectedAdminForm.core_fields.phone && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Phone No
                  </label>
                  <input
                    type="tel"
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    className="w-full rounded-xl bg-obsidian border border-hairline px-3 py-2 text-sm text-white"
                  />
                </div>
              )}

              {selectedAdminForm.custom_fields.map((cf) => (
                <div key={cf.id}>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {cf.label}
                  </label>
                  <input
                    type="text"
                    value={manualCustomAnswers[cf.id] || ""}
                    onChange={(e) =>
                      setManualCustomAnswers((prev) => ({ ...prev, [cf.id]: e.target.value }))
                    }
                    className="w-full rounded-xl bg-obsidian border border-hairline px-3 py-2 text-sm text-white"
                  />
                </div>
              ))}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Payment Status
                </label>
                <select
                  value={manualPaymentStatus}
                  onChange={(e) => setManualPaymentStatus(e.target.value as "paid" | "unpaid")}
                  className="w-full rounded-xl bg-obsidian border border-hairline px-3 py-2 text-sm text-white"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="paid">Paid</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={savingPlayer}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold"
              >
                {savingPlayer ? "Adding..." : "Add to Roster"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PWA INSTALL FALLBACK MODAL */}
      {pwaHelpOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-hairline bg-slatecard p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400" />
                Install eFootball Nepal App
              </h3>
              <button
                type="button"
                onClick={() => setPwaHelpOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your admin session is saved for PWA mode. Add this site to your Home Screen / Apps:
            </p>
            <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4">
              <li>
                <strong className="text-slate-200">Chrome / Edge:</strong> Click the install icon
                in the address bar or menu &rarr; <em>Install App</em>.
              </li>
              <li>
                <strong className="text-slate-200">iPhone / Safari:</strong> Tap <em>Share</em>{" "}
                &rarr; <em>Add to Home Screen</em>.
              </li>
            </ul>
            <p className="text-[11px] text-blue-400">
              Whenever you launch the installed app, it opens directly into your Admin Dashboard
              without asking for login again.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
