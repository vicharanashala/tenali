'use strict';
// Tests for the stale battle-room sweep (#185, bug 5).
//
// When one player left a battle, the room was marked 'ended' but stayed in
// memory while the other player was connected, and rooms nobody played in
// stayed forever. sweepStaleRooms() runs every 5 minutes and removes rooms
// that have ended or been idle longer than ROOM_IDLE_TIMEOUT_MS.

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-the-default-0123456789abcdef';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';

const server = require('../index');
const { battleRooms: rooms, sweepStaleRooms, ROOM_IDLE_TIMEOUT_MS, io } = server;

// A stand-in for a connected socket.io socket, registered where the sweep
// looks sockets up, so we can see what the sweep does to it.
function fakeSocket(id, roomCode) {
  const s = { id, roomCode, emit: vi.fn(), leave: vi.fn() };
  io.sockets.sockets.set(id, s);
  return s;
}

function makeRoom(code, { state = 'waiting', lastActivity = Date.now(), playerIds = [] } = {}) {
  const room = {
    code, topic: 'arithmetic', numQuestions: 5, state, lastActivity,
    players: playerIds.map(id => ({ socketId: id, name: id, score: 0, ready: false })),
    round: 0, answers: {}, roundTimer: null, roundHistory: [], streaks: {},
  };
  rooms.set(code, room);
  return room;
}

afterEach(() => {
  for (const code of ['ENDD', 'IDLE', 'LIVE', 'PLAY']) rooms.delete(code);
  for (const id of ['p-ended', 'p-idle', 'p-live']) io.sockets.sockets.delete(id);
});

describe('sweepStaleRooms', () => {
  it('removes an ended room and detaches the remaining player without a notice', () => {
    const player = fakeSocket('p-ended', 'ENDD');
    makeRoom('ENDD', { state: 'ended', playerIds: ['p-ended'] });

    sweepStaleRooms();

    expect(rooms.has('ENDD')).toBe(false);
    expect(player.leave).toHaveBeenCalledWith('ENDD');
    expect(player.roomCode).toBeNull();
    // The player already got 'opponentLeft' when the room ended.
    expect(player.emit).not.toHaveBeenCalledWith('roomExpired', expect.anything());
  });

  it('removes a room idle for longer than the timeout and tells its players', () => {
    const host = fakeSocket('p-idle', 'IDLE');
    makeRoom('IDLE', { lastActivity: Date.now() - ROOM_IDLE_TIMEOUT_MS - 1000, playerIds: ['p-idle'] });

    sweepStaleRooms();

    expect(rooms.has('IDLE')).toBe(false);
    expect(host.emit).toHaveBeenCalledWith('roomExpired', expect.objectContaining({ reason: expect.any(String) }));
    expect(host.leave).toHaveBeenCalledWith('IDLE');
    expect(host.roomCode).toBeNull();
  });

  it('keeps an active room', () => {
    const host = fakeSocket('p-live', 'LIVE');
    makeRoom('LIVE', { lastActivity: Date.now() - 1000, playerIds: ['p-live'] });
    makeRoom('PLAY', { state: 'playing', lastActivity: Date.now() - ROOM_IDLE_TIMEOUT_MS + 60000 });

    const removed = sweepStaleRooms();

    expect(removed).toBe(0);
    expect(rooms.has('LIVE')).toBe(true);
    expect(rooms.has('PLAY')).toBe(true);
    expect(host.emit).not.toHaveBeenCalled();
    expect(host.roomCode).toBe('LIVE');
  });

  it('clears the round timer of a swept room', () => {
    const room = makeRoom('ENDD', { state: 'ended' });
    const fired = vi.fn();
    room.roundTimer = setTimeout(fired, 50);

    sweepStaleRooms();

    return new Promise(resolve => setTimeout(() => {
      expect(fired).not.toHaveBeenCalled();
      resolve();
    }, 100));
  });
});
