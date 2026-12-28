import { defineConfig } from "vite";
import terser from "@rollup/plugin-terser";

export default defineConfig({
    test: {
        globalSetup: ["test/tmp-dir.js"]
    },
    build: {
        lib: {
            entry: "index.js",
            name: "libYui"
        },
        rollupOptions: {
            checks: {
                pluginTimings: false
            },
            external: [
                "@yuneta/gobj-js",
                "@antv/g6",
                "bulma",
                "i18next",
                "maplibre-gl",
                "tabulator-tables",
                "tom-select",
                "uplot",
                "vanilla-jsoneditor",
            ],
            output: [
                // Non-minified ES Module
                {
                    format: "es",
                    dir: "dist",
                    entryFileNames: "gobj-ui.es.js",
                },
                // Non-minified UMD Module
                {
                    name: "libYui",
                    format: "umd",
                    dir: "dist",
                    entryFileNames: "gobj-ui.umd.js",
                    globals: {
                        "@yuneta/gobj-js": "gobjJs",
                        "@antv/g6": "G6",
                        "i18next": "i18next",
                        "maplibre-gl": "maplibregl",
                        "tabulator-tables": "Tabulator",
                        "tom-select": "TomSelect",
                        "uplot": "uPlot",
                        "vanilla-jsoneditor": "JSONEditor",
                    }
                },
                // Non-minified CJS Module
                {
                    name: "libYui",
                    format: "cjs",
                    dir: "dist",
                    entryFileNames: "gobj-ui.cjs",
                },
                // Non-minified IIFE Module
                {
                    name: "libYui",
                    format: "iife",
                    dir: "dist",
                    entryFileNames: "gobj-ui.iife.js",
                    globals: {
                        "@yuneta/gobj-js": "gobjJs",
                        "@antv/g6": "G6",
                        "i18next": "i18next",
                        "maplibre-gl": "maplibregl",
                        "tabulator-tables": "Tabulator",
                        "tom-select": "TomSelect",
                        "uplot": "uPlot",
                        "vanilla-jsoneditor": "JSONEditor",
                    }
                },

                // Minified ES Module
                {
                    format: "es",
                    dir: "dist",
                    entryFileNames: "gobj-ui.es.min.js",
                    plugins: [terser()]
                },
                // Minified UMD Module
                {
                    name: "libYui",
                    format: "umd",
                    dir: "dist",
                    entryFileNames: "gobj-ui.umd.min.js",
                    plugins: [terser()],
                    globals: {
                        "@yuneta/gobj-js": "gobjJs",
                        "@antv/g6": "G6",
                        "i18next": "i18next",
                        "maplibre-gl": "maplibregl",
                        "tabulator-tables": "Tabulator",
                        "tom-select": "TomSelect",
                        "uplot": "uPlot",
                        "vanilla-jsoneditor": "JSONEditor",
                    }
                },
                // Minified CJS Module
                {
                    name: "libYui",
                    format: "cjs",
                    dir: "dist",
                    entryFileNames: "gobj-ui.min.cjs",
                    plugins: [terser()]
                },
                // Minified IIFE Module
                {
                    name: "libYui",
                    format: "iife",
                    dir: "dist",
                    entryFileNames: "gobj-ui.iife.min.js",
                    plugins: [terser()],
                    globals: {
                        "@yuneta/gobj-js": "gobjJs",
                        "@antv/g6": "G6",
                        "i18next": "i18next",
                        "maplibre-gl": "maplibregl",
                        "tabulator-tables": "Tabulator",
                        "tom-select": "TomSelect",
                        "uplot": "uPlot",
                        "vanilla-jsoneditor": "JSONEditor",
                    }
                }
            ]
        },
        sourcemap: true,
        minify: false,
        target: "esnext"
    }
});
