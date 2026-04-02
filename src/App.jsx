import { useEffect, useMemo, useRef, useState } from "react";

const defaultRepo = "D:\\Kerja\\newVembrace\\vembrace";
const pageSize = 20;
const navigationItems = [
  {
    id: "test-radar",
    eyebrow: "Coverage",
    label: "Test Radar",
    description: "Snapshot coverage widget dan unit test Vembrace.",
  },
  {
    id: "widget-doc",
    eyebrow: "Cornucopia",
    label: "Widget Documentation",
    description: "Dokumentasi widget yang ada di repository Vembrace.",
  },
];

function formatPercent(value) {
  return `${value.toFixed(1)}%`;
}

function formatDate(value) {
  if (!value) {
    return "-";
  }

  return new Date(value).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusPill({ status }) {
  const styles =
    status === "covered"
      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
      : "bg-amber-50 text-amber-700 ring-1 ring-amber-200";

  return (
    <span
      className={`inline-flex min-w-24 items-center justify-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${styles}`}
    >
      {status}
    </span>
  );
}

function MetricCard({ label, value }) {
  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <strong className="mt-3 block text-3xl font-semibold tracking-tight text-slate-900">
        {value}
      </strong>
    </article>
  );
}

function CheckboxField({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-700">
      <span className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="peer absolute inset-0 cursor-pointer appearance-none rounded-md border border-slate-300 bg-white shadow-sm outline-none transition checked:border-[#00AEEF] checked:bg-[#00AEEF] hover:border-sky-400 focus:ring-4 focus:ring-sky-100"
        />
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className="pointer-events-none relative z-10 h-3.5 w-3.5 text-white opacity-0 transition peer-checked:opacity-100"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
        </svg>
      </span>
      {label}
    </label>
  );
}

function FilterDropdown({
  value,
  onChange,
  options,
  open,
  onToggle,
}) {
  const selectedOption =
    options.find((option) => option.value === value) ?? options[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={`group flex w-full items-center justify-between rounded-2xl border bg-white px-4 py-3 text-left shadow-sm outline-none transition ${
          open
            ? "border-[#00AEEF] ring-4 ring-sky-100"
            : "border-slate-300 hover:border-sky-300"
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="min-w-0 truncate text-sm font-medium text-slate-800">
          {selectedOption.label}
        </span>
        <span
          className={`ml-3 text-slate-400 transition ${open ? "rotate-180 text-sky-600" : ""}`}
        >
          v
        </span>
      </button>

      {open ? (
        <div className="absolute left-0 right-0 z-20 mt-2 overflow-hidden rounded-[22px] border border-slate-200 bg-white py-2 shadow-[0_18px_40px_rgba(15,23,42,0.14)]">
          <div role="listbox">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    onChange(option.value);
                    onToggle();
                  }}
                  className={`flex w-full items-center px-4 py-3 text-left text-sm transition ${
                    isSelected
                      ? "bg-sky-50 font-semibold text-sky-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CoverageBar({ value, animationKey }) {
  const clampedValue = Math.min(100, Math.max(0, value));
  const [displayValue, setDisplayValue] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    setIsAnimating(true);

    const frameId = window.requestAnimationFrame(() => {
      setDisplayValue(clampedValue);
    });

    const timeoutId = window.setTimeout(() => {
      setIsAnimating(false);
    }, 700);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(timeoutId);
    };
  }, [clampedValue, animationKey]);

  return (
    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200">
      <div
        className={`h-full rounded-full bg-[#00AEEF] transition-[width,filter,box-shadow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isAnimating ? "brightness-110 shadow-[0_0_18px_rgba(0,174,239,0.35)]" : ""
        }`}
        style={{
          width: `${displayValue}%`,
        }}
      />
    </div>
  );
}

