import esbuild from "esbuild";
import process from "process";

const mode = process.argv[2] ?? "dev";

if (mode === "tests") {
	await esbuild.build({
		entryPoints: ["src/extractor.ts"],
		bundle: true,
		format: "esm",
		platform: "node",
		target: "es2019",
		outfile: ".epreuves/extractor.mjs",
	});
	process.exit(0);
}

const prod = mode === "production";

const context = await esbuild.context({
	entryPoints: ["main.ts"],
	bundle: true,
	external: [
		"obsidian",
		"electron",
		"@codemirror/autocomplete",
		"@codemirror/collab",
		"@codemirror/commands",
		"@codemirror/language",
		"@codemirror/lint",
		"@codemirror/search",
		"@codemirror/state",
		"@codemirror/view",
		"@lezer/common",
		"@lezer/highlight",
		"@lezer/lr",
	],
	format: "cjs",
	target: "es2019",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: "main.js",
});

if (prod) {
	await context.rebuild();
	process.exit(0);
} else {
	await context.watch();
}
