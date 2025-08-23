// client/src/lib/api/index.ts

// Export tất cả các hàm từ các file con
export * from "./servers";
export * from "./channels";
export * from "./profiles";
// ... export from './members' ...

// Hoặc tạo một object API để nhóm chúng lại
import * as serverApi from "./servers";
import * as channelApi from "./channels";

export const api = {
  servers: serverApi,
  channels: channelApi,
};
