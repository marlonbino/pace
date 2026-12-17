import { i as __toESM } from "../_runtime.mjs";
import { _ as Bell, a as Plus, c as House, d as Droplets, f as Clock$1, g as BookOpen, h as ChartColumn, i as Target, l as Folder, m as Check, n as UserRound, o as Play, p as ChevronRight, s as Pause, t as X, u as Ellipsis } from "../_libs/lucide-react.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { a as ResponsiveContainer, i as Cell, n as XAxis, r as Bar, t as BarChart } from "../_libs/recharts+[...].mjs";
import { a as DialogOverlay, c as Slot, i as DialogDescription, n as DialogClose, o as DialogPortal, r as DialogContent, s as DialogTitle, t as Dialog } from "../_libs/@radix-ui/react-dialog+[...].mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-CSNYvzsz.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var buttonVariants = cva("press inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-base font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-40", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground",
			secondary: "bg-muted text-foreground",
			ghost: "bg-transparent text-foreground",
			destructive: "bg-transparent text-destructive"
		},
		size: {
			default: "h-12 px-4",
			icon: "size-11"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
function Button({ className, variant, size, asChild, type, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		className: cn(buttonVariants({
			variant,
			size
		}), className),
		type: asChild ? void 0 : type ?? "button",
		...props
	});
}
var PALETTES = [
	[
		0,
		"101a36",
		"263d63",
		"586185",
		"414b68",
		"30496b",
		"182e4b",
		"394969",
		"2e4160",
		"243b56",
		"1d334d",
		"192e41",
		"112637",
		"0e2031",
		"f1f0d6"
	],
	[
		5,
		"202a50",
		"5a567f",
		"b6828e",
		"846e8c",
		"876f8b",
		"3e506f",
		"605779",
		"4a5070",
		"3c4963",
		"343f57",
		"24364c",
		"172c3d",
		"13283a",
		"ffe4bd"
	],
	[
		6.5,
		"627cad",
		"dd9c8d",
		"ffe0a0",
		"d7b389",
		"efbd98",
		"7092a4",
		"9c8d9c",
		"797f8a",
		"67787c",
		"526b6c",
		"3c5756",
		"263f43",
		"20373d",
		"fff2b4"
	],
	[
		8.5,
		"538aba",
		"91b8d8",
		"f9deb0",
		"d5ceb0",
		"accbd2",
		"6d9eaa",
		"8298ad",
		"6f8e91",
		"60867e",
		"50776c",
		"3c6658",
		"2b5247",
		"224239",
		"fff5cf"
	],
	[
		12.5,
		"387eb7",
		"6eb5df",
		"bddfe8",
		"b0dce2",
		"87c6d3",
		"4b88a4",
		"7298b2",
		"608a99",
		"508384",
		"43766f",
		"366358",
		"234d44",
		"1d4138",
		"fff9d9"
	],
	[
		16,
		"467fa9",
		"86b2ca",
		"f7d39a",
		"dcb879",
		"b0c3ba",
		"648d99",
		"8b98a5",
		"7b8c8d",
		"6a837b",
		"5d7967",
		"4b6b55",
		"34513f",
		"273f36",
		"fff1bd"
	],
	[
		17.8,
		"766b94",
		"df8d76",
		"ffd374",
		"ecad64",
		"e8af77",
		"977c80",
		"a5767c",
		"8b6972",
		"715e65",
		"5d555d",
		"4a484a",
		"353d3d",
		"293437",
		"ffeb9c"
	],
	[
		18.6,
		"44476e",
		"b8667d",
		"ff9f62",
		"df755e",
		"cb8c7a",
		"686184",
		"815d79",
		"695672",
		"554c65",
		"474459",
		"353947",
		"27303b",
		"202b38",
		"ffdb91"
	],
	[
		19.5,
		"222c55",
		"4f4b79",
		"a36e8a",
		"806882",
		"6a668a",
		"394c72",
		"5a587d",
		"454b6c",
		"394761",
		"2e3c55",
		"223448",
		"192c40",
		"14273a",
		"fff0c4"
	],
	[
		21,
		"14203e",
		"2c4169",
		"60658c",
		"4a5373",
		"3b5276",
		"203a59",
		"405274",
		"354968",
		"2a405c",
		"223750",
		"1b3044",
		"14283b",
		"112336",
		"f4efd5"
	],
	[
		24,
		"101a36",
		"263d63",
		"586185",
		"414b68",
		"30496b",
		"182e4b",
		"394969",
		"2e4160",
		"243b56",
		"1d334d",
		"192e41",
		"112637",
		"0e2031",
		"f1f0d6"
	]
];
function clamp(x, a = 0, b = 1) {
	return Math.max(a, Math.min(b, x));
}
function mix(a, b, t) {
	let hex = "";
	for (let i = 0; i < 6; i += 2) {
		const av = parseInt(a.slice(i, i + 2), 16);
		const bv = parseInt(b.slice(i, i + 2), 16);
		hex += Math.round(av * (1 - t) + bv * t).toString(16).padStart(2, "0");
	}
	return `#${hex}`;
}
function colors(h) {
	let i = 0;
	while (i < PALETTES.length - 2 && PALETTES[i + 1][0] <= h) i += 1;
	const a = PALETTES[i];
	const b = PALETTES[i + 1];
	const f = (h - a[0]) / (b[0] - a[0]);
	const from = a.slice(1);
	const to = b.slice(1);
	return from.map((v, j) => mix(v, to[j], f));
}
function rng(seed) {
	let s = seed;
	return () => {
		s = s * 16807 % 0x7fffffff;
		return s / 0x7fffffff;
	};
}
var rand = rng(19);
var stars = Array.from({ length: 93 }, (_, i) => ({
	x: rand() * 380,
	y: rand() * 145,
	r: .35 + rand() * .8,
	o: .3 + rand() * .65,
	tw: i % 7 === 0,
	dur: 3 + rand() * 4
}));
var ripples = Array.from({ length: 100 }, () => ({
	x: rand() * 380,
	y: 195 + rand() * 59,
	w: 3 + rand() * 18,
	o: .1 + rand() * .35
}));
var distant = Array.from({ length: 26 }, () => ({
	x: rand() * 380,
	y: 187 + rand() * 7,
	s: .06 + rand() * .13
}));
var grasses = Array.from({ length: 100 }, () => {
	return `M${rand() * 380} ${249 + rand() * 15}q${rand() * 6 - 3} -9 ${rand() * 11 - 5} -${5 + rand() * 15}`;
});
var lights = Array.from({ length: 27 }, () => ({
	x: rand() * 380,
	y: 181 + rand() * 9,
	r: .4 + rand() * .8
}));
function visual(minutes) {
	const h = (minutes % 1440 + 1440) % 1440 / 60;
	const c = colors(h);
	const sunlight = clamp((h - 5.7) / .7) * clamp((19 - h) / .65);
	const night = 1 - clamp((h - 5) / 1.7) * clamp((20.2 - h) / 1.7);
	const phase = clamp((h - 6) / 12.5);
	return {
		c,
		sunlight,
		night,
		sx: 268 + 54 * phase,
		sy: 147 - 100 * Math.sin(phase * Math.PI),
		sunR: 28 + 7 * Math.abs(Math.cos(phase * Math.PI))
	};
}
function LandscapeInner({ minutes }) {
	const { c, sunlight, night, sx, sy, sunR } = visual(minutes);
	const shineX = (night > .5 ? 302 : sx) - 296;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: "sky-svg",
		viewBox: "0 0 380 330",
		preserveAspectRatio: "xMidYMid slice",
		"aria-hidden": true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("defs", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: "sky",
					x1: "0",
					y1: "0",
					x2: "0",
					y2: "1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "0",
							stopColor: c[0]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "0.39",
							stopColor: c[1]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "0.65",
							stopColor: c[2]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
							offset: "1",
							stopColor: c[3]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: "water",
					x1: "0",
					y1: "0",
					x2: "0",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "0",
						stopColor: c[4]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "1",
						stopColor: c[5]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("radialGradient", {
					id: "glow",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "0",
						stopColor: c[13],
						stopOpacity: "0.45"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "1",
						stopColor: c[13],
						stopOpacity: "0"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
					id: "reflection",
					x1: "0",
					y1: "0",
					x2: "0",
					y2: "1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "0",
						stopColor: c[13],
						stopOpacity: "0.85"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
						offset: "1",
						stopColor: c[13],
						stopOpacity: "0"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("clipPath", {
					id: "waterClip",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M0 193Q65 188 130 199T257 194T380 191V330H0Z" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("mask", {
					id: "crescent",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						width: "380",
						height: "330",
						fill: "white"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "313",
						cy: "49",
						r: "23",
						fill: "black"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("filter", {
					id: "grain",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("feTurbulence", {
						type: "fractalNoise",
						baseFrequency: "0.8",
						numOctaves: 3,
						stitchTiles: "stitch"
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
					id: "tree",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M0 0Q2-20 0-33L-10-46-7-48 1-39 6-49 8-48 4-35 6-23 12-37 24-45 25-43 15-34 8-19 6 0Z" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M-8-44Q-20-56-33-49Q-46-52-50-45Q-59-44-58-40Q-42-36-25-40Q-12-39-8-44Z" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M-18-48Q-16-55-7-54Q-3-60 5-57Q11-62 22-56Q33-56 34-51Q43-52 47-47Q33-43 21-45Q8-42-5-45Q-14-44-18-48Z" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M11-39Q22-46 32-43Q45-47 53-41Q64-42 65-36Q59-33 48-35Q32-31 20-35Z" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M-34-38Q-25-44-13-42Q-4-45 0-40Q4-38 3-34Q-12-31-24-35Z" })
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				width: "380",
				height: "330",
				fill: "url(#sky)"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
				opacity: night,
				children: stars.map((star, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					className: star.tw ? "star-twinkle" : void 0,
					style: star.tw ? { animationDuration: `${star.dur}s` } : void 0,
					cx: star.x,
					cy: star.y,
					r: star.r,
					fill: "#fffce6",
					opacity: star.o
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				opacity: sunlight,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: sx,
					cy: sy,
					r: "107",
					fill: "url(#glow)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: sx,
					cy: sy,
					r: sunR,
					fill: c[13]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				opacity: night,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "302",
					cy: "59",
					r: "58",
					fill: "url(#glow)",
					opacity: "0.27"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "302",
					cy: "59",
					r: "24",
					fill: "#f7f2d7",
					mask: "url(#crescent)"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				fill: "#fff4e3",
				opacity: .1 + .25 * sunlight,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M156 71Q165 65 177 66Q182 59 197 62Q207 59 214 66L238 70Q215 73 188 72Z" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M290 111Q303 107 316 108Q324 101 336 105Q348 105 351 109L380 111Z" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M26 42Q45 40 52 35Q65 34 75 37L101 41Q73 44 26 42Z" })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
				fill: "none",
				stroke: "#263a4e",
				strokeWidth: "1.4",
				opacity: sunlight * .76,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M238 75q6-4 11 1 4-7 11-6M260 88q5-3 8 1 3-5 8-5M218 60q4-3 8 1 3-5 8-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 163L33 151 60 155 88 135 106 133 118 126 128 129 151 117 169 122 184 112 199 115 213 134 237 141 250 153 286 145 309 132 322 137 333 131 347 137 380 121V220H0Z",
				fill: c[6]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M151 117 169 122 184 112 199 115 213 134 237 141 250 153 211 144 194 130 188 138 170 131 156 139 129 143Z",
				fill: "#fff1d6",
				opacity: .06 + .2 * sunlight
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 169Q61 151 120 164T227 166Q267 154 296 164T380 143V218H0Z",
				fill: c[7]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 183Q56 159 116 174T214 181Q248 172 288 178T380 166V215H0Z",
				fill: c[8]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 194Q63 190 127 196T275 189Q326 180 380 188V230H0Z",
				fill: c[9]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
				fill: c[9],
				children: distant.map((tree, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("use", {
					href: "#tree",
					transform: `translate(${tree.x} ${tree.y}) scale(${tree.s})`
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				clipPath: "url(#waterClip)",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						y: "187",
						width: "380",
						height: "143",
						fill: "url(#water)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M285 190H307L326 270H264Z",
						fill: "url(#reflection)",
						opacity: .28 + sunlight * .55 + night * .35,
						transform: `translate(${shineX} 0)`
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
						fill: "none",
						stroke: "#ffedcc",
						strokeWidth: "0.85",
						opacity: .4 + sunlight * .55,
						children: ripples.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
							d: `M${r.x} ${r.y}h${r.w}`,
							opacity: r.o
						}, i))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 208Q35 194 92 208T152 218Q185 224 212 221Q183 230 137 229T83 242Q129 259 210 257L380 274V330H0Z",
				fill: c[10]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M380 203Q343 206 329 213T274 228Q302 238 325 238T380 250Z",
				fill: c[10]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
				fill: c[11],
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("use", {
						href: "#tree",
						transform: "translate(340 217) scale(0.89)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("use", {
						href: "#tree",
						transform: "translate(310 222) scale(0.35)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("use", {
						href: "#tree",
						transform: "translate(45 207) scale(0.46)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("use", {
						href: "#tree",
						transform: "translate(71 209) scale(0.28)"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: "M0 226Q43 218 71 238T139 245Q171 244 203 261T295 252Q330 235 380 237V330H0Z",
				fill: c[12]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
				fill: "none",
				stroke: c[12],
				strokeWidth: "1",
				children: grasses.map((d, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d }, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("g", {
				fill: "#ffdb88",
				opacity: night * .92,
				children: lights.map((l, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: l.x,
					cy: l.y,
					r: l.r
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				width: "380",
				height: "330",
				filter: "url(#grain)",
				opacity: "0.045",
				style: { mixBlendMode: "soft-light" }
			})
		]
	});
}
var Landscape = (0, import_react.memo)(LandscapeInner);
var SAMPLE = [
	"Review client brief",
	"Map site structure",
	"Create wireframes",
	"Choose typography",
	"Design homepage",
	"Design product pages",
	"Build navigation",
	"Build contact form",
	"Test mobile layouts",
	"Review performance",
	"Client review",
	"Publish website"
];
var sampleMilestones = SAMPLE.join("\n");
var initialData = {
	preview: 390,
	live: false,
	seconds: 766,
	water: 2540,
	book: 5270,
	interval: 30,
	activityName: "Routine check",
	paused: false,
	doneCount: 13,
	missed: 3,
	saving: 22e3,
	savingTarget: 3e4,
	savingName: "Monthly savings",
	projectName: "Website redesign",
	projectDays: 5,
	tasks: SAMPLE.map((name, i) => ({
		name,
		done: i < 5
	})),
	extras: [],
	prompted: false
};
var PRESETS = [
	{
		id: "dawn",
		label: "Dawn",
		minutes: 390
	},
	{
		id: "morning",
		label: "Morning",
		minutes: 540
	},
	{
		id: "noon",
		label: "Noon",
		minutes: 750
	},
	{
		id: "sunset",
		label: "Sunset",
		minutes: 1080
	},
	{
		id: "night",
		label: "Night",
		minutes: 1290
	}
];
var WEEK = [
	"M",
	"T",
	"W",
	"T",
	"F",
	"S",
	"S"
];
var WEEK_SAMPLE = [
	62,
	75,
	68,
	89,
	73,
	92
];
function weekBars(today) {
	return [...WEEK_SAMPLE, today].map((v, i) => ({
		id: `${WEEK[i]}-${i}`,
		d: WEEK[i],
		v
	}));
}
function pad(n) {
	return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}
function parts(total) {
	const s = Math.max(0, Math.floor(total));
	return {
		h: pad(s / 3600),
		m: pad(s % 3600 / 60),
		s: pad(s % 60)
	};
}
function formatDuration(total) {
	const p = parts(total);
	return total >= 3600 ? `${p.h}:${p.m}:${p.s}` : `${p.m}:${p.s}`;
}
function countdownLabel(total) {
	return total <= 0 ? "Due" : formatDuration(total);
}
function clockTime(mins) {
	const m = (Math.floor(mins) % 1440 + 1440) % 1440;
	const h24 = Math.floor(m / 60);
	return `${h24 % 12 || 12}:${pad(m % 60)} ${h24 < 12 ? "AM" : "PM"}`;
}
function nairobiMinutes(date = /* @__PURE__ */ new Date()) {
	return (date.getUTCHours() * 60 + date.getUTCMinutes() + 180) % 1440;
}
function nairobiDate(date = /* @__PURE__ */ new Date()) {
	return new Intl.DateTimeFormat("en-GB", {
		timeZone: "Africa/Nairobi",
		weekday: "long",
		day: "numeric",
		month: "long"
	}).format(date);
}
function hourOf(minutes) {
	return (minutes % 1440 + 1440) % 1440 / 60;
}
function greetingFor(minutes) {
	const h = hourOf(minutes);
	if (h < 5) return "Still awake";
	if (h < 12) return "Good morning";
	if (h < 17) return "Good afternoon";
	if (h < 22) return "Good evening";
	return "Good night";
}
function sceneName(minutes) {
	const h = hourOf(minutes);
	if (h < 5) return "Moonlit stillness";
	if (h < 6) return "Before sunrise";
	if (h < 7.5) return "First light";
	if (h < 11) return "Morning breeze";
	if (h < 15) return "High sun";
	if (h < 17) return "Afternoon light";
	if (h < 18.5) return "Golden hour";
	if (h < 19.5) return "Last light";
	if (h < 21) return "Blue hour";
	return "Moonlit stillness";
}
function presetIndex(minutes) {
	const h = hourOf(minutes);
	if (h < 5 || h >= 19.5) return 4;
	if (h < 7.5) return 0;
	if (h < 11) return 1;
	if (h < 17) return 2;
	return 3;
}
function everyLabel(min) {
	if (min === 60) return "Every hour";
	if (min > 60 && min % 60 === 0) {
		const h = min / 60;
		return `Every ${h} ${h === 1 ? "hour" : "hours"}`;
	}
	return `Every ${min} min`;
}
function consistency(done, missed) {
	const total = done + missed;
	if (total <= 0) return 0;
	return Math.round(done / total * 100);
}
function money(n) {
	return `KSh ${Math.round(n).toLocaleString("en-KE")}`;
}
function tick(d, nowMinutes) {
	return {
		...d,
		seconds: !d.paused && d.seconds > 0 ? d.seconds - 1 : d.seconds,
		water: Math.max(0, d.water - 1),
		book: Math.max(0, d.book - 1),
		preview: d.live ? nowMinutes : d.preview
	};
}
var KEY = "pace.v1";
function isTask(v) {
	if (!v || typeof v !== "object") return false;
	const t = v;
	return typeof t.name === "string" && typeof t.done === "boolean";
}
function isExtra(v) {
	if (!v || typeof v !== "object") return false;
	const t = v;
	if (typeof t.id !== "string" || typeof t.name !== "string") return false;
	if (t.type !== "repeat" && t.type !== "goal" && t.type !== "project") return false;
	if (typeof t.info !== "string" || typeof t.done !== "boolean") return false;
	if (t.list && !Array.isArray(t.list)) return false;
	if (t.list && !t.list.every(isTask)) return false;
	return true;
}
function num(v, fallback) {
	return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : fallback;
}
function str(v, fallback) {
	return typeof v === "string" && v.trim() ? v : fallback;
}
function loadPace() {
	if (typeof localStorage === "undefined") return null;
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return null;
		const o = JSON.parse(raw);
		const seconds = num(o.seconds, initialData.seconds);
		return {
			...initialData,
			preview: Math.min(1439, num(o.preview, initialData.preview)),
			live: !!o.live,
			seconds,
			water: num(o.water, initialData.water),
			book: num(o.book, initialData.book),
			interval: Math.max(1, Math.round(num(o.interval, initialData.interval))),
			activityName: str(o.activityName, initialData.activityName),
			paused: !!o.paused,
			doneCount: num(o.doneCount, initialData.doneCount),
			missed: num(o.missed, initialData.missed),
			saving: num(o.saving, initialData.saving),
			savingTarget: Math.max(1, num(o.savingTarget, initialData.savingTarget)),
			savingName: str(o.savingName, initialData.savingName),
			projectName: str(o.projectName, initialData.projectName),
			projectDays: Math.max(1, Math.round(num(o.projectDays, initialData.projectDays))),
			tasks: Array.isArray(o.tasks) ? o.tasks.filter(isTask) : initialData.tasks,
			extras: Array.isArray(o.extras) ? o.extras.filter(isExtra) : initialData.extras,
			prompted: seconds === 0 ? true : !!o.prompted
		};
	} catch {
		return null;
	}
}
function savePace(data) {
	try {
		localStorage.setItem(KEY, JSON.stringify(data));
	} catch {}
}
function usePace() {
	const [data, setData] = (0, import_react.useState)(initialData);
	const [playing, setPlaying] = (0, import_react.useState)(false);
	const [now, setNow] = (0, import_react.useState)(null);
	const [dateLabel, setDateLabel] = (0, import_react.useState)("");
	const dataRef = (0, import_react.useRef)(data);
	const playRef = (0, import_react.useRef)(0);
	const tweenRef = (0, import_react.useRef)(0);
	dataRef.current = data;
	const commit = (0, import_react.useCallback)((next, save = true) => {
		dataRef.current = next;
		setData(next);
		if (save) savePace(next);
	}, []);
	const stopMotion = (0, import_react.useCallback)(() => {
		cancelAnimationFrame(playRef.current);
		cancelAnimationFrame(tweenRef.current);
		setPlaying(false);
	}, []);
	(0, import_react.useEffect)(() => {
		const stored = loadPace();
		if (stored) {
			dataRef.current = stored;
			setData(stored);
		}
		setNow(nairobiMinutes());
		setDateLabel(nairobiDate());
	}, []);
	(0, import_react.useEffect)(() => {
		const id = window.setInterval(() => {
			const nowMinutes = nairobiMinutes();
			setNow(nowMinutes);
			setData((d) => {
				const next = tick(d, nowMinutes);
				dataRef.current = next;
				return next;
			});
		}, 1e3);
		const save = () => savePace(dataRef.current);
		window.addEventListener("pagehide", save);
		return () => {
			window.clearInterval(id);
			window.removeEventListener("pagehide", save);
			save();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!playing) return;
		let last = performance.now();
		const frame = (t) => {
			const dt = t - last;
			if (dt > 32) {
				last = t;
				setData((d) => {
					const next = {
						...d,
						live: false,
						preview: (d.preview + Math.min(dt, 100) * .06) % 1440
					};
					dataRef.current = next;
					return next;
				});
			}
			playRef.current = requestAnimationFrame(frame);
		};
		playRef.current = requestAnimationFrame(frame);
		return () => cancelAnimationFrame(playRef.current);
	}, [playing]);
	return {
		data,
		now,
		dateLabel,
		playing,
		commit,
		scrub: (0, import_react.useCallback)((minutes) => {
			stopMotion();
			commit({
				...dataRef.current,
				preview: minutes,
				live: false
			}, false);
		}, [commit, stopMotion]),
		goLive: (0, import_react.useCallback)(() => {
			stopMotion();
			commit({
				...dataRef.current,
				live: true,
				preview: nairobiMinutes()
			});
		}, [commit, stopMotion]),
		togglePlay: (0, import_react.useCallback)(() => {
			cancelAnimationFrame(tweenRef.current);
			setData((d) => ({
				...d,
				live: false
			}));
			setPlaying((p) => !p);
		}, []),
		setPreset: (0, import_react.useCallback)((target) => {
			stopMotion();
			const from = dataRef.current.preview;
			let diff = target - from;
			if (Math.abs(diff) > 720) diff += diff > 0 ? -1440 : 1440;
			const start = performance.now();
			const step = (t) => {
				const f = Math.min(1, (t - start) / 850);
				const e = f * f * (3 - 2 * f);
				const preview = ((from + diff * e) % 1440 + 1440) % 1440;
				setData((d) => {
					const next = {
						...d,
						preview,
						live: false
					};
					dataRef.current = next;
					return next;
				});
				if (f < 1) tweenRef.current = requestAnimationFrame(step);
			};
			tweenRef.current = requestAnimationFrame(step);
		}, [stopMotion]),
		markPrompted: (0, import_react.useCallback)(() => {
			setData((d) => d.prompted ? d : {
				...d,
				prompted: true
			});
		}, [])
	};
}
function Mark() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: "mark",
		viewBox: "0 0 24 24",
		"aria-hidden": true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M3 17 10 5h5L8 17z",
			fill: "currentColor"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: "M10 19 17 7h4l-7 12z",
			fill: "currentColor",
			opacity: "0.45"
		})]
	});
}
function Meter({ value }) {
	const v = Math.max(0, Math.min(100, value));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "meter mt-3",
		role: "progressbar",
		"aria-valuenow": Math.round(v),
		"aria-valuemin": 0,
		"aria-valuemax": 100,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { width: `${v}%` } })
	});
}
function Clock({ seconds }) {
	const p = parts(seconds);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
		className: "display clock",
		"aria-label": `${p.h} hours ${p.m} minutes ${p.s} seconds`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.h }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"data-colon": true,
				children: ":"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.m }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"data-colon": true,
				children: ":"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				"data-sec": true,
				children: p.s
			})
		]
	});
}
function PaceApp() {
	const pace = usePace();
	const { data, now, dateLabel, playing, markPrompted } = pace;
	const [node, setNode] = (0, import_react.useState)(null);
	const [tab, setTab] = (0, import_react.useState)("today");
	const [sheet, setSheet] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!toast) return;
		const id = window.setTimeout(() => setToast(null), 2400);
		return () => window.clearTimeout(id);
	}, [toast]);
	(0, import_react.useEffect)(() => {
		if (data.seconds !== 0 || data.paused || data.prompted) return;
		markPrompted();
		if (sheet) setToast(`${data.activityName} is due.`);
		else setSheet({ kind: "reminder" });
	}, [
		data.seconds,
		data.paused,
		data.prompted,
		data.activityName,
		sheet,
		markPrompted
	]);
	const scene = sceneName(data.preview);
	const activePreset = presetIndex(data.preview);
	const rate = consistency(data.doneCount, data.missed);
	const dayPct = data.preview / 1439 * 100;
	function notify(message) {
		setToast(message);
	}
	function close() {
		setSheet(null);
	}
	function finishActive() {
		if (data.paused) {
			pace.commit({
				...data,
				paused: false
			});
			notify("Resumed.");
			return;
		}
		const doneCount = data.doneCount + 1;
		pace.commit({
			...data,
			paused: false,
			doneCount,
			seconds: data.interval * 60,
			prompted: false
		});
		close();
		notify(`Kept. ${doneCount} today.`);
	}
	function snooze(which) {
		if (which === "water") pace.commit({
			...data,
			water: 300
		});
		else if (which === "book") pace.commit({
			...data,
			book: 300
		});
		else pace.commit({
			...data,
			paused: false,
			seconds: 300,
			prompted: false
		});
		close();
		notify("Snoozed for 5 minutes.");
	}
	function skipActive() {
		const missed = data.missed + 1;
		pace.commit({
			...data,
			missed,
			paused: false,
			seconds: data.interval * 60,
			prompted: false
		});
		close();
		notify("Skipped this one.");
	}
	function togglePause() {
		const paused = !data.paused;
		pace.commit({
			...data,
			paused
		});
		close();
		notify(paused ? "Paused." : "Resumed.");
	}
	const page = tab === "today" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Today, {
		data,
		now,
		dateLabel,
		rate,
		dayPct,
		activePreset,
		onScrub: pace.scrub,
		onPreset: pace.setPreset,
		onDone: finishActive,
		onSnooze: () => snooze(),
		onMore: () => setSheet({ kind: "options" }),
		onRoutine: (which) => setSheet({
			kind: "routine",
			which,
			name: which === "water" ? "Drink water" : "Read a book",
			every: which === "water" ? 60 : 120
		}),
		onProject: () => setSheet({ kind: "project" }),
		onGoal: () => setSheet({ kind: "goal" }),
		onExtra: (id) => setSheet({
			kind: "extra",
			id
		}),
		onRhythm: () => setTab("rhythm")
	}) : tab === "targets" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Targets, {
		data,
		onNew: () => setSheet({ kind: "choose" }),
		onActive: () => setSheet({ kind: "options" }),
		onRoutine: (which) => setSheet({
			kind: "routine",
			which,
			name: which === "water" ? "Drink water" : "Read a book",
			every: which === "water" ? 60 : 120
		}),
		onProject: () => setSheet({ kind: "project" }),
		onGoal: () => setSheet({ kind: "goal" }),
		onExtra: (id) => setSheet({
			kind: "extra",
			id
		})
	}) : tab === "rhythm" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rhythm, {
		data,
		rate
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(You, {
		onLive: () => {
			pace.goLive();
			setTab("today");
			notify("Using Nairobi time.");
		},
		onReminder: () => setSheet({ kind: "reminder" })
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "stage",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "device",
			ref: setNode,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "sky",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Landscape, { minutes: data.preview }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sky-top",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "chip",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mark, {}), "pace"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "chip chip-icon",
									"aria-label": "Reminders",
									onClick: () => setSheet({ kind: "reminder" }),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, {
										className: "size-4",
										strokeWidth: 1.75
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "chip chip-icon",
									"aria-label": "Profile",
									onClick: () => setTab("you"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-medium",
										children: "M"
									})
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "scene-bar",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "chip min-w-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: scene
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex shrink-0 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "chip chip-icon",
									"aria-label": playing ? "Pause day cycle" : "Play day cycle",
									onClick: pace.togglePlay,
									children: playing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pause, {
										className: "size-4",
										strokeWidth: 1.75
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {
										className: "size-4 translate-x-px",
										strokeWidth: 1.75
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: cn("chip", data.live && "chip-on"),
									"aria-pressed": data.live,
									onClick: pace.goLive,
									children: "Now"
								})]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "paper",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "scroller",
						children: page
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
						className: "nav",
						"aria-label": "Primary",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
								tab: "today",
								current: tab,
								onSelect: setTab,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(House, {
									strokeWidth: 1.75,
									className: "size-5"
								}),
								label: "Today"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
								tab: "targets",
								current: tab,
								onSelect: setTab,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, {
									strokeWidth: 1.75,
									className: "size-5"
								}),
								label: "Targets"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
								tab: "rhythm",
								current: tab,
								onSelect: setTab,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, {
									strokeWidth: 1.75,
									className: "size-5"
								}),
								label: "Rhythm"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NavButton, {
								tab: "you",
								current: tab,
								onSelect: setTab,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserRound, {
									strokeWidth: 1.75,
									className: "size-5"
								}),
								label: "You"
							})
						]
					})]
				}),
				node && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaceSheet, {
					container: node,
					sheet,
					data,
					onClose: close,
					onDone: finishActive,
					onSnooze: snooze,
					onSkip: skipActive,
					onPause: togglePause,
					onEdit: () => setSheet({
						kind: "create",
						type: "repeat",
						edit: true
					}),
					onChoose: (type) => setSheet({
						kind: "create",
						type
					}),
					onBack: () => setSheet({ kind: "choose" }),
					notify,
					commit: pace.commit
				}),
				toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "toast",
					role: "status",
					children: toast
				})
			]
		})
	});
}
function NavButton({ tab, current, onSelect, icon, label }) {
	const on = tab === current;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: on ? "on" : void 0,
		"aria-current": on ? "page" : void 0,
		onClick: () => onSelect(tab),
		children: [icon, label]
	});
}
function Today({ data, now, dateLabel, rate, dayPct, activePreset, onScrub, onPreset, onDone, onSnooze, onMore, onRoutine, onProject, onGoal, onExtra, onRhythm }) {
	const due = data.paused ? "Paused" : data.seconds === 0 ? "Due now" : now == null ? everyLabel(data.interval) : `${everyLabel(data.interval)} · due ${clockTime(now + data.seconds / 60)}`;
	const tasksDone = data.tasks.filter((t) => t.done).length;
	const projectPct = data.tasks.length ? Math.round(tasksDone / data.tasks.length * 100) : 0;
	const goalPct = Math.min(100, Math.round(data.saving / data.savingTarget * 100));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-6 pt-7 pb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-h-5 text-sm text-muted-foreground",
				children: [
					dateLabel || "Today",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						"aria-hidden": true,
						children: " · "
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: "font-medium text-foreground",
						onClick: onRhythm,
						children: "Day 6"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
				className: "mt-1 text-2xl font-medium tracking-tight",
				children: [greetingFor(data.preview), ", Marlon"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted-foreground",
						children: data.paused ? "Paused" : data.seconds === 0 ? "Due now" : "Up next"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "mt-1 text-lg font-medium tracking-tight",
						children: data.activityName
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { seconds: data.seconds })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted-foreground",
						children: due
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						className: "mt-5 w-full",
						onClick: onDone,
						children: [data.paused ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, {
							className: "size-4 translate-x-px",
							strokeWidth: 1.75
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
							className: "size-4",
							strokeWidth: 2
						}), data.paused ? "Resume" : "Mark done"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-1 flex justify-center gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							className: "text-muted-foreground",
							onClick: onSnooze,
							children: "Snooze 5 min"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "ghost",
							className: "text-muted-foreground",
							"aria-label": "Activity options",
							onClick: onMore,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, {
								className: "size-4",
								strokeWidth: 1.75
							}), "More"]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium",
							children: "Daylight"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm tabular-nums text-muted-foreground",
							children: [clockTime(data.preview), data.live ? " · Nairobi" : ""]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "ruler",
						type: "range",
						min: 0,
						max: 1439,
						step: 1,
						value: Math.round(data.preview),
						"aria-label": "Preview time of day",
						onChange: (e) => onScrub(Number(e.target.value)),
						style: { background: `linear-gradient(to right, var(--foreground) ${dayPct}%, var(--border) ${dayPct}%)` }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-between",
						children: PRESETS.map((preset, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: cn("preset", i === activePreset && "on"),
							onClick: () => onPreset(preset.minutes),
							children: preset.label
						}, preset.id))
					}),
					!data.live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-muted-foreground",
						children: "Dragging the day changes the light only. Your countdown keeps its own time."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "mt-8 w-full text-left",
				onClick: onRhythm,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-medium",
						children: "Kept"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-sm tabular-nums text-muted-foreground",
						children: [
							data.doneCount,
							" kept · ",
							rate,
							"%"
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, { value: rate })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Next"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScheduleRow, {
						time: now == null ? "" : clockTime(now + data.water / 60),
						title: "Drink water",
						meta: "Every hour",
						remain: countdownLabel(data.water),
						onClick: () => onRoutine("water")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScheduleRow, {
						time: now == null ? "" : clockTime(now + data.book / 60),
						title: "Read a book",
						meta: "Every 2 hours",
						remain: countdownLabel(data.book),
						onClick: () => onRoutine("book")
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "mt-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-medium",
					children: "Underway"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressRow, {
							title: data.projectName,
							meta: `${tasksDone} of ${data.tasks.length} · ${data.projectDays} days`,
							value: projectPct,
							onClick: onProject
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressRow, {
							title: data.savingName,
							meta: `${money(data.saving)} of ${money(data.savingTarget)}`,
							value: goalPct,
							onClick: onGoal
						}),
						data.extras.map((extra) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ProgressRow, {
							title: extra.name,
							meta: extra.info,
							value: extra.list ? listPct(extra.list) : extra.done ? 100 : 0,
							onClick: () => onExtra(extra.id)
						}, extra.id))
					]
				})]
			})
		]
	});
}
function ScheduleRow({ time, title, meta, remain, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: "row-line",
		onClick,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm tabular-nums text-muted-foreground",
				children: time
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "min-w-0",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block font-medium",
					children: title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-0.5 block text-sm text-muted-foreground",
					children: meta
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm font-medium tabular-nums",
				children: remain
			})
		]
	});
}
function ProgressRow({ title, meta, value, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: "block w-full border-t border-border py-4 text-left first:border-t-0",
		onClick,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "flex items-baseline justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-sm tabular-nums text-muted-foreground",
					children: [Math.round(value), "%"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 block text-sm text-muted-foreground",
				children: meta
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, { value })
		]
	});
}
function listPct(list) {
	if (!list.length) return 0;
	return Math.round(list.filter((t) => t.done).length / list.length * 100);
}
function Targets({ data, onNew, onActive, onRoutine, onProject, onGoal, onExtra }) {
	const done = data.tasks.filter((t) => t.done).length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-6 pt-7 pb-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-medium tracking-tight",
				children: "Targets"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "Routines, goals, and projects in one list."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				className: "mt-5 w-full",
				onClick: onNew,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
					className: "size-4",
					strokeWidth: 1.75
				}), "New target"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetRow, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock$1, {
							className: "size-4",
							strokeWidth: 1.75
						}),
						title: data.activityName,
						meta: everyLabel(data.interval),
						onClick: onActive
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetRow, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Droplets, {
							className: "size-4",
							strokeWidth: 1.75
						}),
						title: "Drink water",
						meta: "Every hour",
						onClick: () => onRoutine("water")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetRow, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, {
							className: "size-4",
							strokeWidth: 1.75
						}),
						title: "Read a book",
						meta: "Every 2 hours",
						onClick: () => onRoutine("book")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetRow, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Folder, {
							className: "size-4",
							strokeWidth: 1.75
						}),
						title: data.projectName,
						meta: `${done} of ${data.tasks.length} milestones`,
						onClick: onProject
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetRow, {
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, {
							className: "size-4",
							strokeWidth: 1.75
						}),
						title: data.savingName,
						meta: money(data.saving),
						onClick: onGoal
					}),
					data.extras.map((extra) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetRow, {
						icon: extra.type === "project" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Folder, {
							className: "size-4",
							strokeWidth: 1.75
						}) : extra.type === "goal" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Target, {
							className: "size-4",
							strokeWidth: 1.75
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock$1, {
							className: "size-4",
							strokeWidth: 1.75
						}),
						title: extra.name,
						meta: extra.info,
						onClick: () => onExtra(extra.id)
					}, extra.id))
				]
			})
		]
	});
}
function TargetRow({ icon, title, meta, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: "flex w-full items-center gap-3 border-t border-border py-4 text-left first:border-t-0",
		onClick,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: icon
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "block font-medium",
					children: title
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mt-0.5 block truncate text-sm text-muted-foreground",
					children: meta
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
				className: "size-4 shrink-0 text-muted-foreground",
				strokeWidth: 1.75
			})
		]
	});
}
function Rhythm({ data, rate }) {
	const [mounted, setMounted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => setMounted(true), []);
	const rows = weekBars(rate);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-6 pt-7 pb-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-medium tracking-tight",
				children: "Rhythm"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "Kept against missed, for today."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "display mt-8 text-6xl",
				children: [rate, "%"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-sm text-muted-foreground",
				children: [
					data.doneCount,
					" kept · ",
					data.missed,
					" missed or skipped"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-10 text-base font-medium",
				children: "Last seven days"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 h-40",
				children: mounted && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
					width: "100%",
					height: "100%",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
						data: rows,
						margin: {
							top: 8,
							right: 0,
							left: 0,
							bottom: 0
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
							dataKey: "d",
							axisLine: false,
							tickLine: false,
							tick: {
								fill: "var(--muted-foreground)",
								fontSize: 12
							}
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
							dataKey: "v",
							radius: [
								4,
								4,
								0,
								0
							],
							maxBarSize: 22,
							children: rows.map((row, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cell, {
								fill: "var(--foreground)",
								fillOpacity: i === rows.length - 1 ? 1 : .28
							}, row.id))
						})]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm text-muted-foreground",
				children: "Monday through Saturday are a sample. Today follows what you keep."
			})
		]
	});
}
function You({ onLive, onReminder }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-6 pt-7 pb-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-2xl font-medium tracking-tight",
				children: "Marlon"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted-foreground",
				children: "Nairobi, Kenya"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "mt-10 text-base font-medium",
				children: "Time"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-pretty text-muted-foreground",
				children: "The landscape follows a full day. Now uses Nairobi time. Sunrise and sunset here are a study, not a forecast."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "mt-4 w-full",
				onClick: onLive,
				children: "Use Nairobi time"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				className: "mt-2 w-full",
				onClick: onReminder,
				children: "Preview a reminder"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-10 text-sm text-muted-foreground",
				children: "Pace keeps this session on your phone. Reminders are simulated."
			})
		]
	});
}
function PaceSheet({ container, sheet, data, onClose, onDone, onSnooze, onSkip, onPause, onEdit, onChoose, onBack, notify, commit }) {
	const titleId = (0, import_react.useId)();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open: sheet !== null,
		onOpenChange: (open) => {
			if (!open) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, {
			container,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "sheet-overlay" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sheet-content",
				"aria-labelledby": titleId,
				children: sheet && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetBody, {
					sheet,
					data,
					titleId,
					onClose,
					onDone,
					onSnooze,
					onSkip,
					onPause,
					onEdit,
					onChoose,
					onBack,
					notify,
					commit
				})
			})]
		})
	});
}
function SheetFrame({ titleId, title, description, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "px-6 pt-3 pb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto h-1 w-8 rounded-full bg-border" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-5 flex items-start justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						id: titleId,
						className: "display text-3xl text-balance",
						children: title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: "mt-2 text-sm text-pretty text-muted-foreground",
						children: description
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
					className: "press grid size-11 shrink-0 place-items-center rounded-full bg-muted",
					"aria-label": "Close",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "size-4",
						strokeWidth: 1.75
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-5",
				children
			})
		]
	});
}
function SheetBody(props) {
	const { sheet, data } = props;
	if (sheet.kind === "options") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetFrame, {
		titleId: props.titleId,
		title: data.activityName,
		description: everyLabel(data.interval),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					className: "w-full",
					onClick: props.onPause,
					children: data.paused ? "Resume" : "Pause"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					className: "w-full",
					onClick: props.onEdit,
					children: "Edit activity"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "destructive",
					className: "w-full",
					onClick: props.onSkip,
					children: "Skip this reminder"
				})
			]
		})
	});
	if (sheet.kind === "routine") {
		const remain = sheet.which === "water" ? data.water : data.book;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetFrame, {
			titleId: props.titleId,
			title: sheet.name,
			description: everyLabel(sheet.every),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "display text-5xl",
				children: countdownLabel(remain)
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-6 flex flex-col gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					className: "w-full",
					onClick: () => {
						const doneCount = data.doneCount + 1;
						props.commit({
							...data,
							doneCount,
							water: sheet.which === "water" ? sheet.every * 60 : data.water,
							book: sheet.which === "book" ? sheet.every * 60 : data.book
						});
						props.onClose();
						props.notify(`Kept. ${doneCount} today.`);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
						className: "size-4",
						strokeWidth: 2
					}), "Mark done"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					className: "w-full",
					onClick: () => props.onSnooze(sheet.which),
					children: "Snooze 5 min"
				})]
			})]
		});
	}
	if (sheet.kind === "project") {
		const done = data.tasks.filter((t) => t.done).length;
		const left = data.tasks.length - done;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetFrame, {
			titleId: props.titleId,
			title: data.projectName,
			description: `${done} of ${data.tasks.length} milestones`,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-pretty text-muted-foreground",
				children: left === 0 ? "Every milestone is done." : `About ${Math.max(1, Math.ceil(left / Math.max(1, data.projectDays)))} a day keeps the ${data.projectDays}-day plan honest.`
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4",
				children: data.tasks.map((task, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "flex w-full items-center gap-3 border-t border-border py-3.5 text-left first:border-t-0",
					onClick: () => {
						const tasks = data.tasks.map((t, j) => j === i ? {
							...t,
							done: !t.done
						} : t);
						props.commit({
							...data,
							tasks
						});
						if (tasks.every((t) => t.done)) props.notify("Project complete.");
						else if (tasks[i].done) props.notify("Milestone kept.");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: cn("check", task.done && "on"),
						children: task.done && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
							className: "size-3.5",
							strokeWidth: 2.5
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: cn(task.done && "text-muted-foreground line-through"),
						children: task.name
					})]
				}, task.name))
			})]
		});
	}
	if (sheet.kind === "goal") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoalSheet, { ...props });
	if (sheet.kind === "choose") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetFrame, {
		titleId: props.titleId,
		title: "New target",
		description: "Choose what you want to track.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Choice, {
				title: "Recurring",
				meta: "A reminder on a rhythm.",
				onClick: () => props.onChoose("repeat")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Choice, {
				title: "Goal",
				meta: "A number to reach.",
				onClick: () => props.onChoose("goal")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Choice, {
				title: "Project",
				meta: "Milestones and a deadline.",
				onClick: () => props.onChoose("project")
			})
		]
	});
	if (sheet.kind === "create") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreateForm, {
		type: sheet.type,
		edit: !!sheet.edit,
		data,
		titleId: props.titleId,
		onBack: sheet.edit ? void 0 : props.onBack,
		notify: props.notify,
		commit: props.commit,
		onClose: props.onClose
	}, `${sheet.type}-${sheet.edit ? "edit" : "new"}`);
	if (sheet.kind === "extra") {
		const extra = data.extras.find((item) => item.id === sheet.id);
		if (!extra) return null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExtraSheet, {
			extra,
			data,
			titleId: props.titleId,
			commit: props.commit,
			notify: props.notify,
			onClose: props.onClose
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetFrame, {
		titleId: props.titleId,
		title: data.activityName,
		description: "This one is due.",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { seconds: data.seconds }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-6 flex flex-col gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					className: "w-full",
					onClick: props.onDone,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
						className: "size-4",
						strokeWidth: 2
					}), "Mark done"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					className: "w-full",
					onClick: () => props.onSnooze(),
					children: "Snooze 5 min"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "destructive",
					className: "w-full",
					onClick: props.onSkip,
					children: "Skip this time"
				})
			]
		})]
	});
}
function Choice({ title, meta, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		className: "flex w-full items-center gap-3 border-t border-border py-4 text-left first:border-t-0",
		onClick,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "min-w-0 flex-1",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "block font-medium",
				children: title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-0.5 block text-sm text-muted-foreground",
				children: meta
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
			className: "size-4 text-muted-foreground",
			strokeWidth: 1.75
		})]
	});
}
function GoalSheet({ data, titleId, commit, notify, onClose }) {
	const [amount, setAmount] = (0, import_react.useState)(String(data.saving));
	const pct = Math.min(100, data.saving / data.savingTarget * 100);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetFrame, {
		titleId,
		title: data.savingName,
		description: "What you have set aside this month.",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "display text-4xl",
				children: money(data.saving)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm text-muted-foreground",
				children: ["of ", money(data.savingTarget)]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Meter, { value: pct }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "mt-6 block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mb-2 block text-sm font-medium",
					children: "Saved so far"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					className: "field",
					inputMode: "numeric",
					value: amount,
					onChange: (e) => setAmount(e.target.value)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex flex-col gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						className: "w-full",
						onClick: () => {
							const n = Number(amount);
							if (!Number.isFinite(n) || n < 0) {
								notify("Enter a valid amount.");
								return;
							}
							commit({
								...data,
								saving: n
							});
							notify("Progress saved.");
						},
						children: "Save progress"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "w-full",
						onClick: () => {
							commit({
								...data,
								saving: Math.max(data.saving, data.savingTarget)
							});
							onClose();
							notify("Target reached.");
						},
						children: "Attained"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "destructive",
						className: "w-full",
						onClick: () => {
							onClose();
							notify("Noted. Still in progress.");
						},
						children: "Not yet"
					})
				]
			})
		]
	});
}
function CreateForm({ type, edit, data, titleId, onBack, notify, commit, onClose }) {
	const [name, setName] = (0, import_react.useState)(edit ? data.activityName : "");
	const [interval, setInterval] = (0, import_react.useState)(String(data.interval));
	const [amount, setAmount] = (0, import_react.useState)("30000");
	const [period, setPeriod] = (0, import_react.useState)("Monthly");
	const [days, setDays] = (0, import_react.useState)("5");
	const [milestones, setMilestones] = (0, import_react.useState)("");
	function save() {
		const label = name.trim();
		if (!label) {
			notify("Enter a name.");
			return;
		}
		if (type === "repeat") {
			const n = Number(interval);
			if (!Number.isInteger(n) || n < 1) {
				notify("Choose a whole number of minutes.");
				return;
			}
			if (edit) {
				commit({
					...data,
					activityName: label,
					interval: n,
					seconds: n * 60,
					prompted: false,
					paused: false
				});
				onClose();
				notify("Changes saved.");
				return;
			}
			const extra = {
				id: `r-${Date.now().toString(36)}`,
				name: label,
				type,
				info: everyLabel(n),
				done: false
			};
			commit({
				...data,
				extras: [extra, ...data.extras]
			});
			onClose();
			notify("Target added.");
			return;
		}
		if (type === "goal") {
			const n = Number(amount);
			if (!Number.isFinite(n) || n <= 0) {
				notify("Choose a positive amount.");
				return;
			}
			const extra = {
				id: `g-${Date.now().toString(36)}`,
				name: label,
				type,
				info: `${money(n)} · ${period}`,
				done: false
			};
			commit({
				...data,
				extras: [extra, ...data.extras]
			});
			onClose();
			notify("Target added.");
			return;
		}
		const dayCount = Number(days);
		const list = milestones.split("\n").map((line) => line.trim()).filter(Boolean);
		if (!list.length || !Number.isFinite(dayCount) || dayCount < 1) {
			notify("Add milestones and a duration.");
			return;
		}
		const extra = {
			id: `p-${Date.now().toString(36)}`,
			name: label,
			type,
			info: `${list.length} milestones · ${Math.round(dayCount)} days`,
			done: false,
			list: list.map((item) => ({
				name: item,
				done: false
			}))
		};
		commit({
			...data,
			extras: [extra, ...data.extras]
		});
		onClose();
		notify("Target added.");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetFrame, {
		titleId,
		title: edit ? "Edit activity" : "New target",
		description: edit ? "Name and rhythm for the activity on the clock." : type === "repeat" ? "It shows up under Underway and can be marked done." : type === "goal" ? "Track an amount. You can mark it attained later." : "One milestone per line.",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: (e) => {
				e.preventDefault();
				save();
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-2 block text-sm font-medium",
						children: "Name"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field",
						value: name,
						maxLength: 60,
						onChange: (e) => setName(e.target.value),
						placeholder: type === "goal" ? "Monthly savings" : type === "project" ? "Website redesign" : "Routine check"
					})]
				}),
				type === "repeat" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-4 block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-2 block text-sm font-medium",
						children: "Repeat every (minutes)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field",
						inputMode: "numeric",
						value: interval,
						onChange: (e) => setInterval(e.target.value)
					})]
				}),
				type === "goal" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-4 block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-2 block text-sm font-medium",
						children: "Target amount (KSh)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "field",
						inputMode: "numeric",
						value: amount,
						onChange: (e) => setAmount(e.target.value)
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "mt-4 block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-2 block text-sm font-medium",
						children: "Frequency"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
						className: "field",
						value: period,
						onChange: (e) => setPeriod(e.target.value),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Monthly" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Weekly" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Yearly" })
						]
					})]
				})] }),
				type === "project" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-4 block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-2 block text-sm font-medium",
							children: "Duration in days"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							className: "field",
							inputMode: "numeric",
							value: days,
							onChange: (e) => setDays(e.target.value)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mt-4 block",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "mb-2 block text-sm font-medium",
							children: "Milestones"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							className: "field",
							value: milestones,
							onChange: (e) => setMilestones(e.target.value),
							placeholder: "One milestone per line"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						className: "mt-3 w-full",
						onClick: () => setMilestones(sampleMilestones),
						children: "Use sample milestones"
					})
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "mt-4 w-full",
					type: "submit",
					children: edit ? "Save changes" : "Create target"
				}),
				onBack && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					className: "mt-1 w-full text-muted-foreground",
					onClick: onBack,
					children: "Back"
				})
			]
		})
	});
}
function ExtraSheet({ extra, data, titleId, commit, notify, onClose }) {
	function patch(next) {
		commit({
			...data,
			extras: data.extras.map((item) => item.id === extra.id ? next : item)
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetFrame, {
		titleId,
		title: extra.name,
		description: extra.info,
		children: extra.list ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: extra.list.map((task, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: "flex w-full items-center gap-3 border-t border-border py-3.5 text-left first:border-t-0",
			onClick: () => {
				const list = extra.list.map((t, j) => j === i ? {
					...t,
					done: !t.done
				} : t);
				patch({
					...extra,
					list,
					done: list.every((t) => t.done)
				});
				if (list.every((t) => t.done)) notify("Project complete.");
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("check", task.done && "on"),
				children: task.done && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
					className: "size-3.5",
					strokeWidth: 2.5
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn(task.done && "text-muted-foreground line-through"),
				children: task.name
			})]
		}, `${task.name}-${i}`)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			className: "w-full",
			onClick: () => {
				patch({
					...extra,
					done: true
				});
				onClose();
				notify(extra.type === "goal" ? "Target reached." : "Kept.");
			},
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, {
				className: "size-4",
				strokeWidth: 2
			}), extra.done ? "Completed" : extra.type === "goal" ? "Attained" : "Mark done"]
		})
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaceApp, {});
}
export { Home as component };
