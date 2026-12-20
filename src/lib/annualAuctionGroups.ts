import type {
  AuctionGroupDetails,
  AuctionGroupRoom,
  GroupAuction,
  SingleAuction,
} from "@/actions/group-auctions";

type AnnualAuctionSingleAuction = SingleAuction & {
  animal?: {
    name?: string | null;
    father_name?: string | null;
    mother_name?: string | null;
    date_of_birth?: string | null;
    breed?: string | null;
  } | null;
  camel?: {
    name?: string | null;
    father_name?: string | null;
    mother_name?: string | null;
    date_of_birth?: string | null;
    breed?: string | null;
  } | null;
  owner?: {
    name?: string | null;
    phone?: string | null;
    country?: string | null;
    state?: string | null;
  } | null;
  owner_name?: string | null;
  market_entry_price?: string | number | null;
  winning_bid?: {
    amount?: string | number | null;
  } | null;
  winner_name?: string | null;
  winner_user?: {
    id?: string | null;
    name?: string | null;
  } | null;
  can_send_offer?: boolean | null;
  can_buy_paddle?: boolean | null;
  main_image?: {
    id?: number | null;
    url?: string | null;
  } | null;
};

type FallbackGroupDetails = AuctionGroupDetails & {
  sold_at?: string | null;
  updated_at?: string | null;
};

function getAuctionStateStatus(
  auctionState: GroupAuction["auction_state"] | string | null | undefined,
) {
  const normalized = String(auctionState || "").toLowerCase();

  if (normalized === "live") return "live";
  if (normalized === "upcoming") return "upcoming";
  if (normalized === "ended") return "closed";

  return normalized || "closed";
}

function getFallbackAnimal(singleAuction?: AnnualAuctionSingleAuction) {
  return singleAuction?.animal ?? singleAuction?.camel ?? null;
}

function getFallbackImageUrl(
  auction: GroupAuction,
  singleAuction?: AnnualAuctionSingleAuction,
) {
  return singleAuction?.main_image?.url || auction.logo?.url || "";
}

function getFallbackCanSendOffer(
  auction: GroupAuction,
  singleAuction?: AnnualAuctionSingleAuction,
) {
  if (singleAuction?.can_send_offer != null) {
    return Boolean(singleAuction.can_send_offer);
  }

  if (auction.can_send_offer != null) {
    return Boolean(auction.can_send_offer);
  }

  return (
    String(auction.auction_state || "").toLowerCase() === "ended" &&
    auction.can_buy_paddle === false
  );
}

function getFallbackCount(
  auction: GroupAuction,
  singleAuctions: AnnualAuctionSingleAuction[],
) {
  return (
    auction.total_participating_animals ||
    String(singleAuctions.length || 0)
  );
}

function singleAnimalDisplayName(
  single: AnnualAuctionSingleAuction,
): string | null {
  const animal = getFallbackAnimal(single);
  const fromAnimal = (animal?.name || "").toString().trim();
  if (fromAnimal) return fromAnimal;
  const uid = (single as { unique_id?: string | null }).unique_id;
  const fromUid = (uid || "").toString().trim();
  return fromUid || null;
}

function singleAuctionToRoom(
  auction: GroupAuction,
  single: AnnualAuctionSingleAuction,
  index: number,
): AuctionGroupRoom & { animal?: AuctionGroupDetails["animal"] } {
  const animal = getFallbackAnimal(single);
  return {
    id: String(single.id),
    first_single_auction_id: String(single.id),
    name: singleAnimalDisplayName(single),
    day_order: index + 1,
    status:
      String((single as { status?: string })?.status ?? "").trim() ||
      getAuctionStateStatus(auction.auction_state),
    single_auctions_count: "1",
    main_image: {
      id: (single.main_image as { id?: number })?.id ?? null,
      url: getFallbackImageUrl(auction, single),
    },
    owner_name:
      (single as AnnualAuctionSingleAuction).owner_name ??
      (single as AnnualAuctionSingleAuction).owner?.name ??
      null,
    market_entry_price:
      (single as AnnualAuctionSingleAuction).market_entry_price ?? null,
    winning_bid: (single as AnnualAuctionSingleAuction).winning_bid ?? null,
    winner_name:
      (single as AnnualAuctionSingleAuction).winner_name ??
      (single as AnnualAuctionSingleAuction).winner_user?.name ??
      null,
    winner_user: (single as AnnualAuctionSingleAuction).winner_user ?? null,
    can_buy_paddle:
      (single as AnnualAuctionSingleAuction).can_buy_paddle ??
      auction.can_buy_paddle ??
      null,
    can_send_offer: getFallbackCanSendOffer(auction, single),
    animal: animal
      ? {
          id: (animal as { id?: string })?.id,
          name: animal.name ?? undefined,
          father_name: animal.father_name ?? undefined,
          mother_name: animal.mother_name ?? undefined,
          date_of_birth: animal.date_of_birth ?? undefined,
          breed: animal.breed ?? undefined,
        }
      : undefined,
  };
}

