import {
  ChatHeaderSkeleton,
  ChatInputSkeleton,
  ChatMessagesSkeleton,
} from "@/components/chat/chat-loading-skeleton";

const ChannelIdLoading = () => {
  return (
    <div className="flex h-full flex-col bg-white dark:bg-[var(--nexus-main)]">
      <ChatHeaderSkeleton />
      <ChatMessagesSkeleton />
      <ChatInputSkeleton />
    </div>
  );
};

export default ChannelIdLoading;
