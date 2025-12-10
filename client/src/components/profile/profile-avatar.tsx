"use client";

import { useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Loader2, Upload } from "lucide-react";

interface ProfileAvatarProps {
  imageUrl: string;
  fallback: string;
}

export const ProfileAvatar = ({ imageUrl, fallback }: ProfileAvatarProps) => {
  const { user } = useUser();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !user) return;

    const file = e.target.files[0];
    if (!file) return;

    setPreviewUrl(URL.createObjectURL(file));
    setIsUploading(true);

    try {
      await user.setProfileImage({ file });
      toast.success("Avatar updated successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to upload avatar. Please try again.");
    } finally {
      setIsUploading(false);
      setPreviewUrl(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <div className="relative group w-32 h-32">
      <Avatar className="w-32 h-32">
        <AvatarImage src={previewUrl || imageUrl} />
        <AvatarFallback className="text-4xl">{fallback}</AvatarFallback>
      </Avatar>
      <div
        className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        onClick={() => fileInputRef.current?.click()}
      >
        {isUploading ? (
          <Loader2 className="h-8 w-8 text-white animate-spin" />
        ) : (
          <Upload className="h-8 w-8 text-white" />
        )}
      </div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/png, image/jpeg, image/gif, image/webp"
        disabled={isUploading}
      />
    </div>
  );
};
