window.__ModuleLoader__.load({
	id: "@local/dsh-output-tokens",
	factory(require) {
		const React = require("react");
		const h = React.createElement;

		const ANCHOR_STYLE = {
			display: "inline-flex",
			minWidth: 0,
			fontSize: "calc(var(--dsh-content-font-size-secondary, 13px) - 1px)",
			lineHeight: "calc(20px + var(--dsh-content-font-delta-secondary, 0px))",
		};
		const PILL_STYLE = {
			boxSizing: "border-box",
			display: "inline-flex",
			alignItems: "center",
			gap: 6,
			maxWidth: "100%",
			padding: "1px 8px",
			border: "none",
			borderRadius: "var(--dsw-radius-sm)",
			background: "none",
			color: "var(--dsw-alias-label-tertiary)",
			font: "inherit",
			lineHeight: "inherit",
			fontVariantNumeric: "tabular-nums",
			whiteSpace: "nowrap",
		};
		const LABEL_STYLE = {
			minWidth: 0,
			overflow: "hidden",
			textOverflow: "ellipsis",
		};
		const SEP_STYLE = {
			color: "var(--dsw-alias-separator-primary)",
		};
		const ICON_STYLE = { flex: "none", width: 14, height: 14 };

		function projectionValuesOf(state, sessionId) {
			if (state === undefined || state === null || typeof sessionId !== "string") return undefined;
			const row = state.byId === undefined || state.byId === null ? undefined : state.byId[sessionId];
			if (row !== undefined && row !== null && row.projectionValues !== undefined) return row.projectionValues;
			const snapshots = state.projectionsBySession;
			const snapshot = snapshots === undefined || snapshots === null ? undefined : snapshots[sessionId];
			return snapshot === undefined || snapshot === null ? undefined : snapshot.values;
		}

		function directChildrenOf(state, sessionId) {
			const values = projectionValuesOf(state, sessionId);
			if (values === undefined || values === null) return [];
			const catalog = values.subagentCatalog;
			return Array.isArray(catalog) ? catalog : [];
		}

		/**
		 * Call `visit` once for every local descendant Session of `sessionId`.
		 * External executions have no local Session and no local token usage, so
		 * they are skipped; ids already seen guard against malformed cycles.
		 */
		function walkDescendants(state, sessionId, visit) {
			if (typeof sessionId !== "string") return;
			const seen = new Set([sessionId]);
			const stack = [];
			const pushChildren = (id) => {
				for (const entry of directChildrenOf(state, id)) {
					if (entry === undefined || entry === null) continue;
					if (entry.mode === "external") continue;
					if (typeof entry.id !== "string") continue;
					if (seen.has(entry.id)) continue;
					seen.add(entry.id);
					stack.push(entry.id);
				}
			};
			pushChildren(sessionId);
			while (stack.length > 0) {
				const id = stack.pop();
				if (id === undefined) continue;
				visit(id);
				pushChildren(id);
			}
		}

		function outputTokensOf(state, sessionId) {
			const values = projectionValuesOf(state, sessionId);
			if (values === undefined || values === null) return undefined;
			const usage = values.tokenUsage;
			if (usage === undefined || usage === null) return undefined;
			const output = usage.outputTokens;
			return typeof output === "number" && Number.isFinite(output) ? output : undefined;
		}

		function sumDescendantOutput(state, sessionId) {
			let total = 0;
			walkDescendants(state, sessionId, (id) => {
				const output = outputTokensOf(state, id);
				if (output !== undefined) total += output;
			});
			return total;
		}

		function countDescendants(state, sessionId) {
			let count = 0;
			walkDescendants(state, sessionId, () => {
				count++;
			});
			return count;
		}

		function countMissingDescendantUsage(state, sessionId) {
			let missing = 0;
			walkDescendants(state, sessionId, (id) => {
				if (outputTokensOf(state, id) === undefined) missing++;
			});
			return missing;
		}

		function exactTokens(value) {
			const whole = Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
			return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
		}

		function compactTokens(value) {
			const whole = Math.max(0, Math.round(Number.isFinite(value) ? value : 0));
			const scaled = (candidate) => candidate >= 100 ? String(Math.round(candidate)) : String(Math.round(candidate * 10) / 10);
			if (whole < 1000) return String(whole);
			if (whole < 1000000) return `${scaled(whole / 1000)}k`;
			return `${scaled(whole / 1000000)}M`;
		}

		function OutputTokensPill({ sessionId, useProjection, useSessions }) {
			const usage = useProjection("tokenUsage");
			const currentOutput = usage !== undefined && usage !== null && typeof usage.outputTokens === "number" && Number.isFinite(usage.outputTokens)
				? usage.outputTokens
				: 0;
			const descendantOutput = useSessions((state) => sumDescendantOutput(state, sessionId));
			const descendantCount = useSessions((state) => countDescendants(state, sessionId));
			const missingUsageCount = useSessions((state) => countMissingDescendantUsage(state, sessionId));
			const missingNote = missingUsageCount > 0
				? `; ${missingUsageCount} descendant(s) have no loaded usage`
				: "";
			const title = `Out: current Agent's own output tokens (${exactTokens(currentOutput)}); Subs: output tokens of all descendant subagents, excluding the current Agent (${exactTokens(descendantOutput)})${missingNote}`;
			const subsLabel = `Subs ${compactTokens(descendantOutput)}${missingUsageCount > 0 ? "+" : ""}`;

			return h("span", {
				style: ANCHOR_STYLE,
				title,
				"aria-label": title,
				"data-composer-stat": "output-tokens",
				"data-testid": "dsh-output-tokens",
				"data-current-output": currentOutput,
				"data-descendant-output": descendantOutput,
				"data-descendant-count": descendantCount,
				"data-missing-descendant-usage": missingUsageCount,
			}, h("span", { style: PILL_STYLE }, [
				h("svg", {
					key: "icon",
					viewBox: "0 0 16 16",
					width: 14,
					height: 14,
					fill: "none",
					stroke: "currentColor",
					strokeWidth: 1.5,
					strokeLinecap: "round",
					strokeLinejoin: "round",
					"aria-hidden": true,
					style: ICON_STYLE,
				}, [
					h("path", { key: "shaft", d: "M4 12 12 4" }),
					h("path", { key: "head", d: "M6 4h6v6" }),
				]),
				h("span", { key: "self", style: LABEL_STYLE }, `Out ${compactTokens(currentOutput)}`),
				h("span", { key: "sep", style: SEP_STYLE, "aria-hidden": true }, " / "),
				h("span", { key: "subs", style: LABEL_STYLE }, subsLabel),
			]));
		}

		return {
			inject: ["slots"],
			apply(ctx) {
				ctx.slots.inject("conversation.composer.dock", () => ctx.slots.register({
					name: "conversation.composer.dock",
					id: "output-tokens",
					order: 2,
					label: "Output tokens",
				}, OutputTokensPill));
			},
		};
	},
});
