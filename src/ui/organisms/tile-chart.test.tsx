import { render } from "@testing-library/react";
import { type Chart, TileChart } from "./tile-chart";

const names = {} as Record<Chart, string>;
const rows = ["a", "b", "c", "d", "e", "f", "g"].map((l, i) => [l, String(i + 1)]);
const chartClass = (el: Element) => /bg-chart-\d/.exec(el.className)?.[0];

describe("spend chart", () => {
	it("colours segment i and row i with the same chart colour, cycling after six", () => {
		const { container } = render(
			<TileChart chart="spend" title="Spend" rows={rows} names={names} barsName="Bars" />,
		);
		const segments = [...container.querySelectorAll('[role="img"] > span')];
		const swatches = [...container.querySelectorAll("li > span[aria-hidden]")];
		expect(segments).toHaveLength(rows.length);
		expect(swatches).toHaveLength(rows.length);
		segments.forEach((segment, i) => {
			expect(chartClass(segment)).toBe(`bg-chart-${(i % 6) + 1}`);
			expect(chartClass(swatches[i] as Element)).toBe(chartClass(segment));
		});
	});
});
