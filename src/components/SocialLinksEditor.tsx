"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { SocialIcon } from "./SocialIcon";
import { SocialLinkItem, SocialPlatform } from "@/lib/types";

const DIRECT_PLATFORMS: {
  platform: SocialPlatform;
  defaultName: string;
  placeholder: string;
}[] = [
  { platform: "facebook", defaultName: "Facebook Page", placeholder: "https://facebook.com/..." },
  { platform: "messenger" as SocialPlatform, defaultName: "Messenger", placeholder: "https://m.me/..." },
  { platform: "discord" as SocialPlatform, defaultName: "Discord", placeholder: "https://discord.gg/..." },
  { platform: "instagram", defaultName: "Instagram", placeholder: "https://instagram.com/..." },
  { platform: "youtube", defaultName: "YouTube", placeholder: "https://youtube.com/@..." },
];

const EXTRA_PLATFORMS: { value: SocialPlatform; label: string }[] = [
  { value: "whatsapp", label: "WhatsApp" },
  { value: "tiktok", label: "TikTok" },
  { value: "twitter", label: "X / Twitter" },
  { value: "website", label: "Website / Link" },
  { value: "facebook", label: "Facebook Group" },
  { value: "messenger" as SocialPlatform, label: "Messenger" },
  { value: "discord" as SocialPlatform, label: "Discord" },
];

export function SocialLinksEditor({
  links,
  onChange,
}: {
  links: SocialLinkItem[];
  onChange: (next: SocialLinkItem[]) => void;
}) {
  const handleDirectChange = (
    platform: SocialPlatform,
    defaultName: string,
    rawUrl: string
  ) => {
    const presetId = `preset_${platform}`;
    const others = links.filter(
      (item) =>
        item.id !== presetId &&
        !(item.platform === platform && !item.id.startsWith("custom_"))
    );

    if (!rawUrl.trim()) {
      onChange(others);
      return;
    }

    const existing = links.find(
      (item) => item.id === presetId || item.platform === platform
    );

    onChange([
      ...others,
      {
        id: presetId,
        platform,
        name: existing?.name || defaultName,
        url: rawUrl,
      },
    ]);
  };

  const customExtras = links.filter((item) => item.id.startsWith("custom_"));

  const addCustomRow = () => {
    onChange([
      ...links,
      {
        id: `custom_${Date.now()}`,
        platform: "whatsapp",
        name: "WhatsApp",
        url: "",
      },
    ]);
  };

  const updateCustomRow = (id: string, patch: Partial<SocialLinkItem>) => {
    onChange(
      links.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  return (
    <div className="space-y-3 pt-2 border-t border-hairline">
      <div className="flex items-center justify-between">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
            Social Media Links (Live Bar Below Form Cards)
          </label>
          <p className="text-xs text-slate-400 mt-0.5">
            Link halne bittikai home page ko tala logo ra naam aafai dekhinchha.
          </p>
        </div>
        <button
          type="button"
          onClick={addCustomRow}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-graphite hover:bg-white/10 text-blue-400 border border-blue-500/30 text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Other
        </button>
      </div>

      <div className="space-y-2">
        {DIRECT_PLATFORMS.map((preset) => {
          const current = links.find(
            (l) =>
              l.id === `preset_${preset.platform}` ||
              (l.platform === preset.platform && !l.id.startsWith("custom_"))
          );
          return (
            <div
              key={preset.platform}
              className="flex items-center gap-2.5 rounded-xl bg-obsidian border border-hairline px-3 py-2"
            >
              <div className="flex items-center gap-2 w-36 shrink-0">
                <SocialIcon platform={preset.platform} className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold text-slate-200">
                  {preset.defaultName}
                </span>
              </div>
              <input
                type="text"
                value={current?.url || ""}
                onChange={(e) =>
                  handleDirectChange(preset.platform, preset.defaultName, e.target.value)
                }
                placeholder={preset.placeholder}
                className="flex-1 min-w-0 bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      {customExtras.length > 0 && (
        <div className="space-y-2 pt-1">
          {customExtras.map((extra) => (
            <div
              key={extra.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl bg-obsidian border border-hairline p-2.5"
            >
              <select
                value={extra.platform}
                onChange={(e) =>
                  updateCustomRow(extra.id, { platform: e.target.value as SocialPlatform })
                }
                className="sm:col-span-3 rounded-lg bg-slatecard border border-hairline px-2.5 py-1.5 text-xs text-white"
              >
                {EXTRA_PLATFORMS.map((ep) => (
                  <option key={ep.value} value={ep.value}>
                    {ep.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={extra.name}
                onChange={(e) => updateCustomRow(extra.id, { name: e.target.value })}
                placeholder="Display Name"
                className="sm:col-span-3 rounded-lg bg-slatecard border border-hairline px-2.5 py-1.5 text-xs text-white"
              />
              <input
                type="text"
                value={extra.url}
                onChange={(e) => updateCustomRow(extra.id, { url: e.target.value })}
                placeholder="https://..."
                className="sm:col-span-5 rounded-lg bg-slatecard border border-hairline px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => onChange(links.filter((l) => l.id !== extra.id))}
                className="sm:col-span-1 justify-self-end text-slate-500 hover:text-rose-400 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
