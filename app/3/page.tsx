import type { Metadata } from "next";
import { MediaProvider } from "@/components/MediaProvider";
import { readConfig } from "@/lib/media/store";
import Invitation from "@/components/design3/Invitation";
import { DESIGN3 } from "@/lib/design3";

const title = `${DESIGN3.bride.name} & ${DESIGN3.groom.name} — Wedding Invitation`;
const description = `Together with our families, we joyfully invite you to the wedding of ${DESIGN3.bride.name} & ${DESIGN3.groom.name} on ${DESIGN3.date.display} at ${DESIGN3.venue.name}.`;

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
};

export const revalidate = 300;

export default async function Design3Page() {
  const cfg = await readConfig();
  return (
    <MediaProvider design="d3" base="/designs/3" overrides={cfg.overrides} photos={cfg.galleries.d3 ?? []}>
      <Invitation />
    </MediaProvider>
  );
}
