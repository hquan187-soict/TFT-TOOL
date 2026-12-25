import { useId, type ComponentProps, type ReactNode } from 'react';

export type StationLine = 'green' | 'blue' | 'orange';

function Cars({ line }: { line: StationLine }) {
  if (line === 'orange') return <>
    <path d="M0 178q2-22 44-42Q142 86 206 30 238 0 292 0h138v188H10Q0 188 0 178Z" fill="var(--car)" />
    <path d="M18 150Q120 134 176 128h254v20H150Q80 150 6 166q2-8 12-16Z" fill="var(--route)" />
    <path d="M160 74q28-26 52-44 14-10 30-12v56Z" fill="var(--pane)" />
    <g fill="var(--lit)" stroke="var(--trim)" strokeWidth="3">
      <rect x="262" y="30" width="38" height="146" rx="8" />
      <path d="M314 46h26v32h-26zM350 46h26v32h-26zM386 46h26v32h-26z" />
    </g>
    <path d="M30 158q16-8 30-8" stroke="#ffe9a3" strokeWidth="8" strokeLinecap="round" fill="none" />
    <path d="M20 188h410v16H34Q22 204 20 188Z" fill="var(--roof)" />
  </>
  if (line === 'blue') return <>
    <path d="M0 188V34Q0 0 34 0h380q16 0 16 16v172Z" fill="var(--car)" />
    <path d="M0 188V34Q0 0 34 0h26v188Z" fill="var(--car2)" />
    <path d="M0 116h430v26H0z" fill="var(--route)" />
    <path d="M10 34q0-16 16-16h22v66H10Z" fill="var(--pane)" />
    <g fill="var(--lit)" stroke="var(--trim)" strokeWidth="3">
      <rect x="76" y="26" width="58" height="62" rx="8" /><rect x="148" y="18" width="34" height="164" rx="5" />
      <rect x="185" y="18" width="34" height="164" rx="5" /><rect x="233" y="26" width="58" height="62" rx="8" />
      <rect x="305" y="18" width="34" height="164" rx="5" /><rect x="342" y="18" width="34" height="164" rx="5" />
      <rect x="390" y="26" width="28" height="62" rx="8" />
    </g>
    <circle cx="16" cy="160" r="8" fill="#ffe9a3" /><path d="M20 188h404v16H20z" fill="var(--roof)" />
  </>
  return <>
    <path d="M0 188V84Q0 0 84 0h262q84 0 84 84v104Z" fill="var(--car)" />
    <path d="M0 116h430v72H0z" fill="var(--route)" /><path d="M0 110h430v8H0z" fill="var(--trim)" />
    <path d="M12 90q0-60 50-70v70ZM418 90q0-60-50-70v70Z" fill="var(--pane)" />
    <g fill="var(--lit)" stroke="var(--trim)" strokeWidth="3">
      <rect x="82" y="24" width="50" height="158" rx="10" /><rect x="298" y="24" width="50" height="158" rx="10" />
      <rect x="152" y="30" width="56" height="60" rx="16" /><rect x="222" y="30" width="56" height="60" rx="16" />
    </g>
    <circle cx="24" cy="146" r="12" fill="#ffe9a3" /><circle cx="406" cy="146" r="12" fill="#ffe9a3" />
    <path d="M22 188h386v16H22z" fill="var(--roof)" />
  </>
}

export function Train({ line }: { line: StationLine }) {
  return <svg className="train-mark" data-line={line} viewBox="-4 -4 438 212" aria-hidden="true"><Cars line={line} /></svg>
}

function CatShape() {
  return <>
    <path d="M0 62q-6-40 18-44l2-14 9 9h10l9-9 2 16q14 20 6 42Z" fill="#e58a35" />
    <path d="M52 58q26 4 20-22" fill="none" stroke="#e58a35" strokeWidth="9" strokeLinecap="round" />
    <path d="M27 23v4M41 23v4M31 32q3 3 6 0" stroke="#2c211a" strokeWidth="2.500" fill="none" strokeLinecap="round" />
    <path d="M12 38h12M10 46h12" stroke="#b9601a" strokeWidth="3" />
  </>
}

export function Cat() {
  return <svg width="84" height="64" style={{ marginInline: 'auto' }} viewBox="-4 0 84 64" aria-hidden="true"><CatShape /></svg>
}

export function Station({ line }: { line: StationLine }) {
  const sky = useId();
  return <svg className="station" data-line={line} viewBox="-1800 0 4200 520" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs><linearGradient id={sky} x2="0" y2="1"><stop stopColor="var(--sky1)" /><stop offset="1" stopColor="var(--sky2)" /></linearGradient></defs>
    <path fill={`url(#${sky})`} d="M-1800 0h4200v520H-1800z" /><circle cx="2110" cy="110" r="46" fill="var(--orb)" />
    <g transform="translate(835 -10) scale(1.08)"><path d="M560 300Q690 250 760 130q22-20 60 0Q900 250 1060 300Z" fill="var(--far)" />
    <path d="M728 180q24-34 32-50 22-20 60 0 12 22 34 52l-24-10-16 18-20-20-22 18-18-18Z" fill="var(--snow)" /></g>
    <path transform="scale(2 1)" d="M-900 300q200-90 450-10T0 300q160-80 330-30t330 0 300-10 240 10v140H-900Z" fill="var(--hill)" />
    <path transform="scale(2 1)" d="M-900 335q200-45 450-10T0 335q200-60 420-10t420-10 360 10v90H-900Z" fill="var(--hill2)" />
    <g transform="translate(790 -44) scale(1.2)"><path d="M640 330l34-24 34 24v32h-68zM716 338l24-18 24 18v24h-48z" fill="var(--roof)" />
    <path d="M656 336h12v12h-12zM680 336h12v12h-12zM734 342h12v10h-12z" fill="var(--lit)" />
    </g><g className="train"><g transform="translate(1820 165) scale(1.35)">
      <Cars line={line} />
    </g></g>
    <path d="M-1800 430h4200v90H-1800z" fill="var(--plat)" /><path d="M-1800 430h4200v7H-1800z" fill="var(--plat2)" />
    <path d="M-1800 446h4200v13H-1800z" fill="#e9b72f" /><path d="M-1800 452.500h4200" stroke="#a87a17" strokeWidth="5" strokeDasharray="4 8" />
    <path d="M-1800 0h4200v52H-1800z" fill="var(--roof)" /><path d="M-1800 52h4200v8H-1800z" fill="var(--beam)" />
    <g transform="translate(1705 348) scale(1.4)">
      <CatShape />
    </g>
  </svg>;
}

export function StationSign({ line, name, title, start, end }: {
  line: StationLine;
  name: string;
  title: string;
  start: ReactNode;
  end: ReactNode;
}) {
  return (
    <div className="sign" data-line={line}>
      <div className="sign-face"><p>{name}</p><h1>{title}</h1></div>
      <div className="sign-band" />
      <div className="sign-ends"><span>{start}</span><span>{end}</span></div>
    </div>
  );
}

export function Ticket({ children, className = '', ...props }: ComponentProps<'button'>) {
  return <button type="button" className={`ticket ${className}`} {...props}>{children}</button>;
}
