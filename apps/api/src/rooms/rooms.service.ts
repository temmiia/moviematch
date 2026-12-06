import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import type { CreateRoomDto } from './dto/create-room.dto.js';
import type { JoinRoomDto } from './dto/join-room.dto.js';

const MAX_MEMBERS = 10;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const roomInclude = {
  host: {
    select: {
      id: true,
      username: true,
      avatarUrl: true,
    },
  },
  members: {
    orderBy: { joinedAt: 'asc' },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          avatarUrl: true,
        },
      },
    },
  },
  matches: {
    include: { movie: true },
  },
} satisfies Prisma.RoomInclude;

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  private generateCode(): string {
    return Array.from(
      { length: 6 },
      () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
    ).join('');
  }

  private async lockRoom(
    tx: Prisma.TransactionClient,
    roomId: string,
  ) {
    await tx.$queryRaw`
      SELECT id FROM "Room"
      WHERE id = ${roomId}
      FOR UPDATE
    `;

    const room = await tx.room.findUnique({
      where: { id: roomId },
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room;
  }

  async create(userId: string, dto: CreateRoomDto) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.room.create({
          data: {
            code: this.generateCode(),
            name: dto.name,
            hostId: userId,
            members: {
              create: { userId },
            },
          },
          include: roomInclude,
        });
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          continue;
        }

        throw error;
      }
    }

    throw new ServiceUnavailableException(
      'Could not generate room code',
    );
  }

  async join(userId: string, dto: JoinRoomDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.room.findUnique({
        where: { code: dto.code },
      });

      if (!existing) {
        throw new NotFoundException('Room not found');
      }

      const room = await this.lockRoom(tx, existing.id);

      const membership = await tx.roomMember.findUnique({
        where: {
          roomId_userId: {
            roomId: room.id,
            userId,
          },
        },
      });

      if (membership) {
        return tx.room.findUniqueOrThrow({
          where: { id: room.id },
          include: roomInclude,
        });
      }

      if (room.status !== 'WAITING') {
        throw new ConflictException(
          'Room is not accepting new members',
        );
      }

      const memberCount = await tx.roomMember.count({
        where: { roomId: room.id },
      });

      if (memberCount >= MAX_MEMBERS) {
        throw new ConflictException('Room is full');
      }

      await tx.roomMember.create({
        data: {
          roomId: room.id,
          userId,
        },
      });

      return tx.room.findUniqueOrThrow({
        where: { id: room.id },
        include: roomInclude,
      });
    });
  }

  async findAll(userId: string) {
    return this.prisma.room.findMany({
      where: {
        members: {
          some: { userId },
        },
      },
      include: roomInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(userId: string, roomId: string) {
    const room = await this.prisma.room.findFirst({
      where: {
        id: roomId,
        members: {
          some: { userId },
        },
      },
      include: roomInclude,
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    return room;
  }

  async start(userId: string, roomId: string) {
    return this.prisma.$transaction(async (tx) => {
      const room = await this.lockRoom(tx, roomId);

      if (room.hostId !== userId) {
        throw new ForbiddenException(
          'Only the host can start the room',
        );
      }

      if (room.status !== 'WAITING') {
        throw new ConflictException(
          'Room cannot be started',
        );
      }

      const memberCount = await tx.roomMember.count({
        where: { roomId },
      });

      if (memberCount < 2) {
        throw new BadRequestException(
          'At least two members are required',
        );
      }

      return tx.room.update({
        where: { id: roomId },
        data: { status: 'ACTIVE' },
        include: roomInclude,
      });
    });
  }

  async leave(userId: string, roomId: string) {
    return this.prisma.$transaction(async (tx) => {
      const room = await this.lockRoom(tx, roomId);

      const membership = await tx.roomMember.findUnique({
        where: {
          roomId_userId: { roomId, userId },
        },
      });

      if (!membership) {
        throw new NotFoundException('Membership not found');
      }

      if (room.hostId === userId) {
        throw new ConflictException(
          'The host must close the room instead',
        );
      }

      if (room.status !== 'WAITING') {
        throw new ConflictException(
          'Members cannot leave after the room has started',
        );
      }

      await tx.roomMember.delete({
        where: {
          roomId_userId: { roomId, userId },
        },
      });

      return { success: true };
    });
  }

  async close(userId: string, roomId: string) {
    return this.prisma.$transaction(async (tx) => {
      const room = await this.lockRoom(tx, roomId);

      if (room.hostId !== userId) {
        throw new ForbiddenException(
          'Only the host can close the room',
        );
      }

      return tx.room.update({
        where: { id: roomId },
        data: { status: 'CLOSED' },
        include: roomInclude,
      });
    });
  }
}