// client/src/components/file-upload.tsx
"use client";

import { UploadDropzone } from "@/lib/uploadthing";
import Image from "next/image";
import { X, Loader2 } from "lucide-react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { useState } from "react";
import { toast } from "sonner";

interface FileUploadProps {
  onChange: (url?: string) => void;
  value: string;
  endpoint: keyof OurFileRouter;
  onUploadStateChange?: (isUploading: boolean) => void;
}

export const FileUpload = ({
  onChange,
  value,
  endpoint,
  onUploadStateChange,
}: FileUploadProps) => {
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const updateUploading = (nextUploading: boolean) => {
    setIsUploading(nextUploading);
    onUploadStateChange?.(nextUploading);
  };

  const handleRemove = () => {
    setLocalPreview(null);
    updateUploading(false);
    onChange("");
  };

  if (value || localPreview) {
    return (
      <div className="relative h-20 w-20">
        <Image
          fill
          src={localPreview || value}
          alt="Upload"
          className="rounded-full object-cover"
        />
        {isUploading && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full">
            <Loader2 className="h-6 w-6 text-white animate-spin" />
          </div>
        )}
        <button
          onClick={handleRemove}
          className="bg-rose-500 text-white p-1 rounded-full absolute top-0 right-0 shadow-sm"
          type="button"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <UploadDropzone
      endpoint={endpoint}
      config={{
        mode: "auto",
      }}
      onUploadBegin={(files) => {
        updateUploading(true);
        if (Array.isArray(files) && files[0] instanceof File) {
          setLocalPreview(URL.createObjectURL(files[0]));
        }
      }}
      onClientUploadComplete={(res) => {
        updateUploading(false);
        setLocalPreview(null);
        onChange(res?.[0].url);
      }}
      onUploadError={(error: Error) => {
        updateUploading(false);
        setLocalPreview(null);
        toast.error(`Upload failed: ${error.message}`);
      }}
    />
  );
};
