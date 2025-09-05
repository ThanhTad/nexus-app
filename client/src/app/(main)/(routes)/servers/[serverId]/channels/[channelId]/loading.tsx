import {
  ChatHeaderSkeleton,
  ChatInputSkeleton,
  ChatMessagesSkeleton,
} from "@/components/chat/chat-loading-skeleton";

const ChannelIdLoading = () => {
  return (
    <div className="bg-white dark:bg-[#313338] flex flex-col h-full">
      <ChatHeaderSkeleton />
      <ChatMessagesSkeleton />
      <ChatInputSkeleton />
    </div>
  );
};

export default ChannelIdLoading;
