"use client";

import { useState, useEffect, useTransition } from "react";
import { Save, Settings, Info, ShieldCheck } from "lucide-react";
import {
    getSiteSettings,
    updateSiteSettings,
    type SiteSettingsData,
} from "@/lib/settings-actions";

type TextSettingKey = {
    [K in keyof SiteSettingsData]: SiteSettingsData[K] extends string ? K : never;
}[keyof SiteSettingsData];

const FIELD_META: {
    key: TextSettingKey;
    label: string;
    hint?: string;
    multiline?: boolean;
}[] = [
    {
        key: "heroTitle",
        label: "Hero Başlık",
        hint: "Gradient vurgu için | kullanın. Örn: Başlık|Vurgulanan Kısım",
    },
    {
        key: "heroSubtitle",
        label: "Hero Alt Metin",
        multiline: true,
    },
    {
        key: "heroPrimaryButton",
        label: "Birincil Buton Metni",
        hint: "Ana CTA butonu (mor/gradient)",
    },
    {
        key: "heroSecondaryButton",
        label: "İkincil Buton Metni",
        hint: "İkinci CTA butonu (şeffaf)",
    },
    {
        key: "homepageIntro",
        label: "Hizmetler Bölümü Giriş Metni",
        multiline: true,
    },
    {
        key: "whyChooseUsTitle",
        label: "Ana Ürün Bölümü Başlığı",
        hint: "Gradient vurgu için | kullanın. Örn: Başlık|Vurgulanan Kısım",
    },
    {
        key: "whyChooseUsText",
        label: "Ana Ürün Bölümü Açıklaması",
        multiline: true,
    },
    {
        key: "homepageCTA",
        label: "CTA Bölümü Başlığı",
        hint: "Gradient vurgu için | kullanın. Örn: Başlık|Vurgulanan Kısım",
    },
];

const inputBase: React.CSSProperties = {
    background: "#f7f7f7",
    border: "1px solid rgba(0,0,0,0.1)",
    borderRadius: 8,
    color: "#101010",
    padding: "10px 14px",
    fontSize: 14,
    width: "100%",
    outline: "none",
    transition: "border-color 0.2s",
};

