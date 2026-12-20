import { DEFAULT_MAP_LAT, DEFAULT_MAP_LNG } from "@/lib/mapDefaults";
import type { VaccinationStatusValue } from "@/lib/animalVaccinationStatus";
import { normalizeNullableDateOfBirth } from "@/lib/animalDateOfBirth";

export function buildAnimalPayload(formData: any) {
  const {
    state_id,
    animal_type,
    is_group,
    name,
    fixedPrice,
    shortDesc,
    videoLinks,
    files,
    additional_services,
    custom_services,
    camelMode,
    gender,
    breed,
    date_of_birth,
    animal_color_id,
    animal_age_id,
    father_name,
    mother_name,
    mother_father_name,
    nm,
    type,
    auction_start_time,
    auction_end_time,
    auction_type,
    offer,
    starting_price,
    market_entry_price,
    group_auction_id,
    title,
  } = formData;

  const latNum = Number(formData.lat ?? DEFAULT_MAP_LAT);
  const lngNum = Number(formData.lng ?? DEFAULT_MAP_LNG);

  // The API still requires `vaccination_status` for every female camel, but
  // the form no longer asks for it (the client removed it for females), so we
  // always send the neutral "unsure". Males never send it.
  const vaccinationForSubmit = (): VaccinationStatusValue | undefined => {
    if (gender !== "female") return undefined;
    return "unsure";
  };

  const withVaccination = <T extends Record<string, unknown>>(
    animalObj: T,
  ): T & { vaccination_status?: VaccinationStatusValue } => {
    const v = vaccinationForSubmit();
    if (!v) return animalObj;
    return { ...animalObj, vaccination_status: v };
  };

  const base: any = {
    state_id: Number(state_id),
    title: title || nm || name || "",
    description: shortDesc || "",
    lat: latNum,
    lng: lngNum,
  };

  // أرسل animal_type في جميع الحالات العادية (عرض ثابت أو مزاد إلكتروني/مباشر)
  // ولا ترسله في المزاد الجماعي
  if (animal_type && auction_type !== "annual") {
    base.animal_type = animal_type;
  }

  if (auction_type === "annual") {
    base.group_auction_id = group_auction_id;
  }

  if (offer === "fixed") {
    base.price = Number(fixedPrice) || 0;
  } else if (offer === "auction") {
    if (auction_start_time && auction_type !== "annual")
      base.auction_start_time = auction_start_time;
    if (auction_type && auction_type !== "annual")
      base.auction_type = auction_type;

    // في المزاد الإلكتروني، أرسل وقت النهاية كما هو من النموذج إذا كان معبّأ
    if (auction_type === "electronic" && auction_end_time) {
      base.auction_end_time = auction_end_time;
    }

    if (starting_price !== undefined) {
      if (auction_type === "annual") {
        base.starting_price = String(starting_price);
      } else {
        base.starting_price = Number(starting_price) || 0;
      }
    }

    if (market_entry_price !== undefined) {
      if (auction_type === "annual") {
        base.market_entry_price = String(market_entry_price);
      } else if (auction_type === "live") {
        // في المزاد المباشر فقط أرسلها كرقم
        base.market_entry_price = Number(market_entry_price) || 0;
      }
    }
  }

  if (Array.isArray(files) && files.length > 0) {
    base.files = files.map((f: any) => ({
      collection_name: f.collection_name,
      url: f.url,
    }));
  }

  if (Array.isArray(videoLinks) && videoLinks.length > 0) {
    base.videos = videoLinks.filter((v: string) => v);
  }

  if (animal_type === "camel") {
    const camelDob = normalizeNullableDateOfBirth(date_of_birth);
    if (auction_type === "annual") {
      base.camel = withVaccination(
        {
          animal_color_id,
          ...(animal_age_id ? { animal_age_id } : {}),
          name: nm,
          father_name,
          mother_name,
          mother_father_name,
          gender,
          breed,
          date_of_birth: camelDob,
          type: type || undefined,
        },
      );
    } else {
      if (camelMode === "group" || is_group) {
        base.is_group = true;
        base.camel_group = {
          animal_color_id,
          breed,
          count: formData.camelsCount || formData.count || 1,
          additional_services: additional_services || [],
          custom_services: custom_services || [],
        };
      } else {
        base.is_group = false;
        base.camel = withVaccination(
          {
            animal_color_id,
            ...(animal_age_id ? { animal_age_id } : {}),
            name: nm,
            father_name,
            mother_name,
            mother_father_name,
            gender,
            breed,
            date_of_birth: camelDob,
            type: type || undefined,
          },
        );
      }
    }
  }

  if (auction_type === "annual" && formData.ownerName && formData.ownerPhone) {
    base.owner = {
      name: formData.ownerName,
      phone: formData.ownerPhone,
      state_id: Number(formData.ownerStateId || formData.state_id),
    };
  }

  return base;
}
