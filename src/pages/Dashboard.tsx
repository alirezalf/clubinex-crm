import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  Boxes,
  ChevronDown,
  ChevronRight,
  File,
  FileCode,
  FileImage,
  FileJson,
  FileText,
  Files,
  Folder,
  FolderOpen,
  FolderTree,
  Layers,
  LogOut,
  Package,
  ScanSearch,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import {
  buildFileTree,
  computeStats,
  countFiles,
  getDirectoryGuide,
  getHighlightedDependencies,
  getPackageInfo,
  listDirectoryPaths,
  listProjectFiles,
  type FileNode,
} from "@/lib/project-scan";

function fileIcon(name: string, className: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "tsx":
    case "ts":
    case "js":
    case "jsx":
      return <FileCode className={className} />;
    case "json":
      return <FileJson className={className} />;
    case "svg":
    case "png":
    case "jpg":
    case "jpeg":
    case "webp":
      return <FileImage className={className} />;
    case "md":
      return <FileText className={className} />;
    default:
      return <File className={className} />;
  }
}

function fileIconColor(name: string): string {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "tsx":
    case "ts":
    case "js":
    case "jsx":
      return "text-chart-3";
    case "json":
      return "text-chart-1";
    case "svg":
    case "png":
    case "jpg":
    case "jpeg":
    case "webp":
      return "text-chart-2";
    default:
      return "text-muted-foreground";
  }
}

