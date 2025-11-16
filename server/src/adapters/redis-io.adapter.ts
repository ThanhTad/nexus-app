// src/adapters/redis-io.adapter.ts

import { IoAdapter } from '@nestjs/platform-socket.io';
import { ServerOptions, Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { RedisClientType } from 'redis';
import { INestApplicationContext, Logger } from '@nestjs/common';
import { Server as HttpServer } from 'http';
import { Server as HttpsServer } from 'https';

type RedisAdapterConstructor = ReturnType<typeof createAdapter>;

type HttpServerInstance = HttpServer | HttpsServer;

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor: RedisAdapterConstructor | undefined;
  private readonly logger = new Logger(RedisIoAdapter.name);

  private pubClient: RedisClientType | undefined;
  private subClient: RedisClientType | undefined;

  constructor(appOrHttpServer: INestApplicationContext | HttpServerInstance) {
    super(appOrHttpServer);
  }

  public createAdapter(
    pubClient: RedisClientType,
    subClient: RedisClientType,
  ): void {
    this.pubClient = pubClient;
    this.subClient = subClient;
    this.adapterConstructor = createAdapter(pubClient, subClient);
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server;

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    } else {
      this.logger.error('Redis adapter failed → using memory adapter');
    }

    return server;
  }

  public override async close(server: Server) {
    this.logger.log('Closing Redis adapter connections...');

    const closingPromises = [];
    if (this.pubClient?.isOpen) {
      closingPromises.push(this.pubClient.quit());
    }
    if (this.subClient?.isOpen) {
      closingPromises.push(this.subClient.quit());
    }

    try {
      await Promise.allSettled(closingPromises);
      this.logger.log('Redis pub/sub clients closed successfully.');
    } catch (err) {
      this.logger.error('An error occurred while closing Redis clients', err);
    } finally {
      this.logger.log('Proceeding to close the underlying socket.io server.');
      await super.close(server);
    }
  }
}
