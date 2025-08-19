export interface Server {
  id: string;
  name: string;
  imageUrl: string;
  inviteCode: string; // Có thể cần sau này
  profileId: string;
  createdAt: Date; // Type Date sẽ được tự động parse từ chuỗi ISO
  updatedAt: Date;
}
