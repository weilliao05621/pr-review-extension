import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [react()],
	build: {
		outDir: "dist",
		rollupOptions: {
			input: {
				popup: resolve(__dirname, "popup.html"),
				"service-worker": resolve(__dirname, "src/background/index.ts"),
				"content-script": resolve(__dirname, "src/content/index.ts"),
			},
			output: {
				entryFileNames: "[name].js",
			},
		},
	},
});