export default function AdminSettingsPage() {
    const [form, setForm] = useState<SiteSettingsData | null>(null);
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState(false);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        getSiteSettings().then(setForm).catch(() => setError(true));
    }, []);

    function setField(key: TextSettingKey, value: string) {
        setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
        setSaved(false);
    }

    function setMaintenanceMode(value: boolean) {
        setForm((prev) => (prev ? { ...prev, maintenanceModeEnabled: value } : prev));
        setSaved(false);
    }

    function handleSave() {
        if (!form) return;
        startTransition(async () => {
            try {
                await updateSiteSettings(form);
                setSaved(true);
                setError(false);
            } catch {
                setError(true);
            }
        });
    }

    return (
        <div className="p-6 space-y-6 max-w-3xl">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: "#101010" }}>
                        Site Ayarları
                    </h1>
                    <p className="text-sm mt-1" style={{ color: "#4b5563" }}>
                        Ana sayfanın temel metin içeriklerini buradan düzenleyin.
                    </p>
                </div>

                <button
                    onClick={handleSave}
                    disabled={isPending || !form}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-all hover:opacity-90 disabled:opacity-50 self-start sm:self-auto"
                    style={{
                        background: "#101010",
                        color: "#fff",
                    }}
                >
                    <Save size={15} />
                    {isPending ? "Kaydediliyor..." : "Kaydet"}
                </button>
            </div>

            {/* Status messages */}
            {saved && (
                <div
                    className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm"
                    style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)", color: "#047857" }}
                >
                    Değişiklikler kaydedildi ve ana sayfa güncellendi.
                </div>
            )}
            {error && (
                <div
                    className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm"
                    style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "#b91c1c" }}
                >
                    Bir hata oluştu. Lütfen tekrar deneyin.
                </div>
            )}

            {form && (
                <section
                    className="rounded-xl px-6 py-5"
                    style={{
                        background: form.maintenanceModeEnabled
                            ? "rgba(245,158,11,0.10)"
                            : "rgba(16,185,129,0.08)",
                        border: form.maintenanceModeEnabled
                            ? "1px solid rgba(245,158,11,0.28)"
                            : "1px solid rgba(16,185,129,0.24)",
                    }}
                >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div
                                className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                                style={{
                                    background: form.maintenanceModeEnabled
                                        ? "rgba(245,158,11,0.16)"
                                        : "rgba(16,185,129,0.14)",
                                }}
                            >
                                <ShieldCheck
                                    size={17}
                                    style={{
                                        color: form.maintenanceModeEnabled ? "#92400e" : "#047857",
                                    }}
                                />
                            </div>
                            <div>
                                <h2 className="text-base font-semibold" style={{ color: "#101010" }}>
                                    Geliştirme / Bakım Modu
                                </h2>
                                <p className="text-sm mt-1" style={{ color: "#5f6b7a" }}>
                                    Açıkken public ziyaretçiler bakım ekranını görür; admin oturumu olan kullanıcı siteyi normal görüntüler.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => setMaintenanceMode(!form.maintenanceModeEnabled)}
                            className="relative inline-flex items-center w-14 h-7 rounded-full transition-colors focus:outline-none self-start sm:self-auto"
                            style={{
                                background: form.maintenanceModeEnabled ? "#f59e0b" : "#10b981",
                            }}
                            aria-pressed={form.maintenanceModeEnabled}
                            aria-label="Geliştirme bakım modunu değiştir"
                            title={form.maintenanceModeEnabled ? "Bakım modu açık" : "Bakım modu kapalı"}
                        >
                            <span
                                className="inline-block w-5 h-5 bg-white rounded-full shadow transition-transform"
                                style={{
                                    transform: form.maintenanceModeEnabled ? "translateX(30px)" : "translateX(4px)",
                                }}
                            />
                        </button>
                    </div>
                </section>
            )}

            {/* Gradient hint banner */}
            <div
                className="flex items-start gap-3 px-4 py-3 rounded-xl text-sm"
                style={{ background: "rgba(199,243,107,0.45)", border: "1px solid rgba(199,243,107,0.45)", color: "#101010" }}
            >
                <Info size={15} className="mt-0.5 flex-shrink-0" />
                <span>
                    Başlıklarda gradient (renk geçişli) vurgu için <code className="px-1 py-0.5 rounded text-xs" style={{ background: "rgba(199,243,107,0.45)" }}>|</code> karakterini ayraç olarak kullanın.{" "}
                    Örneğin: <code className="px-1 py-0.5 rounded text-xs" style={{ background: "rgba(199,243,107,0.45)" }}>Başlık Metni|Vurgulanan Kısım</code>
                </span>
            </div>

            {/* Form */}
            {!form ? (
                <div
                    className="rounded-xl py-16 text-center text-sm"
                    style={{ background: "#ffffff", border: "1px solid rgba(0,0,0,0.05)", color: "#475569" }}
                >
                    Yükleniyor...
                </div>
            ) : (
                <div
                    className="rounded-xl divide-y"
                    style={{
                        background: "#ffffff",
                        border: "1px solid rgba(0,0,0,0.05)",
                        borderColor: "rgba(0,0,0,0.05)",
                    }}
                >
                    {FIELD_META.map(({ key, label, hint, multiline }) => (
                        <div
                            key={key}
                            className="px-6 py-5"
                            style={{ borderColor: "rgba(0,0,0,0.05)" }}
                        >
                            <div className="flex items-start gap-3 mb-2">
                                <div className="flex-1">
                                    <label
                                        htmlFor={key}
                                        className="block text-sm font-medium"
                                        style={{ color: "#101010" }}
                                    >
                                        {label}
                                    </label>
                                    {hint && (
                                        <p className="text-xs mt-0.5" style={{ color: "#475569" }}>
                                            {hint}
                                        </p>
                                    )}
                                </div>
                                <div
                                    className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                                    style={{ background: "rgba(199,243,107,0.45)" }}
                                >
                                    <Settings size={13} style={{ color: "#101010" }} />
                                </div>
                            </div>

                            {multiline ? (
                                <textarea
                                    id={key}
                                    value={form[key]}
                                    onChange={(e) => setField(key, e.target.value)}
                                    rows={3}
                                    style={{ ...inputBase, resize: "vertical" }}
                                    onFocus={(e) => (e.target.style.borderColor = "rgba(199,243,107,0.45)")}
                                    onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.1)")}
                                />
                            ) : (
                                <input
                                    id={key}
                                    type="text"
                                    value={form[key]}
                                    onChange={(e) => setField(key, e.target.value)}
                                    style={inputBase}
                                    onFocus={(e) => (e.target.style.borderColor = "rgba(199,243,107,0.45)")}
                                    onBlur={(e) => (e.target.style.borderColor = "rgba(0,0,0,0.1)")}
                                />
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Save button — bottom */}
            {form && (
                <div className="flex justify-end">
                    <button
                        onClick={handleSave}
                        disabled={isPending}
                        className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-all hover:opacity-90 disabled:opacity-50"
                        style={{
                            background: "#101010",
                            color: "#fff",
                        }}
                    >
                        <Save size={15} />
                        {isPending ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
                    </button>
                </div>
            )}
        </div>
    );
}
