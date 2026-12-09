import { LOCAL_MEDIA } from "../model/media";
import type { LibraryItem } from "../model/library";

export const media = (x: { name: string; img?: string; img2?: string }) => (x.img ? [x.img, ...(x.img2 ? [x.img2] : [])] : LOCAL_MEDIA[x.name]);
export const itemMedia = (i: LibraryItem) => LOCAL_MEDIA[i.name] ?? (i.mediaUrl ? [i.mediaUrl, ...(i.mediaPeakUrl ? [i.mediaPeakUrl] : [])] : undefined);
