import Image from "next/image";
import { BRAND } from "@/lib/brand";

export function BearMark() {
  return <Image src={BRAND.logo} unoptimized alt="" width={48} height={48}
    style={{ display: "block", flexShrink: 0, borderRadius: "50%" }} />;
}
