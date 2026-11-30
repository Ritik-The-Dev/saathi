import { guideVars, stepText, type TaskScript } from "@/lib/guide";
import { isHindi, type Intent, type Lang } from "@/lib/intent";
import type { ScreenId } from "@/lib/phone";
import { PhoneFrame, SuccessScreen, type ScreenProps } from "./chrome";
import { CallDialScreen, CallRingingScreen } from "./call-app";
import { GenericAppScreen } from "./generic-app";
import { HomeScreen } from "./home-screen";
import { MusicHomeScreen, MusicPlayerScreen } from "./music-app";
import { PaytmAmountScreen, PaytmHomeScreen, PaytmPinScreen, PaytmScanScreen } from "./paytm-app";
import { PhotosAlbumsScreen, PhotosGridScreen, PhotosViewerScreen } from "./photos-app";
import { SettingsDisplayScreen, SettingsFontScreen, SettingsLanguageScreen, SettingsRootScreen } from "./settings-app";
import { WhatsAppChatScreen, WhatsAppChatsScreen } from "./whatsapp-app";

/** Screens with a dark background, so the status bar stays readable. */
const DARK: ScreenId[] = ["paytm-scan", "photos-viewer", "music-player", "call-ringing"];

export function PhoneSim({
  script,
  stepIndex,
  intent,
  lang,
  onTap,
  onBack,
}: {
  script: TaskScript;
  stepIndex: number;
  intent: Intent;
  lang: Lang;
  onTap: (target: string) => void;
  onBack: () => void;
}) {
  const hi = isHindi(lang);
  const index = Math.min(Math.max(stepIndex, 0), script.steps.length - 1);
  const step = script.steps[index]!;
  const vars = guideVars(intent, hi);
  // A confirm step is a gate: nothing that comes after it may look "already done".
  const revealUpTo = step.kind === "confirm" ? index - 1 : index;
  const done = script.steps
    .slice(0, Math.max(revealUpTo, 0))
    .map((s) => s.target)
    .filter((t): t is string => typeof t === "string");
  const props: ScreenProps = { step, hi, intent, vars, done, onTap, onBack };

  if (step.kind === "done") {
    return (
      <PhoneFrame>
        <SuccessScreen text={stepText(step, hi, vars)} hi={hi} note={script.safety ? (hi ? script.safety.hi : script.safety.en) : null} />
      </PhoneFrame>
    );
  }

  return (
    <PhoneFrame dark={DARK.includes(step.screen)}>
      <Screen {...props} />
    </PhoneFrame>
  );
}

function Screen(props: ScreenProps) {
  switch (props.step.screen) {
    case "home":
      return <HomeScreen {...props} />;
    case "settings-root":
      return <SettingsRootScreen {...props} />;
    case "settings-language":
      return <SettingsLanguageScreen {...props} />;
    case "settings-display":
      return <SettingsDisplayScreen {...props} />;
    case "settings-font":
      return <SettingsFontScreen {...props} />;
    case "wa-chats":
      return <WhatsAppChatsScreen {...props} />;
    case "wa-chat":
    case "wa-attach":
    case "wa-live-location":
      return <WhatsAppChatScreen {...props} />;
    case "paytm-home":
      return <PaytmHomeScreen {...props} />;
    case "paytm-scan":
      return <PaytmScanScreen {...props} />;
    case "paytm-amount":
      return <PaytmAmountScreen {...props} />;
    case "paytm-pin":
    case "paytm-done":
      return <PaytmPinScreen {...props} />;
    case "photos-albums":
      return <PhotosAlbumsScreen {...props} />;
    case "photos-grid":
      return <PhotosGridScreen {...props} />;
    case "photos-viewer":
      return <PhotosViewerScreen {...props} />;
    case "music-home":
      return <MusicHomeScreen {...props} />;
    case "music-player":
      return <MusicPlayerScreen {...props} />;
    case "call-dial":
      return <CallDialScreen {...props} />;
    case "call-ringing":
      return <CallRingingScreen {...props} />;
    case "generic":
      return <GenericAppScreen {...props} />;
    default:
      return <HomeScreen {...props} />;
  }
}
