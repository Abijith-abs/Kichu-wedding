import type { Metadata } from "next";
import { MediaProvider } from "@/components/MediaProvider";
import { readConfig } from "@/lib/media/store";
import Invitation from "@/components/design1/Invitation";
import { DESIGN1 } from "@/lib/design1";

const title = `${DESIGN1.bride.name} & ${DESIGN1.groom.name} — Wedding Invitation`;
const description = `You are cordially invited to the wedding celebration of ${DESIGN1.bride.name} & ${DESIGN1.groom.name} on ${DESIGN1.date.display} at ${DESIGN1.venue.name}.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
};

export const revalidate = 300;

export default async function Design1Page() {
  const cfg = await readConfig();
  return (
    <MediaProvider design="d1" base="/designs/1" overrides={cfg.overrides} photos={cfg.galleries.d1 ?? []}>
      <Invitation />
    </MediaProvider>
  );
}
