// src/reel.ts
var e = " ", t = {
	red: "#e2523f",
	orange: "#ee8f3c",
	yellow: "#f2cf4a",
	green: "#5bbd7c",
	blue: "#4b84e4",
	purple: "#9a6bdc",
	white: "#efeee9",
	black: "#121212"
}, n = {
	"🟥": "red",
	"🟧": "orange",
	"🟨": "yellow",
	"🟩": "green",
	"🟦": "blue",
	"🟪": "purple",
	"⬜": "white",
	"⬛": "black"
}, r = (e, t) => {
	let n = [];
	for (let r = e.charCodeAt(0); r <= t.charCodeAt(0); r++) n.push(String.fromCharCode(r));
	return n;
}, i = (e, t) => ({
	id: e,
	label: e,
	face: {
		key: `t:${e}:${t ?? ""}`,
		color: t,
		text: e === " " || t ? void 0 : e
	}
}), a = {
	alphanumeric: () => [
		" ",
		...r("A", "Z"),
		...r("0", "9"),
		...[..."., :-/+!?%$&'"].filter((e) => e !== " ")
	].map((e) => i(e)),
	digits: () => [" ", ...r("0", "9")].map((e) => i(e)),
	colors: () => [i(" "), ...Object.entries(t).map(([e, t]) => ({
		...i(e, t),
		label: e
	}))]
}, o = Object.keys(a);
function s(e) {
	let t = /^(\d+)\.\.(\d+)$/.exec(e);
	if (!t) return null;
	let [n, r] = [Number(t[1]), Number(t[2])];
	if (r < n) throw Error(`split-flap: reel range "${e}" ends before it starts`);
	return Array.from({ length: r - n + 1 }, (e, r) => i(String(n + r).padStart(t[1].length, "0")));
}
function c(e) {
	let t = [];
	for (let n of e.split(/\s+/).filter(Boolean)) {
		let e = (a[n] ?? (() => s(n)))();
		if (!e) throw Error(`split-flap: unknown reel preset "${n}" (expected one of ${o.join(", ")}, or a range like 00..59)`);
		for (let n of e) t.some((e) => e.id === n.id) || t.push(n);
	}
	return t;
}
function l(e, t, n) {
	return ((t - e) % n + n) % n;
}
function u(e, t) {
	let n = e.findIndex((e) => e.id === t);
	if (n !== -1) return n;
	let r = t.toUpperCase();
	return r === t ? -1 : e.findIndex((e) => e.id === r);
}
var d = (e) => Math.max(0, e.findIndex((e) => e.id === " "));
function f(e) {
	let t = [];
	for (let r of e) r !== "️" && r !== "︎" && t.push(n[r] ?? r);
	return t;
}
// src/renderer.ts
var p = .7, m = .2;
function h(e) {
	if (e < .7) {
		let t = e / p;
		return Math.PI * (.3 * t + .7 * t * t);
	}
	let t = (e - p) / .30000000000000004;
	return Math.PI - m * Math.sin(Math.PI * t) * (1 - t);
}
var g = /* @__PURE__ */ new Map(), _ = class {
	onPicture;
	cache = /* @__PURE__ */ new Map();
	glyphScales = /* @__PURE__ */ new Map();
	constructor(e) {
		this.onPicture = e;
	}
	invalidate() {
		this.cache.clear(), this.glyphScales.clear();
	}
	picture(e) {
		let t = g.get(e);
		if (!t) {
			let n = new Image();
			t = {
				img: n,
				ready: !1
			};
			let r = t;
			n.onload = () => {
				r.ready = !0;
				for (let t of v.get(e) ?? []) t();
				v.delete(e);
			}, n.src = e, g.set(e, t);
		}
		return t;
	}
	image(e, t, n) {
		let r = e.src ? this.picture(e.src) : null;
		if (r && !r.ready) {
			let t = v.get(e.src) ?? /* @__PURE__ */ new Set();
			t.add(this.onPicture), v.set(e.src, t);
		}
		let i = `${t.w}x${t.h}|${n.key}|${e.key}|${+!!r?.ready}`, a = this.cache.get(i);
		return a || (a = this.paint(e, t.w, t.h, n, r?.ready ? r.img : null), this.cache.set(i, a)), a;
	}
	surface(e, t) {
		if (typeof OffscreenCanvas < "u") return new OffscreenCanvas(e, t);
		let n = document.createElement("canvas");
		return n.width = e, n.height = t, n;
	}
	paint(e, t, n, r, i) {
		let a = this.surface(t, n), o = a.getContext("2d"), s = n / 2;
		o.save(), b(o, 0, 0, t, n, r.radius), o.clip(), o.fillStyle = e.color ?? r.flapColor, o.fillRect(0, 0, t, n);
		let c = o.createLinearGradient(0, 0, 0, s);
		c.addColorStop(0, "rgba(255,255,255,0.07)"), c.addColorStop(1, "rgba(0,0,0,0.10)"), o.fillStyle = c, o.fillRect(0, 0, t, s);
		let l = o.createLinearGradient(0, s, 0, n);
		l.addColorStop(0, "rgba(255,255,255,0.03)"), l.addColorStop(1, "rgba(0,0,0,0.22)"), o.fillStyle = l, o.fillRect(0, s, t, s), i ? this.drawPicture(o, i, t, n) : e.text && this.glyph(o, e.text, t, n, r);
		let u = Math.max(1, Math.round(n / 90));
		o.fillStyle = "rgba(255,255,255,0.08)", o.fillRect(0, 0, t, u);
		let d = Math.max(1, Math.round(n * .022));
		return o.fillStyle = r.hingeColor, o.fillRect(0, Math.round(s - d / 2), t, d), o.fillStyle = "rgba(255,255,255,0.05)", o.fillRect(0, Math.round(s + d / 2), t, u), o.restore(), a;
	}
	drawPicture(e, t, n, r) {
		let i = t.naturalWidth || 1, a = t.naturalHeight || 1, o = Math.min(n * .8 / i, r * .6 / a), s = i * o, c = a * o;
		e.drawImage(t, (n - s) / 2, (r - c) / 2, s, c);
	}
	glyph(e, t, n, r, i) {
		e.font = `${i.fontWeight} ${r * i.fontScale}px ${i.fontFamily}`;
		let a = `${n}x${r}|${i.key}`, o = this.glyphScales.get(a);
		o === void 0 && (o = Math.min(1, n * .78 / e.measureText("W").width), this.glyphScales.set(a, o));
		let s = e.measureText(t), c = Math.min(o, n * .86 / s.width);
		e.save(), e.translate(n / 2, r / 2 + (s.actualBoundingBoxAscent - s.actualBoundingBoxDescent) / 2), e.scale(c, 1), e.textAlign = "center", e.textBaseline = "alphabetic", e.fillStyle = i.textColor, e.fillText(t, 0, 0), e.restore();
	}
	drawStatic(e, t, n, r) {
		e.drawImage(this.image(r, t, n), t.x, t.y);
	}
	drawStep(e, t, n, r, i, a) {
		let { w: o, h: s } = t, c = s / 2, l = t.y + c, u = h(a), d = Math.cos(u), f = this.image(i, t, n), p = this.image(r, t, n);
		if (e.drawImage(f, 0, 0, o, c, t.x, t.y, o, c), e.drawImage(p, 0, c, o, c, t.x, l, o, c), e.save(), b(e, t.x, t.y, o, s, n.radius), e.clip(), d > 0 ? y(e, t.x, t.y, o, c, .55 * d) : y(e, t.x, l, o, c, .45 * -d), e.restore(), d >= 0) {
			let n = c * d;
			n >= .5 && (e.drawImage(p, 0, 0, o, c, t.x, l - n, o, n), y(e, t.x, l - n, o, n, .5 * (1 - d)));
		} else {
			let n = c * -d;
			n >= .5 && (e.drawImage(f, 0, c, o, c, t.x, l, o, n), y(e, t.x, l, o, n, .35 * (1 + d)));
		}
	}
}, v = /* @__PURE__ */ new Map();
function y(e, t, n, r, i, a) {
	a <= .005 || i <= 0 || (e.fillStyle = `rgba(0,0,0,${a.toFixed(3)})`, e.fillRect(t, n, r, i));
}
function b(e, t, n, r, i, a) {
	e.beginPath(), e.roundRect(t, n, r, i, Math.min(a, r / 2, i / 2));
}
// src/stage.ts
function x(e, t) {
	let n = getComputedStyle(e), r = {
		flapColor: n.borderTopColor,
		textColor: n.color,
		hingeColor: n.outlineColor,
		radius: (parseFloat(n.borderTopLeftRadius) || 0) * t,
		fontFamily: n.fontFamily,
		fontWeight: n.fontWeight,
		fontScale: parseFloat(n.getPropertyValue("--split-flap-font-scale")) || .68
	};
	return {
		...r,
		key: Object.values(r).join("|")
	};
}
var S = class {
	host;
	canvas;
	ctx;
	renderer = new _(() => this.relayout());
	tiles = /* @__PURE__ */ new Set();
	moving = /* @__PURE__ */ new Set();
	dirty = /* @__PURE__ */ new Set();
	cleanup = [];
	resize;
	styles;
	scheduled = null;
	layoutDirty = !0;
	disposed = !1;
	constructor(e) {
		this.host = e, this.canvas = document.createElement("canvas"), this.canvas.setAttribute("aria-hidden", "true"), this.canvas.className = "split-flap-canvas", this.ctx = this.canvas.getContext?.("2d") ?? null, e.append(this.canvas), this.resize = typeof ResizeObserver == "function" ? new ResizeObserver(() => this.relayout()) : null, this.resize?.observe(e), this.styles = typeof MutationObserver == "function" ? new MutationObserver(() => this.refresh()) : null, this.styles?.observe(e, {
			attributes: !0,
			attributeFilter: ["class", "style"],
			subtree: !0
		}), typeof matchMedia == "function" && this.watchPixelRatio();
		let t = document.fonts;
		if (t) {
			let e = () => this.relayout();
			t.addEventListener("loadingdone", e), this.cleanup.push(() => t.removeEventListener("loadingdone", e));
		}
	}
	add(e) {
		this.tiles.has(e) || (this.tiles.add(e), this.resize?.observe(e), this.relayout());
	}
	remove(e) {
		this.tiles.delete(e), this.moving.delete(e), this.dirty.delete(e), this.resize?.unobserve(e), this.relayout();
	}
	start(e) {
		this.moving.add(e), this.schedule();
	}
	stop(e) {
		this.moving.delete(e) && e.settle();
	}
	redraw(e) {
		this.dirty.add(e), this.schedule();
	}
	dispose() {
		this.disposed = !0, this.unschedule(), this.resize?.disconnect(), this.styles?.disconnect(), this.cleanup.forEach((e) => e()), this.canvas.remove(), this.tiles.clear(), this.moving.clear(), this.dirty.clear();
	}
	refresh() {
		this.layoutDirty = !0, this.schedule();
	}
	relayout() {
		this.refresh();
	}
	watchPixelRatio() {
		let e = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`), t = () => {
			e.removeEventListener("change", t), this.disposed || (this.relayout(), this.watchPixelRatio());
		};
		e.addEventListener("change", t), this.cleanup.push(() => e.removeEventListener("change", t));
	}
	layout() {
		this.layoutDirty = !1;
		let { host: e, canvas: t } = this, n = window.devicePixelRatio || 1, r = Math.round(e.clientWidth * n), i = Math.round(e.clientHeight * n);
		t.width !== r && (t.width = r), t.height !== i && (t.height = i);
		let a = e.getBoundingClientRect(), o = e.offsetWidth ? a.width / e.offsetWidth : 1, s = e.offsetHeight ? a.height / e.offsetHeight : 1;
		for (let t of this.tiles) {
			let r = t.getBoundingClientRect();
			t.rect = {
				x: Math.round(((r.left - a.left) / o - e.clientLeft) * n),
				y: Math.round(((r.top - a.top) / s - e.clientTop) * n),
				w: Math.round(r.width / o * n),
				h: Math.round(r.height / s * n)
			}, t.look = x(t, n);
		}
		this.renderer.invalidate(), this.dirty.clear(), this.ctx?.clearRect(0, 0, t.width, t.height);
		let c = performance.now();
		for (let e of this.tiles) this.paint(e, c, !1);
	}
	paint(e, t, n) {
		let { ctx: r } = this, { rect: i, look: a, mechanism: o } = e;
		if (!r || !a || !o || i.w <= 0 || i.h <= 0 || e.reel.length === 0) return;
		n && r.clearRect(i.x, i.y, i.w, i.h);
		let s = o.progress(t), c = e.reel[o.index].face;
		s === null ? this.renderer.drawStatic(r, i, a, c) : this.renderer.drawStep(r, i, a, c, e.reel[(o.index + 1) % o.size].face, s);
	}
	schedule() {
		this.scheduled || this.disposed || (this.scheduled = typeof document < "u" && document.hidden ? { timer: setTimeout(this.frame, 50) } : { raf: requestAnimationFrame(this.frame) });
	}
	unschedule() {
		this.scheduled &&= (this.scheduled.raf !== void 0 && cancelAnimationFrame(this.scheduled.raf), this.scheduled.timer !== void 0 && clearTimeout(this.scheduled.timer), null);
	}
	frame = () => {
		if (this.scheduled = null, this.disposed) return;
		this.layoutDirty && this.layout();
		let e = performance.now(), t = [];
		for (let n of this.moving) {
			let r = n.mechanism;
			r.advance(e, (e) => n.landed(e)), this.dirty.add(n), r.moving || (this.moving.delete(n), t.push(n));
		}
		for (let t of this.dirty) this.paint(t, e, !0);
		this.dirty.clear(), (this.moving.size > 0 || this.layoutDirty) && this.schedule();
		for (let e of t) e.settle();
	};
}, C = class extends HTMLElement {}, w = class extends HTMLElement {
	#e = !1;
	#t = null;
	get stage() {
		return this.#t ??= new S(this);
	}
	connectedCallback() {
		this.setAttribute("role", "img"), this.addEventListener("split-flap-change", this.#n);
		for (let e of this.tiles) typeof e.attach == "function" && e.attach(this.stage);
		this.#r();
	}
	disconnectedCallback() {
		this.removeEventListener("split-flap-change", this.#n), this.#t?.dispose(), this.#t = null;
	}
	refresh() {
		this.stage.refresh();
	}
	get tiles() {
		return Array.from(this.querySelectorAll("split-flap-tile"));
	}
	setText(e) {
		let t = typeof e == "string" ? e.split("\n") : e, n = /* @__PURE__ */ new Map();
		for (let e of this.tiles) {
			if (e.hasAttribute("name")) continue;
			let t = e.closest("split-flap-row") ?? this;
			n.set(t, [...n.get(t) ?? [], e]);
		}
		return [...n.values()].forEach((e, n) => {
			let r = f(t[n] ?? "");
			e.forEach((e, t) => e.value = r[t] ?? " ");
		}), this.settled();
	}
	set(e) {
		for (let [t, n] of Object.entries(e)) {
			let e = this.querySelector(`split-flap-tile[name="${CSS.escape(t)}"]`);
			if (!e) throw Error(`split-flap: no tile named ${JSON.stringify(t)}`);
			e.value = n;
		}
		return this.settled();
	}
	async settled() {
		await Promise.all(this.tiles.map((e) => e.settled()));
	}
	#n = () => {
		this.#e || (this.#e = !0, queueMicrotask(() => {
			this.#e = !1, this.#r();
		}));
	};
	#r() {
		let e = /* @__PURE__ */ new Map();
		for (let t of this.tiles) {
			let n = t.closest("split-flap-row") ?? this;
			e.set(n, (e.get(n) ?? "") + (t.getAttribute("aria-label") ?? ""));
		}
		let t = [...e.values()].map((e) => e.trim()).filter(Boolean).join(" / ");
		this.setAttribute("aria-label", t || "Split-flap board");
	}
}, T = class extends HTMLElement {
	get flap() {
		return O(this);
	}
}, E = /* @__PURE__ */ new Map();
function D(e) {
	let t = e.cloneNode(!0);
	t.setAttribute("xmlns", "http://www.w3.org/2000/svg");
	let n = e.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
	n?.length === 4 && (t.hasAttribute("width") || t.setAttribute("width", String(n[2])), t.hasAttribute("height") || t.setAttribute("height", String(n[3])));
	let r = new XMLSerializer().serializeToString(t), i = E.get(r);
	return i || (i = URL.createObjectURL(new Blob([r], { type: "image/svg+xml" })), E.set(r, i)), i;
}
function O(e) {
	let t = e.textContent?.trim() ?? "", n = e.getAttribute("value") ?? (t || " "), r = e.getAttribute("color") ?? void 0, i = e.querySelector("svg, img"), a = i ? i.localName === "img" ? i.src : D(i) : void 0, o = a || r ? void 0 : t || void 0, s = {
		key: `f:${r ?? ""}:${a ?? ""}:${o ?? ""}`,
		color: r,
		text: o,
		src: a
	};
	return {
		id: n,
		label: e.getAttribute("label") ?? (n === " " ? "" : t || n),
		face: s
	};
}
// src/styles.ts
var k = "\nsplit-flap-board {\n  position: relative;\n  display: flex;\n  flex-wrap: wrap;\n  align-content: flex-start;\n  gap: var(--split-flap-gap, 0.25rem);\n  padding: var(--split-flap-padding, 0.9rem);\n  background: var(--split-flap-board-color, #141414);\n  box-sizing: border-box;\n}\nsplit-flap-row {\n  display: flex;\n  flex: 0 0 100%;\n  gap: var(--split-flap-gap, 0.25rem);\n}\nsplit-flap-tile {\n  position: relative;\n  display: inline-block;\n  flex: none;\n  box-sizing: border-box;\n  width: var(--split-flap-width, 2.4rem);\n  height: var(--split-flap-height, 4rem);\n  vertical-align: top;\n  border: 0 solid var(--split-flap-flap-color, #2a2a2a);\n  border-radius: var(--split-flap-radius, 0.2rem);\n  outline: 0 solid var(--split-flap-hinge-color, rgba(0, 0, 0, 0.9));\n  color: var(--split-flap-text-color, #eeede8);\n  font-family: var(--split-flap-font-family, \"DIN Condensed\", \"Roboto Condensed\", \"Arial Narrow\", \"Helvetica Neue\", Arial, sans-serif);\n  font-weight: var(--split-flap-font-weight, 700);\n  /* Flap content is read by the board, never laid out. */\n  font-size: 0;\n}\nsplit-flap-flap { display: none; }\n.split-flap-canvas {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  pointer-events: none;\n}\n", A = class {
	size;
	stepMs;
	index;
	target;
	stepStart = null;
	startAt = 0;
	constructor(e, t, n = 0) {
		if (this.size = e, this.stepMs = t, e === 0) throw Error("A reel needs at least one flap");
		this.index = this.target = n;
	}
	get inFlight() {
		return this.stepStart !== null;
	}
	get position() {
		return this.inFlight ? (this.index + 1) % this.size : this.index;
	}
	get remaining() {
		return +!!this.inFlight + l(this.position, this.target, this.size);
	}
	get moving() {
		return this.remaining > 0;
	}
	retarget(e, t) {
		return this.target = e, this.inFlight || (this.startAt = t), l(this.position, this.target, this.size);
	}
	jump(e) {
		this.index = this.target = e, this.stepStart = null;
	}
	advance(e, t) {
		for (;;) if (this.stepStart !== null) {
			let n = this.stepStart + this.stepMs;
			if (e < n || (this.index = (this.index + 1) % this.size, this.stepStart = null, t?.(this.index), this.index === this.target)) return;
			this.stepStart = n;
		} else {
			if (this.index === this.target || e < this.startAt) return;
			this.stepStart = this.startAt;
		}
	}
	progress(e) {
		return this.stepStart === null ? null : Math.min(1, Math.max(0, (e - this.stepStart) / this.stepMs));
	}
}, j = 90, M = .1, N = "split-flap-flap", P = class extends HTMLElement {
	static observedAttributes = ["value", "reel"];
	rect = {
		x: 0,
		y: 0,
		w: 0,
		h: 0
	};
	look = null;
	#e = [];
	#t = [];
	#n = null;
	#r = null;
	#i = null;
	#a = !1;
	#o = !1;
	#s = !1;
	#c = Math.random() * 2 - 1;
	#l = [];
	#u = null;
	get value() {
		return this.#n ? this.#e[this.#n.target]?.id ?? " " : " ";
	}
	set value(e) {
		this.setAttribute("value", e);
	}
	get current() {
		return this.#n ? this.#e[this.#n.index]?.id ?? " " : " ";
	}
	get reel() {
		return this.#e;
	}
	get mechanism() {
		return this.#n;
	}
	settled() {
		return this.#n?.moving ? new Promise((e) => this.#l.push(e)) : Promise.resolve();
	}
	connectedCallback() {
		this.#a = !0;
		let e = this.closest("split-flap-board");
		e ? this.setAttribute("aria-hidden", "true") : this.setAttribute("role", "img"), e?.stage ? this.attach(e.stage) : e || this.attach(this.#i = new S(this)), this.#u = new MutationObserver(() => this.#d(!1)), this.#u.observe(this, { childList: !0 }), this.#d(!0);
	}
	disconnectedCallback() {
		this.#a = !1, this.#u?.disconnect(), this.#u = null, this.#r?.remove(this), this.#r = null, this.#i?.dispose(), this.#i = null;
	}
	attributeChangedCallback(e) {
		this.#a && (e === "reel" ? this.#d(!0) : this.#f());
	}
	attach(e) {
		this.#r !== e && (this.#r?.remove(this), this.#r = e, e.add(this), e.redraw(this));
	}
	landed(e) {
		let t = this.#e[e];
		this.dispatchEvent(new CustomEvent("split-flap-step", {
			bubbles: !0,
			composed: !0,
			detail: {
				flap: t,
				id: t.id
			}
		}));
	}
	settle() {
		this.#l.splice(0).forEach((e) => e()), this.#a && this.dispatchEvent(new CustomEvent("split-flap-settled", {
			bubbles: !0,
			composed: !0
		}));
	}
	#d(e) {
		let t = Array.from(this.children).filter((e) => e.localName === N);
		(e || t.length !== this.#t.length || !t.every((e, t) => e === this.#t[t])) && (this.#t = t, this.#e = t.length > 0 ? t.map(O) : c(this.getAttribute("reel")?.trim() || "alphanumeric"), this.#s = !1, this.#o = !1, this.#r?.stop(this), this.#n = new A(this.#e.length, this.#p(), d(this.#e)), this.#f(), this.#r?.redraw(this));
	}
	#f() {
		let e = this.#n;
		if (!e) return;
		let t = this.getAttribute("value");
		if (t === null) return;
		let n = u(this.#e, t);
		n === -1 && (this.#s || (this.#s = !0, console.warn(`split-flap: tile has no flap ${JSON.stringify(t)} on its reel; showing blank instead`)), n = d(this.#e));
		let r = !this.#o;
		this.#o = !0, this.setAttribute("aria-label", this.#e[n].label), this.dispatchEvent(new CustomEvent("split-flap-change", {
			bubbles: !0,
			composed: !0,
			detail: { id: t }
		})), r || this.#m() ? (e.jump(n), this.#r?.stop(this), this.#r?.redraw(this)) : (e.inFlight || (e.stepMs = this.#p()), e.retarget(n, performance.now()), e.moving && this.#r?.start(this));
	}
	#p() {
		let e = (e, t) => {
			let n = this.getAttribute(e) ?? this.closest("split-flap-board")?.getAttribute(e), r = n == null ? NaN : Number(n);
			return Number.isFinite(r) && r >= 0 ? r : t;
		};
		return Math.max(1, e("step-ms", j) * (1 + e("step-variation", M) * this.#c));
	}
	#m() {
		return typeof matchMedia == "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
	}
};
// src/index.ts
function F(e = customElements) {
	let t = (t, n) => e.get(t) || e.define(t, n);
	if (t("split-flap-board", w), t("split-flap-row", C), t("split-flap-flap", T), t("split-flap-tile", P), !document.getElementById("split-flap-styles")) {
		let e = document.createElement("style");
		e.id = "split-flap-styles", e.textContent = k, document.head.prepend(e);
	}
}
F();
export { e as BLANK, t as COLORS, n as EMOJI_COLORS, w as SplitFlapBoard, T as SplitFlapFlap, C as SplitFlapRow, P as SplitFlapTile, S as Stage, A as TileMechanism, F as defineSplitFlap, u as findFlap, l as forwardSteps, c as presetReel, f as tokenize };

//# sourceMappingURL=split-flap-display.js.map