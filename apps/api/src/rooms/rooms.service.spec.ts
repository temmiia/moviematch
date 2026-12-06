import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { RoomsService } from './rooms.service.js';

import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';

const HOST_ID = 'host-1';
const GUEST_ID = 'guest-1';
const ROOM_ID = 'room-1';
const CODE = 'ABC234';

const room = {
  id: ROOM_ID,
  code: CODE,
  hostId: HOST_ID,
  name: 'Movie Night',
  status: 'WAITING',
};

function duplicateError() {
  return new Prisma.PrismaClientKnownRequestError('Duplicate room code', {
    code: 'P2002',
    clientVersion: '7.10.1',
  });
}

describe('RoomsService', () => {
  const tx = {
    $queryRaw: vi.fn(),

    room: {
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      update: vi.fn(),
    },

    roomMember: {
      findUnique: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
    },
  };

  const prisma = {
    $transaction: vi.fn(),

    room: {
      create: vi.fn(),
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
  };

  let service: RoomsService;

  beforeEach(() => {
    vi.resetAllMocks();

    prisma.$transaction.mockImplementation(
      async (callback: (client: typeof tx) => Promise<unknown>) => callback(tx),
    );

    prisma.room.create.mockResolvedValue(room);
    prisma.room.findFirst.mockResolvedValue(room);
    prisma.room.findMany.mockResolvedValue([room]);

    tx.$queryRaw.mockResolvedValue([{ id: ROOM_ID }]);

    tx.room.findUnique.mockResolvedValue(room);
    tx.room.findUniqueOrThrow.mockResolvedValue(room);

    tx.roomMember.findUnique.mockResolvedValue(null);
    tx.roomMember.count.mockResolvedValue(2);

    tx.room.update.mockImplementation(
      async (args: { data: Record<string, unknown> }) => ({
        ...room,
        ...args.data,
      }),
    );

    service = new RoomsService(prisma as unknown as PrismaService);
  });

  describe('create', () => {
    it('creates a room and adds the host as a member', async () => {
      await service.create(HOST_ID, {
        name: 'Movie Night',
      });

      expect(prisma.room.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            code: expect.stringMatching(
              /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/,
            ),
            name: 'Movie Night',
            hostId: HOST_ID,
            members: {
              create: { userId: HOST_ID },
            },
          },
        }),
      );
    });

    it('retries when the invitation code already exists', async () => {
      prisma.room.create
        .mockRejectedValueOnce(duplicateError())
        .mockResolvedValueOnce(room);

      await expect(service.create(HOST_ID, {})).resolves.toEqual(room);

      expect(prisma.room.create).toHaveBeenCalledTimes(2);
    });

    it('stops after five duplicate-code failures', async () => {
      prisma.room.create.mockRejectedValue(duplicateError());

      await expect(service.create(HOST_ID, {})).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );

      expect(prisma.room.create).toHaveBeenCalledTimes(5);
    });

    it('propagates unexpected database failures', async () => {
      prisma.room.create.mockRejectedValue(new Error('Database unavailable'));

      await expect(service.create(HOST_ID, {})).rejects.toThrow(
        'Database unavailable',
      );

      expect(prisma.room.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('join', () => {
    it('adds a participant to a waiting room', async () => {
      await service.join(GUEST_ID, {
        code: CODE,
      });

      expect(tx.roomMember.create).toHaveBeenCalledWith({
        data: {
          roomId: ROOM_ID,
          userId: GUEST_ID,
        },
      });
    });

    it('rejects an unknown invitation code', async () => {
      tx.room.findUnique.mockResolvedValue(null);

      await expect(
        service.join(GUEST_ID, { code: CODE }),
      ).rejects.toBeInstanceOf(NotFoundException);

      expect(tx.roomMember.create).not.toHaveBeenCalled();
    });

    it('rejects a room removed before locking', async () => {
      tx.room.findUnique
        .mockResolvedValueOnce(room)
        .mockResolvedValueOnce(null);

      await expect(
        service.join(GUEST_ID, { code: CODE }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('does not duplicate an existing membership', async () => {
      tx.roomMember.findUnique.mockResolvedValue({
        roomId: ROOM_ID,
        userId: GUEST_ID,
      });

      await expect(service.join(GUEST_ID, { code: CODE })).resolves.toEqual(
        room,
      );

      expect(tx.roomMember.create).not.toHaveBeenCalled();
    });

    it.each(['ACTIVE', 'MATCHED', 'CLOSED'])(
      'rejects new members in a %s room',
      async (status) => {
        tx.room.findUnique.mockResolvedValue({
          ...room,
          status,
        });

        await expect(
          service.join(GUEST_ID, { code: CODE }),
        ).rejects.toBeInstanceOf(ConflictException);

        expect(tx.roomMember.create).not.toHaveBeenCalled();
      },
    );

    it('rejects new members when the room is full', async () => {
      tx.roomMember.count.mockResolvedValue(10);

      await expect(service.join(GUEST_ID, { code: CODE })).rejects.toThrow(
        'Room is full',
      );

      expect(tx.roomMember.create).not.toHaveBeenCalled();
    });

    it('allows the tenth participant to join', async () => {
      tx.roomMember.count.mockResolvedValue(9);

      await service.join(GUEST_ID, {
        code: CODE,
      });

      expect(tx.roomMember.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('findAll', () => {
    it('returns only rooms where the user is a member', async () => {
      await service.findAll(GUEST_ID);

      expect(prisma.room.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            members: {
              some: { userId: GUEST_ID },
            },
          },
          orderBy: { createdAt: 'desc' },
        }),
      );
    });
  });

  describe('findOne', () => {
    it('returns a room to its member', async () => {
      await expect(service.findOne(GUEST_ID, ROOM_ID)).resolves.toEqual(room);

      expect(prisma.room.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: ROOM_ID,
            members: {
              some: { userId: GUEST_ID },
            },
          },
        }),
      );
    });

    it('rejects users without membership', async () => {
      prisma.room.findFirst.mockResolvedValue(null);

      await expect(service.findOne(GUEST_ID, ROOM_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('start', () => {
    it('allows the host to start with two participants', async () => {
      const result = await service.start(HOST_ID, ROOM_ID);

      expect(result.status).toBe('ACTIVE');

      expect(tx.room.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: ROOM_ID },
          data: { status: 'ACTIVE' },
        }),
      );
    });

    it('rejects start attempts by non-hosts', async () => {
      await expect(service.start(GUEST_ID, ROOM_ID)).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(tx.room.update).not.toHaveBeenCalled();
    });

    it('requires at least two participants', async () => {
      tx.roomMember.count.mockResolvedValue(1);

      await expect(service.start(HOST_ID, ROOM_ID)).rejects.toBeInstanceOf(
        BadRequestException,
      );

      expect(tx.room.update).not.toHaveBeenCalled();
    });

    it.each(['ACTIVE', 'MATCHED', 'CLOSED'])(
      'rejects starting a %s room',
      async (status) => {
        tx.room.findUnique.mockResolvedValue({
          ...room,
          status,
        });

        await expect(service.start(HOST_ID, ROOM_ID)).rejects.toBeInstanceOf(
          ConflictException,
        );

        expect(tx.room.update).not.toHaveBeenCalled();
      },
    );
  });

  describe('leave', () => {
    beforeEach(() => {
      tx.roomMember.findUnique.mockResolvedValue({
        roomId: ROOM_ID,
        userId: GUEST_ID,
      });
    });

    it('allows a guest to leave a waiting room', async () => {
      await expect(service.leave(GUEST_ID, ROOM_ID)).resolves.toEqual({
        success: true,
      });

      expect(tx.roomMember.delete).toHaveBeenCalledWith({
        where: {
          roomId_userId: {
            roomId: ROOM_ID,
            userId: GUEST_ID,
          },
        },
      });
    });

    it('requires existing membership', async () => {
      tx.roomMember.findUnique.mockResolvedValue(null);

      await expect(service.leave(GUEST_ID, ROOM_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('prevents the host from leaving', async () => {
      tx.roomMember.findUnique.mockResolvedValue({
        roomId: ROOM_ID,
        userId: HOST_ID,
      });

      await expect(service.leave(HOST_ID, ROOM_ID)).rejects.toBeInstanceOf(
        ConflictException,
      );

      expect(tx.roomMember.delete).not.toHaveBeenCalled();
    });

    it.each(['ACTIVE', 'MATCHED', 'CLOSED'])(
      'prevents leaving a %s room',
      async (status) => {
        tx.room.findUnique.mockResolvedValue({
          ...room,
          status,
        });

        await expect(service.leave(GUEST_ID, ROOM_ID)).rejects.toBeInstanceOf(
          ConflictException,
        );

        expect(tx.roomMember.delete).not.toHaveBeenCalled();
      },
    );
  });

  describe('close', () => {
    it('allows the host to close a room', async () => {
      const result = await service.close(HOST_ID, ROOM_ID);

      expect(result.status).toBe('CLOSED');

      expect(tx.room.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: ROOM_ID },
          data: { status: 'CLOSED' },
        }),
      );
    });

    it('prevents guests from closing a room', async () => {
      await expect(service.close(GUEST_ID, ROOM_ID)).rejects.toBeInstanceOf(
        ForbiddenException,
      );

      expect(tx.room.update).not.toHaveBeenCalled();
    });
  });
});
