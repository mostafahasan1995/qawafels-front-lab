import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AnnualItemRedirectPage({ params }: Props) {
  const { id } = await params;
  const cookieStore = await cookies();
  const locale = cookieStore.get("NEXT_LOCALE")?.value || "ar";

  redirect(`/${locale}/annual-item/${id}`);
}
