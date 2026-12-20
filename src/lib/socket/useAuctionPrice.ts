import { useEffect, useState } from 'react';
import { getSocket } from './socketClient';
import { subscribeAuctionPrice } from './auctionPriceStore';

export function useAuctionPrice(auctionId: string, token?: string): number | undefined {
  const [value, setValue] = useState<{ id: string; price: number }>();
  useEffect(() => {
    if (!auctionId) return;
    return subscribeAuctionPrice(getSocket(token), auctionId, price => setValue({ id: auctionId, price }));
  }, [auctionId, token]);
  return value?.id === auctionId ? value.price : undefined;
}
