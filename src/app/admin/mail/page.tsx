"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, CheckCircle2, Save } from "lucide-react";
import {
    getMailPreviews,
    getMailSettings,
    updateMailSettings,
    type MailSettingsData,
} from "@/lib/mail-settings-actions";

type Preview = { key: string; label: string; subject: string; html: string };

const card: React.CSSProperties = {
    background: "#ffffff",
    border: "1px solid rgba(0,0,0,0.1)",
    borderRadius: 12,
    padding: 20,
};

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={label}
            onClick={() => onChange(!on)}
            style={{
                width: 48,
                height: 26,
                borderRadius: 999,
                background: on ? "#101010" : "#cbd5e1",
                position: "relative",
                flexShrink: 0,
                border: "none",
                cursor: "pointer",
                transition: "background 0.2s",
            }}
        >
            <span
                style={{
                    position: "absolute",
                    top: 3,
                    left: on ? 25 : 3,
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    background: on ? "#C7F36B" : "#ffffff",
                    transition: "left 0.2s",
                }}
            />
        </button>
    );
}

export default function AdminMailPage() {
    const [settings, setSettings] = useState<MailSettingsData | null>(null);
    const [previews, setPreviews] = useState<Preview[]>([]);
    const [selected, setSelected] = useState<string>("");
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState(false);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        getMailSettings().then(setSettings).catch(() => setError(true));
        getMailPreviews()
            .then((p) => {
                setPreviews(p);
                setSelected(p[0]?.key ?? "");
            })
            .catch(() => setError(true));
    }, []);

    function patch(values: Partial<Pick<MailSettingsData, "teamNotifications" | "visitorConfirmations" | "applicantConfirmations">>) {
        setSettings((prev) => (prev ? { ...prev, ...values } : prev));
        setSaved(false);
    }

    function handleSave() {
        if (!settings) return;
        startTransition(async () => {
            try {
                await updateMailSettings({
                    teamNotifications: settings.teamNotifications,
                    visitorConfirmations: settings.visitorConfirmations,
                    applicantConfirmations: settings.applicantConfirmations,
                });
                setSaved(true);
                setError(false);
            } catch {
                setError(true);
            }
        });
    }

    const current = previews.find((p) => p.key === selected);
    const anyOn = settings ? settings.teamNotifications || settings.visitorConfirmations || settings.applicantConfirmations : false;

    return (
        <div className="p-6 space-y-6 max-w-4xl">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: "#101010" }}>E-posta Ayarları</h1>
                    <p className="text-sm mt-1" style={{ color: "#4b5563" }}>
                        Formlardan gelen kayıtlar her zaman panelde görünür. Burada bu kayıtlar için e-posta gönderilip gönderilmeyeceğini seçersiniz.
                    </p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={isPending || !settings}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg disabled:opacity-50 self-start sm:self-auto"
                    style={{ background: "#101010", color: "#fff" }}
                >
                    <Save size={15} />
                    {isPending ? "Kaydediliyor..." : "Kaydet"}
                </button>
            </div>

            {saved && (
                <div className="flex items-center gap-2 text-sm rounded-lg px-4 py-3" style={{ background: "#ecfdf5", color: "#047857" }}>
                    <CheckCircle2 size={16} /> Ayarlar kaydedildi.
                </div>
            )}
            {error && (
                <div className="flex items-center gap-2 text-sm rounded-lg px-4 py-3" style={{ background: "#fef2f2", color: "#b91c1c" }}>
                    <AlertTriangle size={16} /> İşlem tamamlanamadı. Sayfayı yenileyip tekrar deneyin.
                </div>
            )}
            {settings && !settings.tableReady && (
                <div className="flex items-start gap-2 text-sm rounded-lg px-4 py-3" style={{ background: "#fffbeb", color: "#92400e" }}>
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <span>Bu özelliğin veritabanı tablosu henüz oluşturulmamış. Tablo oluşturulana kadar e-postalar kapalı kalır ve kaydetme çalışmaz.</span>
                </div>
            )}

            {settings && (
                <>
                    <div style={card} className="space-y-5">
                        <div className="flex items-start justify-between gap-6">
                            <div>
                                <p className="font-semibold" style={{ color: "#101010" }}>Ekibe bildirim e-postaları</p>
                                <p className="text-sm mt-1" style={{ color: "#4b5563" }}>
                                    Yeni iletişim mesajı, teklif, randevu, tasarım talebi ve iş başvurusu geldiğinde <strong>{settings.notifyEmail}</strong> adresine bildirim gider. Yanıtla düğmesi doğrudan ziyaretçiye yazar.
                                </p>
                            </div>
                            <Toggle on={settings.teamNotifications} onChange={(v) => patch({ teamNotifications: v })} label="Ekibe bildirim e-postaları" />
                        </div>
                        <div className="h-px" style={{ background: "rgba(0,0,0,0.08)" }} />
                        <div className="flex items-start justify-between gap-6">
                            <div>
                                <p className="font-semibold" style={{ color: "#101010" }}>Ziyaretçiye onay e-postaları</p>
                                <p className="text-sm mt-1" style={{ color: "#4b5563" }}>
                                    İletişim, teklif, randevu ve tasarım talebi formunu dolduran kişiye &quot;talebinizi aldık&quot; e-postası gider; yeni bülten abonelerine karşılama e-postası gönderilir. İş başvuruları bu anahtara bağlı değildir.
                                </p>
                            </div>
                            <Toggle on={settings.visitorConfirmations} onChange={(v) => patch({ visitorConfirmations: v })} label="Ziyaretçiye onay e-postaları" />
                        </div>
                        <div className="h-px" style={{ background: "rgba(0,0,0,0.08)" }} />
                        <div className="flex items-start justify-between gap-6">
                            <div>
                                <p className="font-semibold" style={{ color: "#101010" }}>İş başvurusu sahibine onay e-postası</p>
                                <p className="text-sm mt-1" style={{ color: "#4b5563" }}>
                                    Kariyer sayfasından başvuran kişiye &quot;başvurunuzu aldık&quot; e-postası gider. Diğer onay e-postalarından bağımsız açılıp kapatılır. Ekibe giden iş başvurusu bildirimi ise &quot;Ekibe bildirim&quot; anahtarına bağlıdır.
                                </p>
                            </div>
                            <Toggle on={settings.applicantConfirmations} onChange={(v) => patch({ applicantConfirmations: v })} label="İş başvurusu sahibine onay e-postası" />
                        </div>
                    </div>

                    <div style={card}>
                        <p className="text-sm" style={{ color: "#101010" }}>
                            <strong>Durum:</strong>{" "}
                            {!settings.configured
                                ? "E-posta servisi (Resend) yapılandırılmamış, hiçbir e-posta gönderilemez."
                                : anyOn
                                    ? "Resend bağlı. Seçili e-postalar, kaydettiğiniz anda gönderilmeye başlar."
                                    : "Resend bağlı. Şu anda hiçbir e-posta gönderilmiyor."}
                        </p>
                    </div>
                </>
            )}

            <div style={card} className="space-y-4">
                <div>
                    <p className="font-semibold" style={{ color: "#101010" }}>E-posta önizleme</p>
                    <p className="text-sm mt-1" style={{ color: "#4b5563" }}>
                        Gönderilebilecek tüm e-posta türlerinin örnek verili görünümü. Buradan e-posta gönderilmez.
                    </p>
                </div>
                <select
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-[#101010]"
                    aria-label="E-posta türü"
                >
                    {previews.map((p) => (
                        <option key={p.key} value={p.key}>{p.label}</option>
                    ))}
                </select>
                {current && (
                    <>
                        <p className="text-sm" style={{ color: "#4b5563" }}>
                            Konu: <strong style={{ color: "#101010" }}>{current.subject}</strong>
                        </p>
                        <iframe
                            title={`${current.label} önizleme`}
                            srcDoc={current.html}
                            sandbox=""
                            style={{ width: "100%", height: 640, border: "1px solid rgba(0,0,0,0.1)", borderRadius: 10, background: "#F7F7F7" }}
                        />
                    </>
                )}
            </div>
        </div>
    );
}
