// e:\nexus-app\client\src\components\server\server-welcome.tsx
"use client";

import { useModalStore } from "@/hooks/use-modal-store";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { Server } from "@/types";

interface ServerWelcomeProps {
  serverName: string;
  server: Server;
}

export const ServerWelcome = ({ serverName, server }: ServerWelcomeProps) => {
  const { onOpen } = useModalStore();

  return (
    <div className="h-full flex flex-col items-center justify-center p-4 text-center">
      <div className="space-y-4 max-w-md">
        <h1 className="text-4xl font-bold text-zinc-800 dark:text-zinc-200">
          Welcome to <br />
          <span className="text-indigo-500">{serverName}</span>!
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          This is the beginning of your new community. Create a channel to start
          chatting with your members.
        </p>
        <Button onClick={() => onOpen("createChannel", { server })}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Create Your First Channel
        </Button>
      </div>
    </div>
  );
};
