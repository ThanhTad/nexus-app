import { UserJSON } from '@clerk/backend';

// server/src/types/clerk.ts
export interface ClerkClaims {
  sub: string; // User ID, luôn có
  exp?: number;
  iat?: number;
  nbf?: number;
  sid?: string;
  // Index signature cho phép mọi thuộc tính khác
  [key: string]: any;
}

export interface ClerkUserPayload {
  id: string;
  email_addresses: { email_address: string }[];
  first_name: string | null;
  last_name: string | null;
  image_url: string;
}

// Định nghĩa từng event interface một cách tường minh
interface UserCreatedEvent {
  type: 'user.created';
  data: UserJSON;
}
interface UserUpdatedEvent {
  type: 'user.updated';
  data: UserJSON;
}
interface UserDeletedEvent {
  type: 'user.deleted';
  data: {
    id?: string;
    deleted: boolean;
  };
}

// Tạo một Union Type duy nhất. Đây là "nguồn chân lý".
export type ClerkWebhookEvent =
  | UserCreatedEvent
  | UserUpdatedEvent
  | UserDeletedEvent;
