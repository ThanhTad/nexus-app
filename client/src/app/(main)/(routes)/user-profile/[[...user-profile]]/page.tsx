import { UserProfile } from "@clerk/nextjs";

const UserProfilePage = () => {
  return (
    <div className="flex items-center justify-center h-full p-4 md:p-8">
      <UserProfile path="/user-profile" />
    </div>
  );
};

export default UserProfilePage;
