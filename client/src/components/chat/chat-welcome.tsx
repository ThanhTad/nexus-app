import { Hash, MessageCircle } from "lucide-react";

interface ChatWelcomeProps {
  name: string;
  type: "channel" | "conversation";
}

export const ChatWelcome = ({ name, type }: ChatWelcomeProps) => {
  const Icon = type === "channel" ? Hash : MessageCircle;

  return (
    <div className="mb-6 space-y-3 px-4 pt-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-200 text-zinc-500 shadow-sm dark:bg-[#232428] dark:text-zinc-300">
        <Icon className="h-9 w-9" />
      </div>
      <p className="text-2xl font-bold tracking-tight text-zinc-800 dark:text-zinc-100 md:text-3xl">
        {type === "channel" ? "Welcome to #" : ""}
        {name}
      </p>
      <p className="max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        {type === "channel"
          ? `This is the start of the #${name} channel.`
          : `This is the beginning of your direct message history with ${name}.`}
      </p>
    </div>
  );
};
