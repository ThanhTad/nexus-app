// src/hooks/use-chat-scroll.ts

import { useEffect, useRef, useState } from "react";

interface UseChatScrollProps {
  // Container chứa các tin nhắn
  containerRef: React.RefObject<HTMLDivElement | null>;
  // Trigger khi có thêm tin nhắn cũ được tải
  isFetchingNextPage: boolean;
}

export const useChatScroll = ({
  containerRef,
  isFetchingNextPage,
}: UseChatScrollProps) => {
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const prevScrollHeightRef = useRef<number>(0);

  // Theo dõi vị trí cuộn của người dùng (có ở dưới cùng hay không)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const threshold = 50; // Khoảng đệm nhỏ
      const atBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        threshold;
      setIsUserAtBottom(atBottom);
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    // Kiểm tra vị trí ban đầu
    handleScroll();

    return () => container.removeEventListener("scroll", handleScroll);
  }, [containerRef]);

  // Giữ nguyên vị trí cuộn khi tải tin nhắn cũ
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (isFetchingNextPage) {
      // Lưu lại chiều cao cũ TRƯỚC KHI tin nhắn mới được thêm vào
      prevScrollHeightRef.current = container.scrollHeight;
    } else if (prevScrollHeightRef.current > 0) {
      // SAU KHI tin nhắn mới đã được thêm vào, điều chỉnh lại vị trí cuộn
      const scrollDifference =
        container.scrollHeight - prevScrollHeightRef.current;
      if (scrollDifference > 0) {
        container.scrollTop += scrollDifference;
      }
      prevScrollHeightRef.current = 0; // Reset
    }
  }, [isFetchingNextPage, containerRef]);

  return { isUserAtBottom, isInitialLoad, setIsInitialLoad };
};
