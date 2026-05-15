import { currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { UserProfileCustom } from "@/components/profile/user-profile-custom";

export interface SimpleUser {
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
}

const ProfilePage = async () => {
  const user = await currentUser();

  if (!user) {
    redirect("/sign-in");
  }

  const simpleUser: SimpleUser = {
    firstName: user.firstName,
    lastName: user.lastName,
    imageUrl: user.imageUrl,
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-white dark:bg-[var(--nexus-main)]">
      <UserProfileCustom user={simpleUser} />
    </div>
  );
};

export default ProfilePage;
