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
    <div className="flex flex-col items-center justify-start h-full p-4 md:p-8">
      <div className="w-full max-w-4xl">
        <h1 className="text-3xl font-bold mb-6">Tài khoản của tôi</h1>
        <UserProfileCustom user={simpleUser} />
      </div>
    </div>
  );
};

export default ProfilePage;
