type PriceEvent = { auctionId: string; currentPrice?: number; amount?: number; finalPrice?: number };
type Listener = (price: number) => void;
interface PriceSocket {
  connected: boolean;
  on(event: 'connect' | 'auction:state' | 'bid:created' | 'auction:closed', listener: (...args: any[]) => void): unknown;
  off(event: 'connect' | 'auction:state' | 'bid:created' | 'auction:closed', listener: (...args: any[]) => void): unknown;
  emit(event: 'auction:join' | 'auction:leave', payload: { auctionId: string }): unknown;
  connect(): unknown;
}
const stores = new WeakMap<PriceSocket, ReturnType<typeof createStore>>();
function createStore(socket: PriceSocket) {
  const rooms = new Map<string, { listeners: Set<Listener>; price?: number }>();
  const join = () => rooms.forEach((_, auctionId) => socket.emit('auction:join', { auctionId }));
  const update = (field: 'currentPrice' | 'amount' | 'finalPrice') => (event: PriceEvent) => {
    const room = rooms.get(event.auctionId);
    const price = event[field];
    if (!room || typeof price !== 'number' || !Number.isFinite(price) || price < 0) return;
    // Ignore a delayed older bid; state snapshots remain authoritative on reconnect.
    room.price = field === 'amount' ? Math.max(room.price ?? 0, price) : price;
    room.listeners.forEach(listener => listener(room.price!));
  };
  const state = update('currentPrice'), bid = update('amount'), closed = update('finalPrice');
  socket.on('connect', join);
  socket.on('auction:state', state);
  socket.on('bid:created', bid);
  socket.on('auction:closed', closed);
  return {
    subscribe(id: string, listener: Listener) {
      let room = rooms.get(id);
      const isNew = !room;
      if (!room) { room = { listeners: new Set() }; rooms.set(id, room); }
      room.listeners.add(listener);
      if (room.price !== undefined) listener(room.price);
      if (socket.connected && isNew) socket.emit('auction:join', { auctionId: id });
      if (!socket.connected) socket.connect();
      return () => {
        room!.listeners.delete(listener);
        if (!room!.listeners.size) { rooms.delete(id); socket.emit('auction:leave', { auctionId: id }); }
        if (!rooms.size) {
          socket.off('connect', join); socket.off('auction:state', state);
          socket.off('bid:created', bid); socket.off('auction:closed', closed);
          stores.delete(socket);
        }
      };
    },
  };
}
/** Reference-counted rooms: duplicate cards share a connection and a subscription. */
export function subscribeAuctionPrice(socket: PriceSocket, id: string, listener: Listener) {
  let store = stores.get(socket);
  if (!store) { store = createStore(socket); stores.set(socket, store); }
  return store.subscribe(id, listener);
}
