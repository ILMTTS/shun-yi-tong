export const lotus = `<svg class="emblem" aria-hidden="true" viewBox="0 0 68 66" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">
 <path d="M10 38A25 25 0 1 1 58 38" stroke-width="1.1"/><path d="M34 43C23 34 25 23 34 12c9 11 11 22 0 31Z"/>
 <path d="M34 43C28 28 18 25 9 24c1 11 10 21 25 19Zm0 0c6-15 16-18 25-19-1 11-10 21-25 19Z"/>
 <path d="M34 43C23 38 14 38 3 41c9 11 22 13 31 2Zm0 0c11-5 20-5 31-2-9 11-22 13-31 2Z"/>
 <path d="M16 54q18 6 36 0M25 59q9 3 18 0M34 23v18" stroke-width="1.12"/>
 <circle cx="34" cy="6.5" r="1.6" fill="currentColor" stroke="none"/>
</svg>`;
const paths = {
 write:'<path d="m4 16-1 5 5-1L21 7l-4-4L4 16Zm10-10 4 4M12 21h9"/>',
 star:'<path d="m12 2 3 6.5 7.1.9-5.2 4.9 1.4 7L12 18l-6.3 3.3 1.4-7-5.2-4.9L9 8.5Z"/>',
 switchAccount:'<path d="M4 7h16l-4-4m4 14H4l4 4"/>',
 signOut:'<path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5m0-8h11m-4-4 4 4-4 4"/>',
 info:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="7.5" r="1.25" fill="currentColor" stroke="none"/><path d="M12 11v6" stroke-width="2"/>',
 bell:'<path d="M4 16h16l-1.6-2.5C17.5 12 18 10 17 7.5a5.4 5.4 0 0 0-10 0C6 10 6.5 12 5.6 13.5L4 16Zm5 2.5c1 3.2 5 3.2 6 0M10.5 4a1.5 1.5 0 0 1 3 0M7 13.5h10"/>',
 moon:'<path d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/><path d="M17 2.5q0 4-3.5 4 3.5 0 3.5 4 0-4 3.5-4-3.5 0-3.5-4Z"/>',
 crystals:'<path d="m3 10 2-5 4 2 3 12-5 1-4-10Zm2-5 3 7 1 7M10 8l1-3 4-3 3 5-2 11M11 5l3 3 4-1m-4 1-1 9m3 3 2-8 3-1 .5 4-2 5h-3.5ZM4 21h16"/>',
 cord:'<path d="M9 5.1a8 8 0 1 0 6 0M9 3.75h6v3H9zM11 4v2.5M13 4v2.5M9 6.5 6.5 10m8-3.5 1.5 5M9 19.4l1-1.7m4 0 1 1.7"/><circle cx="6" cy="11" r="1"/><circle cx="16.25" cy="12.5" r="1"/><circle cx="12" cy="20" r="2.15" fill="var(--paper)"/>',
 chat:'<path d="M20.8 11.4c0 4.5-4 8.1-8.8 8.1-1.23 0-2.42-.23-3.49-.65L3 21l1.58-5.02A7.6 7.6 0 0 1 3.2 11.4C3.2 6.9 7.1 3.3 12 3.3s8.8 3.6 8.8 8.1Z"/><path d="M8 11.5h.05m3.95 0h.05m3.95 0h.05" stroke-width="2.1"/>',
 bracelet:'<circle cx="12" cy="3.5" r="2.1"/><circle cx="17.5" cy="5.5" r="2"/><circle cx="20.5" cy="10.5" r="2"/><circle cx="19.5" cy="16.2" r="2"/><circle cx="15" cy="20" r="2"/><circle cx="9" cy="20" r="2"/><circle cx="4.5" cy="16.2" r="2"/><circle cx="3.5" cy="10.5" r="2"/><circle cx="6.5" cy="5.5" r="2"/>',
 censer:'<path d="M4.5 11h15M6.5 11Q7 8 12 8t5.5 3M5 12c-2 4 1.4 7 7 7s9-3 7-7M7 18l-1 3h2l1-2m8-1 1 3h-2l-1-2M5 15Q1 14 2.4 10M19 15q4-1 2.6-5M11 8l1-2 1 2M12 4.5c3-2-2-1.5.7-3"/>',
 arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 left:'<path d="M21 12H3m7-7-7 7 7 7"/>',
 up:'<path d="M12 21V3m-7 7 7-7 7 7"/>',
 down:'<path d="M12 3v18m-7-7 7 7 7-7"/>',
 next:'<path d="m9 5 7 7-7 7"/>',previous:'<path d="m15 5-7 7 7 7"/>',
 out:'<path d="M5 19 19 5M5 5h14v14"/>',
 plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 menu:'<path d="M2.75 6.3h18.5M2.75 12h18.5M2.75 17.7h12"/>',
 tick:'<path d="m3 12 6 6L21 6"/>',
 search:'<circle cx="10.7" cy="10.7" r="7.6"/><path d="m16.1 16.1 5.2 5.2"/>',
 bag:'<path d="M4.25 7.75h15.5L21 21H3L4.25 7.75ZM8.25 10V6a3.75 3.75 0 0 1 7.5 0v4"/>',
 cart:'<path d="M2 3h2l3.1 12.2a2 2 0 0 0 1.9 1.5h9.8a2 2 0 0 0 2-1.6L22 7H5"/><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>',
 favourite:'<path d="M12 20.7 3.9 13a5.6 5.6 0 0 1 7.9-7.95l.2.22.2-.22A5.6 5.6 0 0 1 20.1 13Z"/>',
 user:'<circle cx="12" cy="7.5" r="3.65"/><path d="M4 21v-1.75c0-3 3.6-5.05 8-5.05s8 2.05 8 5.05V21"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
 history:'<path d="M4.1 9A8.6 8.6 0 1 1 4 15m.1-6V4m0 5h5M12 7v5l3 1.8"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
 zoom:'<circle cx="10.7" cy="10.7" r="7.6"/><path d="m16.1 16.1 5.2 5.2M7.2 10.7h7m-3.5-3.5v7"/>',
 play:'<path d="M7.4 4.5 19 12 7.4 19.5Z" fill="currentColor" stroke="none"/>',
 remove:'<path d="M3 6h18M5 6l1.25 15h11.5L19 6M9 6V3h6v3m-5 4v7m4-7v7"/>',
 copy:'<rect x="8" y="8" width="12.5" height="13" rx="1.7"/><path d="M15 5V3H3.6v12H5"/>',
 contact:'<path d="M3.1 20.95 4.5 16A9.22 9.22 0 1 1 8 19.66L3.1 20.95Z"/><path d="M8.34 6.82c.36-.05.83-.05 1.03.35l1.08 2.42c.21.49-.17.94-.67 1.46-.27.28-.12.47.09.78.65 1.02 1.69 1.89 2.63 2.3.37.16.51.1.68-.11l.96-1.1c.18-.21.4-.24.68-.12l2.34 1.13c.33.17.32.46.29.74-.28 1.88-2.12 2.78-3.82 2.31-3.07-.83-6.24-3.48-7.03-6.54-.42-1.59.65-3.49 1.74-3.62Z" fill="currentColor" stroke="none"/>',
 heart:'<path d="M12 21 4 13C-2 6.4 6 0 12 7c6-7 14-.6 8 6l-8 8Z"/><path d="M12 15q-1.4-4 0-5 1.4 1 0 5Zm0 0-3-2m3 2 3-2"/>',
 paw:'<ellipse cx="8.65" cy="5.5" rx="2.05" ry="3" transform="rotate(-10 8.65 5.5)"/><ellipse cx="15.35" cy="5.5" rx="2.05" ry="3" transform="rotate(10 15.35 5.5)"/><ellipse cx="3.8" cy="10.4" rx="1.85" ry="2.65" transform="rotate(-22 3.8 10.4)"/><ellipse cx="20.2" cy="10.4" rx="1.85" ry="2.65" transform="rotate(22 20.2 10.4)"/><path d="M12 10.5c-2.7 0-3.5 2.4-5.5 4.6C3 19 6.2 22.3 9.6 21q2.4-.95 4.8 0c3.4 1.3 6.6-2 3.1-5.9-2-2.2-2.8-4.6-5.5-4.6Z"/>',
 home:'<path d="M2 10q7-.5 10-7 3 6.5 10 7H2Zm3 2v7m14-7v7M2.5 21h19M9 19v-5h6v5M12 2v2"/>',
 flower:'<path d="M12 17C8 13 8 8 12 3c4 5 4 10 0 14ZM12 17C9 10 5 9 2 9c1 6 4 9 10 8Zm0 0c3-7 7-8 10-8-1 6-4 9-10 8Zm-8 2q8 3 16 0"/>',
 shield:'<path d="M12 2c4 2.9 6.8 3.4 8 3.4v5.3c0 5.6-3.9 9-8 11.3-4.1-2.3-8-5.7-8-11.3V5.4C5.2 5.4 8 4.9 12 2Zm0 5-2.9 4.4 2.9 4.4 2.9-4.4Z"/>',
 sun:'<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M20 4l-2 2M6 18l-2 2"/>',
 bond:'<circle cx="8.25" cy="12" r="6.45"/><circle cx="15.75" cy="12" r="6.45"/>',
 guide:'<path d="M3 4h5q4 0 4 3 0-3 4-3h5v15h-5q-4 0-4 2 0-2-4-2H3Zm9 3v14"/>',
 mail:'<rect x="2" y="5" width="20" height="14" rx="1"/><path d="m3 6 9 7 9-7"/>',
 tune:'<path d="M2 7h4m4 0h12M2 17h12m4 0h4"/><circle cx="8" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>'
};
export const icon=(name,cls='')=>{
 if(!paths[name])throw Error('Unknown icon '+name)
 return `<svg class="ico ${cls}" width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" fill="none">${paths[name]}</svg>`
};
export const longArrow=`<svg aria-hidden="true" class="arrowline" width="37" height="16" viewBox="0 0 37 16" fill="none" stroke="currentColor" stroke-width="1.15"><path d="M0 8h35M28 1l7 7-7 7"/></svg>`;
export const stamp=`<svg class="seal" viewBox="0 0 27 50" aria-hidden="true"><rect width="27" height="50" rx="3" fill="#a43c29"/><rect x="2.6" y="2.6" width="21.8" height="44.8" rx="1.6" stroke="#f5d2a9" stroke-width=".78" fill="none"/><g fill="#ffebce" font-size="17" text-anchor="middle" font-family="KaiTi, DFKai-SB, Ming, serif"><text x="13.4" y="20.9">順</text><text x="13.4" y="41">願</text></g></svg>`;
