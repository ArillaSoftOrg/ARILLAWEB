"use client";

import { useRef, useState, DragEvent, ChangeEvent } from "react";
import Image from "next/image";
import { ImagePlus, X, Loader2 } from "lucide-react";

interface Props {
    value: string;
    onChange: (url: string) => void;
}

export default function CloudinaryUpload({ value, onChange }: Props) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState("");

    async function uploadFile(file: File) {
        console.log("UPLOAD BASLADI");

        if (!file.type.startsWith("image/")) {
            setUploadError("Lütfen bir görsel dosyası seçin.");
            return;
        }

        setUploading(true);
        setUploadError("");

        try {
            const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
            const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

            const formData = new FormData();
            formData.append("file", file);
            formData.append("upload_preset", uploadPreset!);

            const res = await fetch(
                `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
                { method: "POST", body: formData }
            );

            if (!res.ok) throw new Error("Yükleme başarısız.");

            const data = await res.json();
            console.log("CLOUDINARY URL:", data.secure_url);
            onChange(data.secure_url);

        } catch {
            setUploadError("Görsel yüklenirken bir hata oluştu.");
        } finally {
            setUploading(false);
        }
    }

    function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (file) uploadFile(file);
        e.target.value = "";
    }

    function handleDrop(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) uploadFile(file);
    }

    function handleDragOver(e: DragEvent<HTMLDivElement>) {
        e.preventDefault();
        setDragging(true);
    }

    function handleDragLeave() {
        setDragging(false);
    }

    function handleRemove() {
        onChange("");
        setUploadError("");
    }

    return (
        <div className="space-y-2">
            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
            />

            {value ? (
                <div className="relative overflow-hidden rounded-xl border border-slate-200">
                    <div className="relative h-48 w-full">
                        <Image
                            src={value}
                            alt="Kapak görseli"
                            fill
                            className="object-cover"
                            unoptimized
                        />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity hover:opacity-100">
                        <button
                            type="button"
                            onClick={() => inputRef.current?.click()}
                            className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-[#101010] backdrop-blur-sm transition hover:bg-white/20"
                        >
                            Değiştir
                        </button>
                        <button
                            type="button"
                            onClick={handleRemove}
                            className="flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/20 px-3 py-1.5 text-xs text-rose-300 backdrop-blur-sm transition hover:bg-rose-500/30"
                        >
                            <X className="h-3 w-3" />
                            Kaldır
                        </button>
                    </div>
                </div>
            ) : (
                <div
                    onClick={() => !uploading && inputRef.current?.click()}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    className={[
                        "flex h-40 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition",
                        dragging
                            ? "border-[#101010] bg-[#C7F36B]/40"
                            : "border-slate-200 bg-white hover:border-black/30 hover:bg-[#C7F36B]/20",
                        uploading ? "cursor-wait" : "",
                    ]
                        .filter(Boolean)
                        .join(" ")}
                >
                    {uploading ? (
                        <>
                            <Loader2 className="h-7 w-7 animate-spin text-[#101010]" />
                            <p className="text-sm text-[#5f6b7a]">Yükleniyor...</p>
                        </>
                    ) : (
                        <>
                            <div className="rounded-xl border border-black/20 bg-[#C7F36B]/40 p-3">
                                <ImagePlus className="h-6 w-6 text-[#101010]" />
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-medium text-[#3d3d3a]">
                                    Görseli buraya sürükle veya{" "}
                                    <span className="text-[#101010]">tıkla</span>
                                </p>
                                <p className="mt-1 text-xs text-[#4b5563]">
                                    PNG, JPG, WEBP — maks. 10 MB
                                </p>
                            </div>
                        </>
                    )}
                </div>
            )}

            {uploadError && (
                <p className="text-xs text-rose-400">{uploadError}</p>
            )}
        </div>
    );
}
