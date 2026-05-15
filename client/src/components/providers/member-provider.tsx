"use client";

import { createContext, useContext } from "react";
import { Member } from "@/types";

type MemberContextType = {
  member: Member | null;
};

const MemberContext = createContext<MemberContextType | null>(null);

export const useCurrentMember = () => {
  const context = useContext(MemberContext);

  return context ?? { member: null };
};

export const MemberProvider = ({
  children,
  member,
}: {
  children: React.ReactNode;
  member: Member;
}) => {
  return (
    <MemberContext.Provider value={{ member }}>
      {children}
    </MemberContext.Provider>
  );
};
