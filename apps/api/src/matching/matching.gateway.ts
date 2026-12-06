import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Namespace, Socket } from 'socket.io';
import { RoomsService } from '../rooms/rooms.service.js';

@WebSocketGateway({
  namespace: '/matching',
  cors: {
    origin:
      process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  },
})
export class MatchingGateway {
  @WebSocketServer()
  private server!: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly rooms: RoomsService,
  ) {}

  afterInit(server: Namespace) {
    server.use((socket, next) => {
      void this.authenticate(socket)
        .then(() => next())
        .catch(() => next(new Error('Unauthorized')));
    });
  }

  private async authenticate(client: Socket) {
    const token = client.handshake.auth.token;

    if (typeof token !== 'string') {
      throw new Error('Missing token');
    }

    const origin = client.handshake.headers.origin;
    const allowed =
      process.env.FRONTEND_URL ?? 'http://localhost:3000';

    if (origin && origin !== allowed) {
      throw new Error('Invalid origin');
    }

    const payload = await this.jwt.verifyAsync<{
      sub: string;
      exp: number;
    }>(token, {
      algorithms: ['HS256'],
    });

    if (
      typeof payload.sub !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      throw new Error('Invalid token');
    }

    const expiresIn = payload.exp * 1000 - Date.now();

    if (expiresIn <= 0) {
      throw new Error('Expired token');
    }

    client.data.userId = payload.sub;
    client.data.expiresAt = payload.exp * 1000;
  }

  handleConnection(client: Socket) {
    const expiresAt = Number(client.data.expiresAt);

    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
      client.disconnect(true);
      return;
    }

    const timeout = setTimeout(
      () => client.disconnect(true),
      expiresAt - Date.now(),
    );

    timeout.unref();

    client.once('disconnect', () => {
      clearTimeout(timeout);
    });
  }

  @SubscribeMessage('room:subscribe')
  async subscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() roomId: string,
  ) {
    const userId = client.data.userId as string;

    if (
      typeof roomId !== 'string' ||
      !/^[0-9a-f-]{36}$/i.test(roomId) ||
      !userId ||
      Number(client.data.expiresAt) <= Date.now()
    ) {
      throw new WsException('Invalid subscription');
    }

    try {
      const room = await this.rooms.findOne(userId, roomId);

      if (
        room.status !== 'ACTIVE' &&
        room.status !== 'MATCHED'
      ) {
        throw new Error('Room is not active');
      }

      await client.join(`room:${roomId}`);

      return {
        success: true,
        roomId,
        status: room.status,
      };
    } catch {
      throw new WsException('Room unavailable');
    }
  }

  @SubscribeMessage('room:unsubscribe')
  async unsubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody() roomId: string,
  ) {
    if (typeof roomId === 'string') {
      await client.leave(`room:${roomId}`);
    }

    return { success: true };
  }

  emitVote(roomId: string, payload: unknown) {
    this.server.to(`room:${roomId}`).emit(
      'vote:updated',
      payload,
    );
  }

  emitMatch(roomId: string, payload: unknown) {
    this.server.to(`room:${roomId}`).emit(
      'match:found',
      payload,
    );
  }
}