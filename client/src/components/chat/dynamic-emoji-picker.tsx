// src/components/chat/dynamic-emoji-picker.tsx
"use client";

import { useTheme } from "next-themes";
import EmojiPicker, { Theme } from "emoji-picker-react";

interface DynamicEmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
}

const CustomEmojiPicker = ({ onEmojiSelect }: DynamicEmojiPickerProps) => {
  const { resolvedTheme } = useTheme();

  const theme = resolvedTheme === "dark" ? Theme.DARK : Theme.LIGHT;

  return (
    <EmojiPicker
      theme={theme}
      onEmojiClick={(emojiData) => onEmojiSelect(emojiData.emoji)}
      height="100%"
      width="100%"
      searchDisabled
      previewConfig={{
        showPreview: false,
      }}
      lazyLoadEmojis={true}
      skinTonesDisabled={true}
    />
  );
};

export default CustomEmojiPicker;