export function buildFallbackRooms(
  auction: GroupAuction,
  rooms: AuctionGroupRoom[],
  singleAuctions: SingleAuction[] = [],
): (AuctionGroupRoom & { animal?: AuctionGroupDetails["animal"] })[] {
  const typedSingleAuctions = singleAuctions as AnnualAuctionSingleAuction[];

  if (typedSingleAuctions.length > 0 && rooms.length > 0) {
    return rooms.map((room, index) => {
      const sid = room.first_single_auction_id
        ? String(room.first_single_auction_id)
        : null;
      const match =
        (sid &&
          typedSingleAuctions.find((s) => String(s.id) === sid)) ||
        typedSingleAuctions[index];
      if (!match) {
        return room as AuctionGroupRoom & {
          animal?: AuctionGroupDetails["animal"];
        };
      }

      const animalFromSingle = getFallbackAnimal(match);
      const roomDetails = room as AuctionGroupDetails;
      const hasRoomAnimalName = Boolean(
        roomDetails.animal?.name?.toString().trim(),
      );
      const mergedAnimal =
        hasRoomAnimalName && roomDetails.animal
          ? roomDetails.animal
          : animalFromSingle
            ? {
                id: (animalFromSingle as { id?: string }).id,
                name: animalFromSingle.name ?? undefined,
                father_name: animalFromSingle.father_name ?? undefined,
                mother_name: animalFromSingle.mother_name ?? undefined,
                date_of_birth: animalFromSingle.date_of_birth ?? undefined,
                breed: animalFromSingle.breed ?? undefined,
              }
            : roomDetails.animal;

      const animalName = singleAnimalDisplayName(match);
      return {
        ...room,
        name:
          animalName ||
          (room.name || "").toString().trim() ||
          null,
        first_single_auction_id:
          room.first_single_auction_id ?? String(match.id),
        animal: mergedAnimal,
      };
    });
  }

  if (typedSingleAuctions.length > 0) {
    return typedSingleAuctions.map((single, index) =>
      singleAuctionToRoom(auction, single, index),
    );
  }

  if (rooms.length > 0) {
    return rooms;
  }

  const firstSingleAuction = typedSingleAuctions[0];
  return [
    {
      id: String(auction.id),
      first_single_auction_id: firstSingleAuction?.id
        ? String(firstSingleAuction.id)
        : null,
      name:
        singleAnimalDisplayName(firstSingleAuction ?? ({} as AnnualAuctionSingleAuction)) ||
        auction.title ||
        null,
      day_order: 1,
      status: getAuctionStateStatus(auction.auction_state),
      single_auctions_count: getFallbackCount(auction, typedSingleAuctions),
      main_image: {
        id: auction.logo?.id ?? null,
        url: getFallbackImageUrl(auction, firstSingleAuction),
      },
      owner_name:
        firstSingleAuction?.owner_name ??
        firstSingleAuction?.owner?.name ??
        null,
      market_entry_price: firstSingleAuction?.market_entry_price ?? null,
      winning_bid: firstSingleAuction?.winning_bid ?? null,
      winner_name:
        firstSingleAuction?.winner_name ??
        firstSingleAuction?.winner_user?.name ??
        null,
      winner_user: firstSingleAuction?.winner_user ?? null,
      can_buy_paddle:
        firstSingleAuction?.can_buy_paddle ?? auction.can_buy_paddle ?? null,
      can_send_offer: getFallbackCanSendOffer(auction, firstSingleAuction),
    },
  ];
}

export function buildFallbackGroupDetails(
  auction: GroupAuction,
  singleAuctions: SingleAuction[] = [],
): FallbackGroupDetails | null {
  const typedSingleAuctions = singleAuctions as AnnualAuctionSingleAuction[];
  const firstSingleAuction = typedSingleAuctions[0];
  const animal = getFallbackAnimal(firstSingleAuction);

  return {
    id: String(auction.id),
    first_single_auction_id: firstSingleAuction?.id
      ? String(firstSingleAuction.id)
      : null,
    name:
      (firstSingleAuction &&
        singleAnimalDisplayName(firstSingleAuction)) ||
      auction.title ||
      null,
    day_order: 1,
    description: auction.description || "",
    status: getAuctionStateStatus(auction.auction_state),
    single_auctions_count: getFallbackCount(auction, typedSingleAuctions),
    main_image: {
      id: auction.logo?.id ?? null,
      url: getFallbackImageUrl(auction, firstSingleAuction),
    },
    owner_name:
      firstSingleAuction?.owner_name ??
      firstSingleAuction?.owner?.name ??
      null,
    owner: firstSingleAuction?.owner ?? null,
    market_entry_price: firstSingleAuction?.market_entry_price ?? null,
    winning_bid: firstSingleAuction?.winning_bid ?? null,
    winner_name:
      firstSingleAuction?.winner_name ??
      firstSingleAuction?.winner_user?.name ??
      null,
    winner_user: firstSingleAuction?.winner_user ?? null,
    can_buy_paddle:
      firstSingleAuction?.can_buy_paddle ?? auction.can_buy_paddle ?? null,
    can_send_offer: getFallbackCanSendOffer(auction, firstSingleAuction),
    animal: animal
      ? {
          name: animal.name ?? undefined,
          father_name: animal.father_name ?? undefined,
          mother_name: animal.mother_name ?? undefined,
          date_of_birth: animal.date_of_birth ?? undefined,
          breed:
            animal.breed ??
            (firstSingleAuction?.breed ? String(firstSingleAuction.breed) : undefined),
        }
      : undefined,
    sold_at: auction.auction_end_datetime ?? auction.auction_end_date ?? null,
    updated_at: auction.auction_end_datetime ?? auction.auction_end_date ?? null,
  };
}
