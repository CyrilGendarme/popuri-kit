import { useEffect, useState } from "react";
import { appIcons } from "../apps";

export interface PopuriSplashProps {
  appName: string;
  /** Hide once true (e.g. assets/audio ready). The splash stays at least `minMs`. */
  ready: boolean;
  minMs?: number;
  /** Catalogue id: shows the app's icon instead of the spinning record. */
  appId?: string;
  /** Icon URL, overrides `appId`. */
  icon?: string;
}

/** Launch screen of every Popuri web / desktop app: spinning record, app name, "by Popuri". */
export function PopuriSplash({ appName, ready, minMs = 900, appId, icon }: PopuriSplashProps) {
  const iconUrl = icon ?? (appId ? appIcons[appId] : undefined);
  const [minElapsed, setMinElapsed] = useState(false);
  const [gone, setGone] = useState(false);
  const leaving = ready && minElapsed;

  useEffect(() => {
    const t = setTimeout(() => setMinElapsed(true), minMs);
    return () => clearTimeout(t);
  }, [minMs]);
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setGone(true), 340);
    return () => clearTimeout(t);
  }, [leaving]);

  if (gone) return null;
  return (
    <div className="popuri-splash" data-leaving={leaving} role="status" aria-label={`${appName} is loading`}>
      {iconUrl ? <img className="popuri-splash__icon" src={iconUrl} alt="" /> : <div className="popuri-splash__record" />}
      <div className="popuri-splash__title">{appName}</div>
      <div className="popuri-splash__by">by Popuri</div>
    </div>
  );
}