function MatchedTests({ testFiles }) {
  if (!testFiles.length) {
    return <span className="text-slate-400">-</span>;
  }

  if (testFiles.length === 1) {
    return <span className="text-sm text-slate-700">{testFiles[0]}</span>;
  }

  return (
    <details className="group max-w-xl">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-sky-700">
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-sky-100 px-2 text-xs font-semibold text-sky-700">
          {testFiles.length}
        </span>
        <span>{testFiles[0]}</span>
        <span className="text-slate-400 transition group-open:rotate-180">
          v
        </span>
      </summary>
      <div className="mt-3 rounded-2xl bg-slate-50 p-3">
        <ul className="space-y-2 text-sm text-slate-600">
          {testFiles.map((testFile) => (
            <li key={testFile} className="break-all">
              {testFile}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}

function Sidebar({ activeSection, onSelect, snapshotDate }) {
  return (
    <aside className="flex flex-col gap-6 rounded-[32px] border border-slate-800 bg-slate-950 p-5 text-white shadow-[0_24px_80px_rgba(15,23,42,0.32)] lg:sticky lg:top-6 lg:h-[calc(100vh-3rem)]">
      <div className="rounded-[28px] border border-white/10 bg-white/5 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.32em] text-cyan-300">
          Shikamaru
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">
          Workspace Radar
        </h1>
      </div>

      <nav className="flex flex-col gap-3">
        {navigationItems.map((item) => {
          const isActive = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`rounded-[26px] border px-4 py-4 text-left transition ${
                isActive
                  ? "border-cyan-300/40 bg-cyan-400/15 text-white shadow-[0_14px_30px_rgba(34,211,238,0.16)]"
                  : "border-white/10 bg-white/5 text-slate-200 hover:border-white/20 hover:bg-white/10"
              }`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-cyan-200/80">
                {item.eyebrow}
              </p>
              <p className="mt-2 text-lg font-semibold">{item.label}</p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {item.description}
              </p>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto rounded-[28px] border border-white/10 bg-white/5 p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
          Snapshot
        </p>
        <p className="mt-2 text-base font-semibold text-white">
          {formatDate(snapshotDate)}
        </p>
        <p className="mt-2 text-sm text-slate-300">
          Widget Doc akan load dari `/widget-doc/index.html`.
        </p>
      </div>
    </aside>
  );
}

function WidgetDocumentationPanel() {
  const frameSrc = `/widget-doc/index.html?v=${Date.now()}`;

  return (
    <section className="space-y-6">
      <header className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-600">
          Cornucopia
        </p>
        <div className="mt-3 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950">
              Widget Documentation
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500 md:text-base">
              Widget Documentation akan load dari `/widget-doc/index.html`.
            </p>
          </div>
          <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600 ring-1 ring-slate-200">
            Source: <strong>`widget_documentation/cornucopia/build/web`</strong>
          </div>
        </div>
      </header>

      <section className="rounded-[30px] border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600">
              Preview
            </p>
            <h3 className="mt-2 text-xl font-semibold text-slate-900">
              Vembrace Widget Documentation
            </h3>
          </div>
          <a
            href={frameSrc}
            target="_blank"
            rel="noreferrer"
            className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-700"
          >
            Open standalone
          </a>
        </div>
        <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-slate-100">
          <iframe
            src={frameSrc}
            title="Flutter Widget Documentation"
            className="h-[820px] w-full border-0 bg-white"
          />
        </div>
      </section>
    </section>
  );
}

function TestRadarPanel({
  overview,
  events,
  error,
  filteredFiles,
  visibleFiles,
  breakdownSummary,
  includeControllers,
  includePages,
  setIncludeControllers,
  setIncludePages,
  search,
  setSearch,
  kind,
  setKind,
  status,
  setStatus,
  startIndex,
  endIndex,
  currentPage,
  totalPages,
  setPage,
  loading,
}) {
  const includeFilterAnimationKey = `${includeControllers}-${includePages}`;
  const [openFilter, setOpenFilter] = useState(null);
  const filterAreaRef = useRef(null);
  const kindOptions = [
    { value: "all", label: "Semua tipe" },
    { value: "widget", label: "Widget" },
    { value: "unit", label: "Unit" },
  ];
  const statusOptions = [
    { value: "all", label: "Semua status" },
    { value: "covered", label: "Covered" },
    { value: "pending", label: "Pending" },
  ];

  useEffect(() => {
    function handlePointerDown(event) {
      if (!filterAreaRef.current?.contains(event.target)) {
        setOpenFilter(null);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpenFilter(null);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <section className="space-y-6">
      <header className="rounded-[30px] border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-600">
          Test Coverage Dashboard
        </p>
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950 md:text-4xl">
              Test Radar
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500 md:text-base">
              Ringkasan coverage widget dan unit test dari snapshot terbaru repo
              Vembrace.
            </p>
          </div>
          <div className="rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-900 ring-1 ring-sky-100">
            Snapshot:{" "}
            <strong>{formatDate(overview?.snapshot?.createdAt)}</strong>
          </div>
        </div>
      </header>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      ) : null}

      {overview ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <MetricCard
              label="Total file"
              value={overview.summary.totalFiles}
            />
            <MetricCard
              label="Sudah ada test"
              value={overview.summary.coveredFiles}
            />
            <MetricCard
              label="Belum ada test"
              value={overview.summary.pendingFiles}
            />
            <MetricCard
              label="Coverage file"
              value={formatPercent(overview.summary.coveragePercent)}
            />
            <MetricCard
              label="File test"
              value={overview.summary.totalTestFiles}
            />
            <MetricCard
              label="Test case"
              value={overview.summary.totalTestCases}
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.35fr_0.9fr]">
            <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600">
                    Breakdown
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-slate-900">
                    Widget vs Unit
                  </h3>
                  <p className="mt-2 text-sm text-slate-500">
                    Expected testcase targets:{" "}
                    <strong>{breakdownSummary.expectedTestTargets}</strong>
                  </p>
                </div>
                <details className="group relative">
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-700 shadow-sm transition hover:border-sky-300 hover:text-sky-700">
                    Include
                    <span className="text-slate-400 transition group-open:rotate-180">
                      v
                    </span>
                  </summary>
                  <div className="absolute right-0 z-10 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-lg">
                    <div className="space-y-3">
                      <CheckboxField
                        checked={includeControllers}
                        onChange={setIncludeControllers}
                        label="Controller"
                      />
                      <CheckboxField
                        checked={includePages}
                        onChange={setIncludePages}
                        label="Page"
                      />
                    </div>
                  </div>
                </details>
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {breakdownSummary.kinds.map((item) => (
                  <div
                    key={item.kind}
                    className="rounded-3xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold capitalize text-slate-900">
                          {item.kind}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {item.coveredFiles} covered, {item.pendingFiles}{" "}
                          pending
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                        {item.totalFiles} files
                      </span>
                    </div>
                    <div className="mt-5">
                      <div className="flex items-center justify-between text-sm text-slate-500">
                        <span>Coverage</span>
                        <span>{formatPercent(item.coveragePercent)}</span>
                      </div>
                      <CoverageBar
                        value={item.coveragePercent}
                        animationKey={`${includeFilterAnimationKey}-${item.kind}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600">
                Recent Activity
              </p>
              <h3 className="mt-2 text-xl font-semibold text-slate-900">
                Analytics Event
              </h3>
              <div className="mt-5 space-y-3">
                {events.length ? (
                  events.map((event) => (
                    <div
                      key={event.id}
                      className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {event.eventType}
                          </p>
                          <p className="mt-1 break-all text-sm text-slate-500">
                            {event.subject ?? "Tanpa subject"}
                          </p>
                        </div>
                        <span className="text-xs text-slate-400">
                          {formatDate(event.createdAt)}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">
                    Belum ada event analytic yang masuk.
                  </p>
                )}
              </div>
            </article>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600">
                  Tracked Files
                </p>
                <h3 className="text-xl font-semibold text-slate-900">
                  Widget, function, dan candidate test
                </h3>
              </div>

              <div
                ref={filterAreaRef}
                className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_200px_200px]"
              >
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-500">
                    Search by file name
                  </span>
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cari file, test path, atau candidate path"
                    className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-[#00AEEF] focus:ring-4 focus:ring-sky-100"
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-500">
                    Tipe
                  </span>
                  <FilterDropdown
                    value={kind}
                    onChange={setKind}
                    options={kindOptions}
                    open={openFilter === "kind"}
                    onToggle={() =>
                      setOpenFilter((current) =>
                        current === "kind" ? null : "kind",
                      )
                    }
                  />
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-medium text-slate-500">
                    Status
                  </span>
                  <FilterDropdown
                    value={status}
                    onChange={setStatus}
                    options={statusOptions}
                    open={openFilter === "status"}
                    onToggle={() =>
                      setOpenFilter((current) =>
                        current === "status" ? null : "status",
                      )
                    }
                  />
                </label>
              </div>

              <div className="flex items-start justify-between gap-4 rounded-2xl bg-slate-50 px-4 py-4">
                <div>
                  <p className="text-sm font-medium text-slate-700">Include</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Filter controller dan page juga berlaku ke datatable.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  <CheckboxField
                    checked={includeControllers}
                    onChange={setIncludeControllers}
                    label="Controller"
                  />
                  <CheckboxField
                    checked={includePages}
                    onChange={setIncludePages}
                    label="Page"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 px-4 py-4">
                <p className="text-sm text-slate-500">
                  Menampilkan <strong>{startIndex}</strong> -{" "}
                  <strong>{endIndex}</strong> dari{" "}
                  <strong>{filteredFiles.length}</strong> file
                </p>
              </div>

              <div className="overflow-hidden rounded-[24px] border border-slate-200">
                <div className="overflow-x-auto">
                  <table className="min-w-[1620px] border-collapse">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="min-w-[360px] px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          File
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          Kind
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          Status
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          Matched test
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          Possible test target
                        </th>
                        <th className="px-4 py-4 text-left text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                          Heuristic
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {visibleFiles.map((file) => (
                        <tr key={file.path} className="align-top">
                          <td className="min-w-[360px] px-4 py-4">
                            <strong className="break-all text-sm font-semibold text-slate-900">
                              {file.path}
                            </strong>
                          </td>
                          <td className="px-4 py-4">
                            <span className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold capitalize text-sky-700 ring-1 ring-sky-100">
                              {file.kind}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <StatusPill status={file.status} />
                          </td>
                          <td className="px-4 py-4">
                            <MatchedTests testFiles={file.testFiles} />
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            {file.possibleTestPath ?? "-"}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-500">
                            {file.matchStrategy}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 px-4 py-4 md:flex-row md:items-center md:justify-between">
                <p className="text-sm text-slate-500">
                  Halaman <strong>{currentPage}</strong> dari{" "}
                  <strong>{totalPages}</strong>
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
                    disabled={currentPage === 1}
                  >
                    Previous
                  </button>
                  <span className="min-w-24 text-center text-sm font-medium text-slate-500">
                    Page {currentPage} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-sky-300 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-40"
                    onClick={() =>
                      setPage((current) => Math.min(totalPages, current + 1))
                    }
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              </div>

              {!filteredFiles.length && !loading ? (
                <p className="text-sm text-slate-400">
                  Tidak ada data file untuk filter yang dipilih.
                </p>
              ) : null}
            </div>
          </section>
        </>
      ) : null}
    </section>
  );
}

export default function App() {
  const [activeSection, setActiveSection] = useState("test-radar");
  const [overview, setOverview] = useState(null);
  const [files, setFiles] = useState([]);
  const [events, setEvents] = useState([]);
  const [kind, setKind] = useState("all");
  const [status, setStatus] = useState("all");
  const [includeControllers, setIncludeControllers] = useState(true);
  const [includePages, setIncludePages] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();
      params.set("repoRoot", defaultRepo);
      if (kind !== "all") {
        params.set("kind", kind);
      }
      if (status !== "all") {
        params.set("status", status);
      }

      const [overviewResponse, filesResponse, eventsResponse] =
        await Promise.all([
          fetch(`/api/overview?repoRoot=${encodeURIComponent(defaultRepo)}`),
          fetch(`/api/files?${params.toString()}`),
          fetch("/api/events?limit=10"),
        ]);

      if (!overviewResponse.ok || !filesResponse.ok || !eventsResponse.ok) {
        throw new Error("Gagal mengambil data dashboard.");
      }

      const [overviewPayload, filesPayload, eventsPayload] = await Promise.all([
        overviewResponse.json(),
        filesResponse.json(),
        eventsResponse.json(),
      ]);

      setOverview(overviewPayload);
      setFiles(filesPayload.files ?? []);
      setEvents(eventsPayload.events ?? []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setPage(1);
  }, [kind, status, search]);

  useEffect(() => {
    loadData();
  }, [kind, status]);

  const filteredFiles = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return files.filter((file) => {
      const normalized = file.path.toLowerCase();
      if (!includeControllers && normalized.includes("controller")) {
        return false;
      }
      if (!includePages && normalized.includes("page")) {
        return false;
      }
      if (!keyword) {
        return true;
      }

      return (
        normalized.includes(keyword) ||
        (file.possibleTestPath ?? "").toLowerCase().includes(keyword) ||
        file.testFiles.some((testFile) =>
          testFile.toLowerCase().includes(keyword),
        )
      );
    });
  }, [files, search, includeControllers, includePages]);

  const breakdownFiles = useMemo(() => {
    return files.filter((file) => {
      const normalized = file.path.toLowerCase();
      if (!includeControllers && normalized.includes("controller")) {
        return false;
      }
      if (!includePages && normalized.includes("page")) {
        return false;
      }
      return true;
    });
  }, [files, includeControllers, includePages]);

  const breakdownSummary = useMemo(() => {
    const kinds = ["widget", "unit"].map((itemKind) => {
      const matchingFiles = breakdownFiles.filter(
        (file) => file.kind === itemKind,
      );
      const coveredFiles = matchingFiles.filter(
        (file) => file.status === "covered",
      ).length;

      return {
        kind: itemKind,
        totalFiles: matchingFiles.length,
        coveredFiles,
        pendingFiles: matchingFiles.length - coveredFiles,
        coveragePercent: matchingFiles.length
          ? (coveredFiles / matchingFiles.length) * 100
          : 0,
      };
    });

    return {
      totalFiles: breakdownFiles.length,
      expectedTestTargets: breakdownFiles.filter(
        (file) => file.status === "pending",
      ).length,
      kinds,
    };
  }, [breakdownFiles]);

  const totalPages = Math.max(1, Math.ceil(filteredFiles.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = filteredFiles.length
    ? (currentPage - 1) * pageSize + 1
    : 0;
  const endIndex = Math.min(currentPage * pageSize, filteredFiles.length);
  const visibleFiles = filteredFiles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.14),_transparent_28%),linear-gradient(180deg,_#f8fbff_0%,_#eef4fb_100%)]">
      <div className="mx-auto grid min-h-screen w-full max-w-[1600px] gap-6 px-4 py-6 md:px-8 lg:grid-cols-[320px_minmax(0,1fr)]">
        <Sidebar
          activeSection={activeSection}
          onSelect={setActiveSection}
          snapshotDate={overview?.snapshot?.createdAt}
        />

        <div className="min-w-0">
          {activeSection === "test-radar" ? (
            <TestRadarPanel
              overview={overview}
              events={events}
              error={error}
              filteredFiles={filteredFiles}
              visibleFiles={visibleFiles}
              breakdownSummary={breakdownSummary}
              includeControllers={includeControllers}
              includePages={includePages}
              setIncludeControllers={setIncludeControllers}
              setIncludePages={setIncludePages}
              search={search}
              setSearch={setSearch}
              kind={kind}
              setKind={setKind}
              status={status}
              setStatus={setStatus}
              startIndex={startIndex}
              endIndex={endIndex}
              currentPage={currentPage}
              totalPages={totalPages}
              setPage={setPage}
              loading={loading}
            />
          ) : (
            <WidgetDocumentationPanel />
          )}
        </div>
      </div>
    </main>
  );
}
