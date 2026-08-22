// Utilities that scan the current project structure at build time using Vite's
// import.meta.glob. The review stays in sync with the actual files on disk.

export type FileNode = {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
};

export type DirectorySummary = {
  path: string;
  title: string;
  description: string;
  fileCount: number;
};

export type ProjectStats = {
  totalFiles: number;
  totalDirectories: number;
  extensions: { ext: string; count: number }[];
  largestDirectory: { path: string; fileCount: number } | null;
};

/** All project files, normalized to `/`-prefixed paths and sorted. */
export function listProjectFiles(): string[] {
  // Patterns must be literals so Vite can statically analyze the glob at build time.
  const modules = import.meta.glob(
    [
      "/**/*",
      "!**/node_modules/**",
      "!**/dist/**",
      "!**/.git/**",
      "!**/.*",
      "!**/.*/**",
      "!**/*.lock",
      "!**/*.lockb",
    ],
    {
      query: "?url",
      import: "default",
    },
  ) as Record<string, () => Promise<string>>;

  return Object.keys(modules)
    .filter(
      (path) => !path.includes("/node_modules/") && !path.includes("/dist/"),
    )
    .sort((a, b) => a.localeCompare(b));
}

export function buildFileTree(paths: string[]): FileNode {
  const root: FileNode = { name: "", path: "/", type: "directory", children: [] };

  for (const fullPath of paths) {
    const segments = fullPath.replace(/^\//, "").split("/").filter(Boolean);
    if (segments.length === 0) continue;

    let node = root;
    let currentPath = "";

    segments.forEach((segment, index) => {
      currentPath = `${currentPath}/${segment}`;
      const isFile = index === segments.length - 1;

      if (isFile) {
        if (!node.children?.some((c) => c.name === segment && c.type === "file")) {
          node.children?.push({
            name: segment,
            path: currentPath,
            type: "file",
          });
        }
      } else {
        let dir = node.children?.find(
          (c) => c.name === segment && c.type === "directory",
        );
        if (!dir) {
          dir = {
            name: segment,
            path: currentPath,
            type: "directory",
            children: [],
          };
          node.children?.push(dir);
        }
        node = dir;
      }
    });
  }

  sortTree(root);
  return root;
}

function sortTree(node: FileNode) {
  node.children?.sort((a, b) => {
    if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  node.children?.forEach(sortTree);
}

export function countFiles(node: FileNode): number {
  let count = 0;
  for (const child of node.children ?? []) {
    if (child.type === "file") count += 1;
    else count += countFiles(child);
  }
  return count;
}

export function listDirectoryPaths(node: FileNode): string[] {
  const dirs: string[] = [];
  for (const child of node.children ?? []) {
    if (child.type === "directory") {
      dirs.push(child.path, ...listDirectoryPaths(child));
    }
  }
  return dirs;
}

export function computeStats(root: FileNode): ProjectStats {
  let totalFiles = 0;
  let totalDirectories = 0;
  const extCounts = new Map<string, number>();
  let largestDirectory: ProjectStats["largestDirectory"] = null;

  const walk = (node: FileNode) => {
    for (const child of node.children ?? []) {
      if (child.type === "file") {
        totalFiles += 1;
        const ext = getExtension(child.name);
        extCounts.set(ext, (extCounts.get(ext) ?? 0) + 1);
      } else {
        totalDirectories += 1;
        const fileCount = countFiles(child);
        if (!largestDirectory || fileCount > largestDirectory.fileCount) {
          largestDirectory = { path: child.path, fileCount };
        }
        walk(child);
      }
    }
  };

  walk(root);

  const extensions = [...extCounts.entries()]
    .map(([ext, count]) => ({ ext, count }))
    .sort((a, b) => b.count - a.count);

  return { totalFiles, totalDirectories, extensions, largestDirectory };
}

function getExtension(name: string): string {
  const lastDot = name.lastIndexOf(".");
  if (lastDot === -1 || lastDot === 0) return "file";
  return name.slice(lastDot + 1).toLowerCase();
}

export function extensionLabel(ext: string): string {
  return ext === "file" ? "other" : ext;
}

const DIRECTORY_GUIDE: { path: string; title: string; description: string }[] = [
  {
    path: "/src/pages",
    title: "Pages",
    description: "Route-level screens — landing, auth, dashboard, and 404.",
  },
  {
    path: "/src/components/ui",
    title: "UI primitives",
    description: "shadcn/ui building blocks used across the app.",
  },
  {
    path: "/src/components",
    title: "Shared components",
    description: "App-wide React components like the auth wrapper.",
  },
  {
    path: "/src/convex",
    title: "Backend (Convex)",
    description: "Database schema, auth, users, and HTTP handlers.",
  },
  {
    path: "/src/hooks",
    title: "Hooks",
    description: "Reusable React hooks for auth and responsiveness.",
  },
  {
    path: "/src/lib",
    title: "Utilities",
    description: "Helpers and integration wiring used across the app.",
  },
  {
    path: "/src/assets",
    title: "Assets",
    description: "Bundled static assets such as the logo.",
  },
  {
    path: "/public",
    title: "Public assets",
    description: "Static files served directly from the app root.",
  },
];

export function getDirectoryGuide(root: FileNode): DirectorySummary[] {
  const byPath = new Map<string, FileNode>();
  const index = (node: FileNode) => {
    byPath.set(node.path, node);
    node.children?.forEach(index);
  };
  index(root);

  return DIRECTORY_GUIDE.filter((entry) => byPath.has(entry.path)).map(
    (entry) => ({
      ...entry,
      fileCount: countFiles(byPath.get(entry.path)!),
    }),
  );
}

export interface PackageInfo {
  name: string;
  version: string;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

export function getPackageInfo(): PackageInfo | null {
  try {
    const modules = import.meta.glob("/package.json", {
      query: "?raw",
      import: "default",
      eager: true,
    }) as Record<string, string>;
    const raw = modules["/package.json"];
    if (!raw) return null;
    const pkg = JSON.parse(raw) as {
      name?: string;
      version?: string;
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    return {
      name: pkg.name ?? "project",
      version: pkg.version ?? "0.0.0",
      dependencies: pkg.dependencies ?? {},
      devDependencies: pkg.devDependencies ?? {},
    };
  } catch {
    return null;
  }
}

const HIGHLIGHT_DEPENDENCIES = [
  "react",
  "react-dom",
  "react-router",
  "vite",
  "typescript",
  "tailwindcss",
  "convex",
  "@convex-dev/auth",
  "framer-motion",
  "lucide-react",
  "zod",
  "recharts",
];

export function getHighlightedDependencies(
  pkg: PackageInfo,
): { name: string; version: string }[] {
  return HIGHLIGHT_DEPENDENCIES.flatMap((name) => {
    const version = pkg.dependencies[name] ?? pkg.devDependencies[name];
    return version ? [{ name, version: cleanVersion(version) }] : [];
  });
}

function cleanVersion(version: string): string {
  return version.replace(/^[\^~]/, "");
}
