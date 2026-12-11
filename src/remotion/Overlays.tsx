// HOPE extension — 2D overlays drawn above the 3D picture (never shaken or blurred), below the captions.
//   rec   : the hidden-camera recording look (green tint, scan lines, corner brackets, blinking REC, timestamp)
//   flash : a short white flash (the camera reveal)
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

export type Overlay = { type: "rec" | "flash"; from: number; to: number; label?: string };

const Rec: React.FC<{ local: number; label?: string }> = ({ local, label }) => {
  const { width, height } = useVideoConfig();
  const k = Math.min(width / 720, height / 1280);
  const on = Math.floor(local / 15) % 2 === 0;
  const secs = 3 * 3600 + 12 * 60 + 40 + Math.floor(local / 30);
  const hh = String(Math.floor(secs / 3600)).padStart(2, "0"), mm = String(Math.floor(secs / 60) % 60).padStart(2, "0"), ss = String(secs % 60).padStart(2, "0");
  const font: React.CSSProperties = { fontFamily: "monospace", fontWeight: 700, color: "#e8ffe8", fontSize: 30 * k, textShadow: "0 0 4px #000" };
  const corner = (s: React.CSSProperties): React.CSSProperties => ({ position: "absolute", width: 70 * k, height: 70 * k, borderColor: "rgba(230,255,230,0.85)", borderStyle: "solid", borderWidth: 0, ...s });
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "rgba(40,120,60,0.22)", mixBlendMode: "multiply" }} />
      <AbsoluteFill style={{ backgroundImage: `repeating-linear-gradient(0deg, rgba(0,0,0,0.16) 0px, rgba(0,0,0,0.16) ${2 * k}px, transparent ${2 * k}px, transparent ${5 * k}px)` }} />
      <AbsoluteFill style={{ boxShadow: `inset 0 0 ${180 * k}px rgba(0,0,0,0.75)` }} />
      <div style={corner({ left: 40 * k, top: 150 * k, borderLeftWidth: 5 * k, borderTopWidth: 5 * k })} />
      <div style={corner({ right: 40 * k, top: 150 * k, borderRightWidth: 5 * k, borderTopWidth: 5 * k })} />
      <div style={corner({ left: 40 * k, bottom: 150 * k, borderLeftWidth: 5 * k, borderBottomWidth: 5 * k })} />
      <div style={corner({ right: 40 * k, bottom: 150 * k, borderRightWidth: 5 * k, borderBottomWidth: 5 * k })} />
      <div style={{ position: "absolute", left: 70 * k, top: 175 * k, display: "flex", alignItems: "center", gap: 12 * k }}>
        <div style={{ width: 22 * k, height: 22 * k, borderRadius: "50%", background: on ? "#ff2a2a" : "transparent" }} />
        <span style={font}>REC</span>
      </div>
      <div style={{ position: "absolute", right: 70 * k, top: 175 * k, ...font }}>{`${hh}:${mm}:${ss}`}</div>
      {label ? <div style={{ position: "absolute", left: 70 * k, bottom: 175 * k, ...font, fontSize: 24 * k }}>{label}</div> : null}
    </AbsoluteFill>
  );
};

export const Overlays: React.FC<{ overlays?: Overlay[] }> = ({ overlays }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {(overlays ?? []).filter((o) => frame >= o.from && frame < o.to).map((o, i) =>
        o.type === "rec" ? <Rec key={i} local={frame - o.from} label={o.label} />
          : <AbsoluteFill key={i} style={{ background: "#ffffff", opacity: Math.max(0, 1 - (frame - o.from) / Math.max(1, o.to - o.from)) * 0.85 }} />,
      )}
    </>
  );
};
