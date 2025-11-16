// src/gateways/decorators/ws-profile.decorator.ts

import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedSocket } from 'src/types/socket';

export const WsProfile = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const client = ctx.switchToWs().getClient<AuthenticatedSocket>();
    // Giả định rằng WsProfilePipe đã chạy và gắn profile vào client.data
    return client.data.profile;
  },
);
