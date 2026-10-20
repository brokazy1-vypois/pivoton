import type { IdeationCodeBundle } from "@/types/ideation";
import { codeBundleToRunnableHtml, isValidRunnableHtml } from "@/lib/prototype-sandbox";

const UI_FILE_PATTERN = /\.(tsx|jsx|ts|js|css|html)$/i;

function pickPrimaryUiFile(paths: string[]): string | null {
  const ranked = [
    (p: string) => /app\/page\.tsx$/i.test(p),
    (p: string) => /pages\/index\.tsx$/i.test(p),
    (p: string) => /src\/App\.tsx$/i.test(p),
    (p: string) => /App\.tsx$/i.test(p),
    (p: string) => /page\.tsx$/i.test(p),
    (p: string) => /\.tsx$/i.test(p),
  ];

  for (const match of ranked) {
    const found = paths.find(match);
    if (found) return found;
  }
  return paths.find((p) => UI_FILE_PATTERN.test(p)) ?? null;
}

function stripNextArtifacts(source: string): string {
  return source
    .replace(/^["']use client["'];?\s*/gm, "")
    .replace(/^import\s+type\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*/gm, "")
    .replace(/^import\s+[\s\S]*?from\s+['"]next[^'"]*['"];?\s*/gm, "")
    .replace(/^import\s+[\s\S]*?from\s+['"]@\/[^'"]*['"];?\s*/gm, "")
    .trim();
}

function toRunnableAppSource(raw: string, filePath: string): string {
  const stripped = stripNextArtifacts(raw);
  if (/export\s+default\s+function\s+App\b/.test(stripped)) {
    return stripped.replace(/export\s+default\s+function\s+App/, "function App");
  }
  if (/export\s+default\s+function\s+(\w+)/.test(stripped)) {
    const name = stripped.match(/export\s+default\s+function\s+(\w+)/)?.[1] ?? "Page";
    const body = stripped.replace(/export\s+default\s+function\s+\w+/, `function ${name}`);
    return `${body}\nfunction App() { return <${name} />; }`;
  }
  if (/export\s+default\s+/.test(stripped)) {
    return `${stripped}\nfunction App() { const Page = exports.default ?? (() => null); return <Page />; }`;
  }
  if (!/function\s+App\s*\(/.test(stripped)) {
    return `${stripped}\nfunction App() { return <div className="p-6 text-slate-100">Preview from ${filePath}</div>; }`;
  }
  return stripped;
}

export function v0FilesToCodeBundle(
  files: Array<{ path: string; content: string; encoding: "utf8" | "base64" }>,
): IdeationCodeBundle {
  const textFiles = files.filter((f) => f.encoding === "utf8" && UI_FILE_PATTERN.test(f.path));
  const fileMap = Object.fromEntries(textFiles.map((f) => [f.path, f.content]));
  const paths = textFiles.map((f) => f.path);
  const primary = pickPrimaryUiFile(paths);

  const cssPaths = paths.filter((p) => p.endsWith(".css"));
  const styles = cssPaths.map((p) => fileMap[p]).join("\n");

  if (primary) {
    const appSource = toRunnableAppSource(fileMap[primary], primary);
    return {
      format: "react",
      entry: "App.jsx",
      files: {
        "App.jsx": appSource,
        ...(styles ? { "styles.css": styles } : {}),
        ...fileMap,
      },
    };
  }

  const htmlFile = paths.find((p) => p.endsWith(".html"));
  if (htmlFile) {
    return { format: "html", entry: htmlFile, files: { [htmlFile]: fileMap[htmlFile] } };
  }

  return { format: "html", entry: "index.html", files: {} };
}

export function v0FilesToHtmlPreview(
  files: Array<{ path: string; content: string; encoding: "utf8" | "base64" }>,
): string {
  const bundle = v0FilesToCodeBundle(files);
  const html = codeBundleToRunnableHtml(bundle);
  return isValidRunnableHtml(html) ? html : "";
}
