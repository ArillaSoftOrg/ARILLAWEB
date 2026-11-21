"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, FolderKanban } from "lucide-react";
import { getAdminProjects, getProjectCategories, updateProject } from "@/lib/project-actions";
import CloudinaryUpload from "@/components/admin/CloudinaryUpload";
import CloudinaryGalleryUpload from "@/components/admin/CloudinaryGalleryUpload";

export default function EditProjectPage() {
    const router = useRouter();
    const params = useParams();
    const projectId = params.id as string;

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [toast, setToast] = useState<string | null>(null);
    const [categories, setCategories] = useState<Awaited<ReturnType<typeof getProjectCategories>>>([]);

    const [form, setForm] = useState({
        title: "",
        slug: "",
        summary: "",
        content: "",
        coverImage: "",
        gallery: [] as string[],
        videoUrl: "",
        projectUrl: "",
        clientName: "",
        sector: "",
        technologies: "",
        resultMetrics: "",
        kind: "CLIENT_PROJECT" as "LIVE_DEMO" | "DESIGN_CONCEPT" | "CLIENT_PROJECT",
        designCode: "",
        categoryId: "",
        styleTags: "",
        recommendedPages: "",
        featureHighlights: "",
        customizationNote: "",
        sourceDesignUrl: "",
        sortOrder: "0",
        isFeatured: false,
        published: true,
    });

    useEffect(() => {
        async function loadProject() {
            try {
                const [projects, categoryData] = await Promise.all([
                    getAdminProjects(),
                    getProjectCategories(),
                ]);
                setCategories(categoryData);
                const project = projects.find((item) => item.id === projectId);

                if (!project) {
                    setError("Proje bulunamadı.");
                    return;
                }

                setForm({
                    title: project.title ?? "",
                    slug: project.slug ?? "",
                    summary: project.summary ?? "",
                    content: project.content ?? "",
                    coverImage: project.coverImage ?? "",
                    gallery: Array.isArray(project.gallery)
                        ? (project.gallery as string[])
                        : [],
                    videoUrl: project.videoUrl ?? "",
                    projectUrl: project.projectUrl ?? "",
                    clientName: project.clientName ?? "",
                    sector: project.sector ?? "",
                    technologies: Array.isArray(project.technologies)
                        ? project.technologies.join(", ")
                        : "",
                    resultMetrics: project.resultMetrics ?? "",
                    kind: project.kind,
                    designCode: project.designCode ?? "",
                    categoryId: project.categoryId ?? "",
                    styleTags: project.styleTags.join(", "),
                    recommendedPages: project.recommendedPages.join(", "),
                    featureHighlights: project.featureHighlights.join(", "),
                    customizationNote: project.customizationNote ?? "",
                    sourceDesignUrl: project.sourceDesignUrl ?? "",
                    sortOrder: String(project.sortOrder),
                    isFeatured: project.isFeatured ?? false,
                    published: project.published ?? false,
                });
            } catch (err) {
                console.error(err);
                setError("Proje yüklenirken bir hata oluştu.");
            } finally {
                setLoading(false);
            }
        }

        loadProject();
    }, [projectId]);

    function updateField(field: string, value: string | boolean) {
        setForm((prev) => ({
            ...prev,
            [field]: value,
        }));
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError("");

        try {
            await updateProject(projectId, {
                title: form.title,
                slug: form.slug,
                summary: form.summary,
                content: form.content,
                coverImage: form.coverImage || undefined,
                gallery: form.gallery,
                videoUrl: form.videoUrl || undefined,
                projectUrl: form.projectUrl || undefined,
                clientName: form.clientName || undefined,
                sector: form.sector || undefined,
                resultMetrics: form.resultMetrics || undefined,
                kind: form.kind,
                designCode: form.designCode || undefined,
                categoryId: form.categoryId || null,
                styleTags: form.styleTags.split(",").map((item) => item.trim()).filter(Boolean),
                recommendedPages: form.recommendedPages.split(",").map((item) => item.trim()).filter(Boolean),
                featureHighlights: form.featureHighlights.split(",").map((item) => item.trim()).filter(Boolean),
                customizationNote: form.customizationNote || undefined,
                sourceDesignUrl: form.sourceDesignUrl || undefined,
                sortOrder: Number(form.sortOrder) || 0,
                technologies: form.technologies
                    .split(",")
                    .map((item) => item.trim())
                    .filter(Boolean),
                isFeatured: form.isFeatured,
                published: form.published,
            });

            setToast("Proje güncellendi");

            setTimeout(() => {

                router.push("/admin/projects");
                router.refresh();
            }, 800);
        } catch (err) {
            console.error(err);
            setError("Proje güncellenirken bir hata oluştu.");
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-[#08090d] px-6 py-8 text-[#3d3d3a]">
                <div className="mx-auto max-w-4xl">
                    <p className="text-[#4b5563]">Yükleniyor...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#08090d] px-6 py-8 text-[#3d3d3a]">
            {toast && (
                <div
                    className="fixed bottom-6 right-6 px-4 py-3 rounded-lg text-sm font-medium shadow-lg z-50"
                    style={{
                        background: "rgba(16,185,129,0.15)",
                        color: "#047857",
                        border: "1px solid rgba(16,185,129,0.3)",
                    }}
                >
                    {toast}
                </div>
            )}

            <div className="mx-auto max-w-4xl">
                <div className="mb-8 flex items-center justify-between">
                    <div>
                        <Link
                            href="/admin/projects"
                            className="mb-4 inline-flex items-center gap-2 text-sm text-[#4b5563] transition hover:text-[#101010]"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Projelere Dön
                        </Link>

                        <div className="flex items-center gap-3">
                            <div className="rounded-xl border border-black/15 bg-black/5 p-3">
                                <FolderKanban className="h-5 w-5 text-[#0e7490]" />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold text-[#101010]">Projeyi Düzenle</h1>
                                <p className="mt-1 text-sm text-[#4b5563]">
                                    Proje bilgilerini güncelle.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-6 rounded-2xl border border-slate-200 bg-white/[0.03] p-6 shadow-[0_0_0_1px_rgba(0,0,0,0.02)]"
                >
                    <div className="rounded-2xl border border-black/10 bg-black/5 p-5">
                        <h2 className="mb-4 text-lg font-semibold text-[#101010]">Site örneği katalog bilgileri</h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">İçerik türü</label>
                                <select value={form.kind} onChange={(e) => setForm((prev) => ({ ...prev, kind: e.target.value as typeof form.kind }))} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]">
                                    <option value="CLIENT_PROJECT">Yayınlanmış Proje</option>
                                    <option value="LIVE_DEMO">Canlı Demo</option>
                                    <option value="DESIGN_CONCEPT">Tasarım Konsepti</option>
                                </select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">Tasarım kodu</label>
                                <input value={form.designCode} onChange={(e) => updateField("designCode", e.target.value.toUpperCase())} placeholder="PET-01" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">Sektör kategorisi</label>
                                <select value={form.categoryId} onChange={(e) => updateField("categoryId", e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]">
                                    <option value="">Kategori seçilmedi</option>
                                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">Sıralama</label>
                                <input type="number" value={form.sortOrder} onChange={(e) => updateField("sortOrder", e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                            </div>
                        </div>
                        <div className="mt-4 space-y-4">
                            <input value={form.styleTags} onChange={(e) => updateField("styleTags", e.target.value)} placeholder="Stil etiketleri: Modern, Minimal, Premium" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                            <input value={form.recommendedPages} onChange={(e) => updateField("recommendedPages", e.target.value)} placeholder="Önerilen sayfalar: Ana Sayfa, Hizmetler, İletişim" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                            <input value={form.featureHighlights} onChange={(e) => updateField("featureHighlights", e.target.value)} placeholder="Özellikler: Online randevu, Galeri, WhatsApp" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                            <textarea value={form.customizationNote} onChange={(e) => updateField("customizationNote", e.target.value)} placeholder="Neleri değiştirebiliriz?" className="min-h-24 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                            <input value={form.sourceDesignUrl} onChange={(e) => updateField("sourceDesignUrl", e.target.value)} placeholder="Admin için Figma / Stitch kaynak bağlantısı" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010]" />
                        </div>
                    </div>
                    <div className="grid gap-6 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                                Proje Başlığı
                            </label>
                            <input
                                type="text"
                                value={form.title}
                                onChange={(e) => updateField("title", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                                required
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                                Slug
                            </label>
                            <input
                                type="text"
                                value={form.slug}
                                onChange={(e) => updateField("slug", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                            Kısa Açıklama
                        </label>
                        <textarea
                            value={form.summary}
                            onChange={(e) => updateField("summary", e.target.value)}
                            className="min-h-[110px] w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                            Proje İçeriği
                        </label>
                        <textarea
                            value={form.content}
                            onChange={(e) => updateField("content", e.target.value)}
                            className="min-h-[180px] w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                            required
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                            Kapak Görseli
                        </label>
                        <CloudinaryUpload
                            value={form.coverImage}
                            onChange={(url) => updateField("coverImage", url)}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                            Müşteri / Marka
                        </label>
                        <input
                            type="text"
                            value={form.clientName}
                            onChange={(e) => updateField("clientName", e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                            Galeri Görselleri
                        </label>
                        <CloudinaryGalleryUpload
                            value={form.gallery}
                            onChange={(urls) => setForm((prev) => ({ ...prev, gallery: urls }))}
                        />
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                                Video URL
                            </label>
                            <input
                                type="text"
                                value={form.videoUrl}
                                onChange={(e) => updateField("videoUrl", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                                placeholder="https://youtube.com/watch?v=..."
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                                Proje URL
                            </label>
                            <input
                                type="text"
                                value={form.projectUrl}
                                onChange={(e) => updateField("projectUrl", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                                placeholder="https://proje-sitesi.com"
                            />
                        </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                                Sektör
                            </label>
                            <input
                                type="text"
                                value={form.sector}
                                onChange={(e) => updateField("sector", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                                Sonuç / Metrikler
                            </label>
                            <input
                                type="text"
                                value={form.resultMetrics}
                                onChange={(e) => updateField("resultMetrics", e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-[#3d3d3a]">
                            Teknolojiler
                        </label>
                        <input
                            type="text"
                            value={form.technologies}
                            onChange={(e) => updateField("technologies", e.target.value)}
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-[#101010] outline-none transition focus:border-[#101010]"
                        />
                        <p className="mt-2 text-xs text-[#4b5563]">Virgülle ayırarak yaz.</p>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2">
                        <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                            <input
                                type="checkbox"
                                checked={form.isFeatured}
                                onChange={(e) => updateField("isFeatured", e.target.checked)}
                            />
                            <span className="text-sm text-[#3d3d3a]">Öne çıkan proje</span>
                        </label>

                        <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                            <input
                                type="checkbox"
                                checked={form.published}
                                onChange={(e) => updateField("published", e.target.checked)}
                            />
                            <span className="text-sm text-[#3d3d3a]">Yayında</span>
                        </label>
                    </div>

                    {error && (
                        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                            {error}
                        </div>
                    )}

                    <div className="flex items-center justify-end gap-3 pt-4">
                        <Link
                            href="/admin/projects"
                            className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-[#3d3d3a] transition hover:bg-black/5"
                        >
                            İptal
                        </Link>
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl bg-[#101010] hover:bg-[#2a2a28] px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {saving ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