function TreeView({
  node,
  depth,
  expanded,
  onToggle,
}: {
  node: FileNode;
  depth: number;
  expanded: Set<string>;
  onToggle: (path: string) => void;
}) {
  return (
    <ul className="flex flex-col">
      {(node.children ?? []).map((child) => {
        const isDir = child.type === "directory";
        const isOpen = expanded.has(child.path);

        if (isDir) {
          return (
            <li key={child.path}>
              <button
                type="button"
                onClick={() => onToggle(child.path)}
                className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-accent/40"
                style={{ paddingLeft: depth * 16 + 8 }}
              >
                <ChevronRight
                  className={cn(
                    "size-3.5 shrink-0 text-muted-foreground transition-transform",
                    isOpen && "rotate-90",
                  )}
                />
                {isOpen ? (
                  <FolderOpen className="size-4 shrink-0 text-chart-4" />
                ) : (
                  <Folder className="size-4 shrink-0 text-chart-4" />
                )}
                <span className="text-sm font-medium">{child.name}</span>
                <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                  {countFiles(child)}
                </span>
              </button>
              {isOpen && (
                <TreeView
                  node={child}
                  depth={depth + 1}
                  expanded={expanded}
                  onToggle={onToggle}
                />
              )}
            </li>
          );
        }

        return (
          <li key={child.path}>
            <div
              className="flex items-center gap-2 rounded-xl px-2 py-1.5"
              style={{ paddingLeft: depth * 16 + 8 + 20 }}
            >
              {fileIcon(child.name, cn("size-4 shrink-0", fileIconColor(child.name)))}
              <span className="truncate text-sm">{child.name}</span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const { tree, stats, guide, pkg, highlightedDeps } = useMemo(() => {
    const root = buildFileTree(listProjectFiles());
    const packageInfo = getPackageInfo() ?? {
      name: "project",
      version: "0.0.0",
      dependencies: {},
      devDependencies: {},
    };
    return {
      tree: root,
      stats: computeStats(root),
      guide: getDirectoryGuide(root),
      pkg: packageInfo,
      highlightedDeps: getHighlightedDependencies(packageInfo),
    };
  }, []);

  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(["/src", "/public"]),
  );

  const allDirs = useMemo(() => listDirectoryPaths(tree), [tree]);
  const allExpanded = expanded.size === allDirs.length;

  const toggle = (path: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const topExtensions = stats.extensions.slice(0, 5);

  const statCards = [
    {
      label: "Files",
      value: stats.totalFiles,
      hint: "across the whole project",
      icon: Files,
      chip: "bg-chart-1/15 text-chart-1",
    },
    {
      label: "Directories",
      value: stats.totalDirectories,
      hint: "folders in the tree",
      icon: Folder,
      chip: "bg-chart-2/15 text-chart-2",
    },
    {
      label: "Largest folder",
      value: stats.largestDirectory?.fileCount ?? 0,
      hint: stats.largestDirectory?.path ?? "—",
      icon: Boxes,
      chip: "bg-chart-3/15 text-chart-3",
    },
    {
      label: "File types",
      value: stats.extensions.length,
      hint: topExtensions.length
        ? `${topExtensions.map((e) => e.ext).join(" · ")}`
        : "—",
      icon: Layers,
      chip: "bg-chart-4/15 text-chart-4",
    },
  ];

  return (
    <main className="min-h-screen px-6 py-8 text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        {/* Header */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="clay-pill flex size-11 items-center justify-center bg-primary/15 text-primary">
              <FolderTree className="size-5" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Clayfold · Project review
              </p>
              <h1 className="text-2xl font-bold tracking-tight">Structure review</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:block">
              {user?.email ?? user?.name ?? "Signed in"}
            </span>
            <Button
              type="button"
              variant="outline"
              className="clay-pill cursor-pointer gap-2 rounded-full"
              onClick={handleSignOut}
            >
              <LogOut className="size-4" />
              Sign out
            </Button>
          </div>
        </header>

        {/* Stat cards */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="clay clay-bump bg-card p-5">
              <div className="flex items-center gap-3">
                <span
                  className={`clay-pill flex size-11 shrink-0 items-center justify-center ${card.chip}`}
                >
                  <card.icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-2xl font-bold tracking-tight tabular-nums">
                    {card.value}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {card.label} · {card.hint}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Main content */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* File tree */}
          <div className="clay bg-card p-6 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderTree className="size-5 text-chart-1" />
                <h2 className="text-lg font-bold tracking-tight">File tree</h2>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="cursor-pointer text-xs text-muted-foreground hover:text-foreground"
                onClick={() =>
                  setExpanded(allExpanded ? new Set() : new Set(allDirs))
                }
              >
                {allExpanded ? "Collapse all" : "Expand all"}
              </Button>
            </div>

            <div className="max-h-[520px] overflow-y-auto rounded-2xl pr-1">
              <TreeView
                node={tree}
                depth={0}
                expanded={expanded}
                onToggle={toggle}
              />
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
              <ScanSearch className="size-3.5" />
              Snapshot captured from the project files at build time.
            </p>
          </div>

          {/* Sidebar */}
          <div className="flex flex-col gap-6">
            {/* Structure overview */}
            <div className="clay bg-card p-6">
              <div className="mb-4 flex items-center gap-2">
                <Layers className="size-5 text-chart-2" />
                <h2 className="text-lg font-bold tracking-tight">Structure overview</h2>
              </div>

              <ul className="flex flex-col gap-4">
                {guide.map((entry) => (
                  <li key={entry.path} className="flex gap-3">
                    <span className="clay-pill flex size-9 shrink-0 items-center justify-center bg-accent/25 text-accent-foreground">
                      <Folder className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold">{entry.title}</p>
                        <Badge
                          variant="secondary"
                          className="rounded-full px-2 py-0 text-[10px]"
                        >
                          {entry.fileCount}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {entry.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Stack snapshot */}
            <div className="clay bg-card p-6">
              <div className="mb-4 flex items-center gap-2">
                <Package className="size-5 text-chart-3" />
                <h2 className="text-lg font-bold tracking-tight">Stack snapshot</h2>
              </div>

              {pkg ? (
                <>
                  <p className="text-sm font-semibold">
                    {pkg.name}{" "}
                    <span className="font-normal text-muted-foreground">
                      v{pkg.version}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {Object.keys(pkg.dependencies).length} dependencies ·{" "}
                    {Object.keys(pkg.devDependencies).length} dev dependencies
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {highlightedDeps.map((dep) => (
                      <span
                        key={dep.name}
                        className="clay-inset bg-background/60 px-3 py-1 text-xs"
                      >
                        <span className="font-medium">{dep.name}</span>{" "}
                        <span className="text-muted-foreground">{dep.version}</span>
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  package.json could not be read.
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
