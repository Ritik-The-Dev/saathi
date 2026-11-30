import { Share2, Heart, Trash2, Info } from "lucide-react";
import { PHOTOS, PHOTO_ALBUMS } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { Highlight, BackButton, type ScreenProps } from "./chrome";

export function PhotosAlbumsScreen({ step, hi, onTap }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className="bg-app-pink px-3 py-3 text-primary-foreground">
        <p className="text-base font-bold">{hi ? "फ़ोटो" : "Photos"}</p>
        <p className="text-[10px] opacity-90">{hi ? "69 तस्वीरें (नमूना)" : "69 photos (sample)"}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 p-2.5">
        {PHOTO_ALBUMS.map((album) => (
          <Highlight key={album.id} on={step.target === album.id} label={hi ? album.name : album.nameEn}>
            <button type="button" onClick={() => onTap(album.id)} className="w-full text-left">
              <span className={cn("block h-20 w-full rounded-xl bg-gradient-to-br", album.tint)} />
              <span className="mt-1 block text-[11px] font-bold">{hi ? album.name : album.nameEn}</span>
              <span className="block text-[10px] text-muted-foreground">{album.count} {hi ? "तस्वीरें" : "photos"}</span>
            </button>
          </Highlight>
        ))}
      </div>
      <p className="mt-auto px-3 py-2 text-[10px] leading-snug text-muted-foreground">
        {hi ? "प्रैक्टिस गैलरी — आपकी असली तस्वीरें नहीं हैं।" : "Practice gallery — these are not your real photos."}
      </p>
    </div>
  );
}

export function PhotosGridScreen({ step, hi, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-card">
      <div className="flex items-center gap-1 bg-app-pink px-2 py-2.5 text-primary-foreground">
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="text-sm font-bold">{hi ? "परिवार" : "Family"}</span>
        <span className="ml-auto text-[10px] opacity-90">42</span>
      </div>
      <div className="grid grid-cols-3 gap-1 p-1.5">
        {PHOTOS.map((photo) => (
          <Highlight key={photo.id} on={step.target === photo.id} label={hi ? photo.label : photo.labelEn}>
            <button
              type="button"
              onClick={() => onTap(photo.id)}
              className={cn("block aspect-square w-full rounded-lg bg-gradient-to-br", photo.tint)}
              aria-label={hi ? photo.label : photo.labelEn}
            />
          </Highlight>
        ))}
      </div>
    </div>
  );
}

export function PhotosViewerScreen({ step, hi, onTap, onBack }: ScreenProps) {
  return (
    <div className="flex h-full flex-col bg-phone">
      <div className="flex items-center justify-between px-2 py-2 text-primary-foreground">
        <BackButton onBack={onBack} className="text-primary-foreground" />
        <span className="text-[11px]">29 Nov 2026 · 9:41</span>
        <Info className="h-4 w-4" />
      </div>
      <div className="mx-2 flex-1 rounded-xl bg-gradient-to-br from-app-pink to-app-red" />
      <p className="px-3 py-1.5 text-center text-[11px] text-primary-foreground/90">
        {hi ? "राहुल के साथ, द्वारका" : "With Rahul, Dwarka"}
      </p>
      <div className="flex items-center justify-around px-3 pb-4 pt-1 text-primary-foreground">
        <Highlight on={step.target === "photo-share"} label={hi ? "शेयर" : "Share"} side="top">
          <button type="button" onClick={() => onTap("photo-share")} className="flex flex-col items-center gap-0.5 px-3 py-1">
            <Share2 className="h-5 w-5" />
            <span className="text-[9px]">{hi ? "शेयर" : "Share"}</span>
          </button>
        </Highlight>
        <button type="button" onClick={() => onTap("_favorite")} className="flex flex-col items-center gap-0.5 px-3 py-1 opacity-70">
          <Heart className="h-5 w-5" />
          <span className="text-[9px]">{hi ? "पसंद" : "Favourite"}</span>
        </button>
        <button type="button" onClick={() => onTap("_delete")} className="flex flex-col items-center gap-0.5 px-3 py-1 opacity-70">
          <Trash2 className="h-5 w-5" />
          <span className="text-[9px]">{hi ? "हटाएँ" : "Delete"}</span>
        </button>
      </div>
    </div>
  );
}
