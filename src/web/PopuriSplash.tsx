import { useEffect, useState } from "react";

export interface PopuriSplashProps {
  appName: string;
  /** Hide once true (e.g. assets/audio ready). The splash stays at least `minMs`. */
  ready: boolean;
  minMs?: number;
}

/** Launch screen of every Popuri web / desktop app: spinning record, app name, "by Popuri". */
export function PopuriSplash({ appName, ready, minMs = 900 }: PopuriSplashProps) {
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
      <div className="popuri-splash__record" />
      <div className="popuri-splash__title">{appName}</div>
      <div className="popuri-splash__by">by Popuri</div>
    </div>
  );
}
