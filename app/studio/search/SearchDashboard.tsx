"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/data/icons";
import { OFFICIAL_SITE_ORIGIN } from "@/lib/site-edition";
import {
  accuracyLabels, auditDate, emptyState, engines, getSearchComparison, metricFields, numberFormat,
  percentFormat, prompts, rankTasks, readDashboard, resultLabels, runKey, runSchema, runTotal,
  searchPeriod, searchSnapshotSchema, signedNumber, snapshotCtr, statusLabels, statusSchema,
  summarizeRuns,
} from "./dashboard-data";
import type { Area, DashboardState, Run, Task, TaskStatus } from "./dashboard-data";
import styles from "./dashboard.module.css";

const storageKey = "chechecar:studio-search:v1";
const tabs = [
  { id: "overview", label: "總覽與決策", icon: "compass" },
  { id: "search", label: "搜尋成效", icon: "bar-chart" },
  { id: "citations", label: "AI 引用測試", icon: "chat" },
  { id: "audit", label: "技術抽查", icon: "shield-plus" },
] as const;

type Tab = (typeof tabs)[number]["id"];
type DialogState =
  | { type: "search"; end?: string }
  | { type: "citation"; date: string; key: string; label: string };

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei" }).format(new Date());
}

function Stat({ icon, label, value, caption }: {
  icon: IconName; label: string; value: string; caption: string;
}) {
  return (
    <div className={styles.stat}>
      <div className={styles.statHeading}><Icon name={icon} size={19} />{label}</div>
      <strong>{value}</strong>
      <small>{caption}</small>
    </div>
  );
}

function TaskDetails({ task, status, onStatus, action }: {
  task: Task; status: TaskStatus; onStatus: (status: TaskStatus) => void; action?: ReactNode;
}) {
  return (
    <aside id="search-task-details" className={styles.taskDetails} aria-label="改動細節">
      <div className={styles.detailHeading}>
        <span className={styles.area} data-area={task.area}>{task.area}</span>
        <h3>{task.title}</h3>
      </div>
      <dl className={styles.detailList}>
        <div><dt>判斷依據</dt><dd>{task.evidence}</dd></div>
        <div><dt>可以怎麼改</dt><dd>{task.change}</dd></div>
        <div><dt>怎麼驗證</dt><dd>{task.measure}</dd></div>
      </dl>
      <label className={styles.statusLabel}>
        處理狀態
        <select value={status} onChange={(event) => {
          const next = statusSchema.safeParse(event.target.value);
          if (next.success) onStatus(next.data);
        }}>
          {Object.entries(statusLabels).map(([value, label]) =>
            <option value={value} key={value}>{label}</option>
          )}
        </select>
      </label>
      <div className={styles.detailActions}>
        {action}
        <a href={task.href} target="_blank" rel="noreferrer">{task.linkText}</a>
      </div>
    </aside>
  );
}

function SearchReport({ snapshots, onEdit }: {
  snapshots: DashboardState["snapshots"]; onEdit: (end?: string) => void;
}) {
  const { latest, previous, sorted } = getSearchComparison(snapshots);
  const ctr = snapshotCtr(latest);
  const previousCtr = snapshotCtr(previous);
  const metrics = [
    { name: "點擊", value: latest?.clicks, before: previous?.clicks },
    { name: "曝光", value: latest?.impressions, before: previous?.impressions },
    { name: "已索引頁數", value: latest?.indexed, before: previous?.indexed },
    { name: "Google 生成式 AI 曝光", value: latest?.aiImpressions, before: previous?.aiImpressions },
  ];
  return (
    <section className={styles.report} aria-labelledby="search-report">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="search-report">搜尋成效</h2>
          <p>官網的 Google 網頁搜尋資料，以互不重疊的 28 天期間比較。</p>
        </div>
        <button className={styles.primary} type="button" onClick={() => onEdit()}>
          <Icon name="plus" size={17} />新增 28 天紀錄
        </button>
      </div>
      {latest ? (
        <>
          <div className={styles.comparison}>
            <p><strong>最新期間</strong> {searchPeriod(latest.end)}</p>
            <p><strong>比較期間</strong> {previous ? searchPeriod(previous.end) : "待新增更早的完整期間"}</p>
          </div>
          <div className={styles.metrics}>
            {metrics.map(({ name, value, before }) => (
              <div key={name}>
                <span>{name}</span>
                <strong>{value === undefined ? "—" : numberFormat.format(value)}</strong>
                {value !== undefined && before !== undefined && <small>變化 {signedNumber.format(value - before)}</small>}
              </div>
            ))}
            <div>
              <span>點擊率（CTR）</span>
              <strong>{ctr === undefined ? "—" : percentFormat.format(ctr)}</strong>
              {ctr !== undefined && previousCtr !== undefined && (
                <small>變化 {signedNumber.format(Number(((ctr - previousCtr) * 100).toFixed(2)))} 個百分點</small>
              )}
            </div>
          </div>
          <h3 className={styles.subheading}>歷史紀錄</h3>
          <div className={styles.history}>
            {sorted.map((snapshot) => (
              <button key={snapshot.end} type="button" onClick={() => onEdit(snapshot.end)}>
                <span>{searchPeriod(snapshot.end)}</span>
                <span>{numberFormat.format(snapshot.clicks)} 次點擊</span>
                <Icon name="pencil" size={17} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className={styles.empty}>
          <Icon name="bar-chart" size={28} />
          <h3>等待第一筆搜尋基準</h3>
          <p>在 Search Console 選官方網域、網頁搜尋和完整的 28 天，填入點擊與曝光。累積兩個完整期間後即可比較。</p>
        </div>
      )}
      <div className={styles.sources}>
        <a href="https://search.google.com/search-console" target="_blank" rel="noreferrer">Search Console</a>
        <a href="https://developers.google.com/search/blog/2026/12/search-generative-ai-insights" target="_blank" rel="noreferrer">Google 生成式 AI 報表說明</a>
      </div>
    </section>
  );
}

function CitationReport({ date, dates, runs, onDate, onEdit }: {
  date: string; dates: string[]; runs: Record<string, Run>;
  onDate: (value: string) => void; onEdit: (state: DialogState) => void;
}) {
  const counts = summarizeRuns(runs);
  return (
    <section className={styles.report} aria-labelledby="citation-report">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="citation-report">AI 引用測試</h2>
          <p>同一天用三個平台測相同問題，逐一記錄官網引用與答案正確性。</p>
        </div>
        <label className={styles.dateLabel}>測試日期
          <input type="date" value={date} max={today()} onChange={(event) => {
            if (event.target.value && event.target.validity.valid) onDate(event.target.value);
          }} />
        </label>
      </div>
      <div className={styles.citationSummary}>
        <strong>{counts.measured}／{runTotal} 筆已測</strong>
        <progress max={runTotal} value={counts.measured} aria-label="AI 測試進度" />
        <span>{counts.measured ? `${counts.cited} 筆引用 · ${counts.inaccurate} 筆錯引或摘要有誤` : "等待實測結果"}</span>
      </div>
      {dates.length > 0 && (
        <div className={styles.dateHistory}>
          <span>測試紀錄</span>
          {dates.map((saved) => (
            <button key={saved} type="button" aria-pressed={saved === date} onClick={() => onDate(saved)}>
              {saved}
            </button>
          ))}
        </div>
      )}
      <div className={styles.matrixScroll} role="region" aria-label="各平台的引用實測表" tabIndex={0}>
        <table className={styles.matrix}>
          <thead><tr><th scope="col">測試問題</th>{engines.map((engine) =>
            <th key={engine} scope="col">{engine}</th>
          )}</tr></thead>
          <tbody>{prompts.map((prompt) => (
            <tr key={prompt.id}>
              <th scope="row">{prompt.text}</th>
              {engines.map((engine) => {
                const key = runKey(prompt.id, engine);
                const run = runs[key];
                const label = `${engine} · ${prompt.text}`;
                return (
                  <td key={key}>
                    <button type="button" data-result={run?.result} aria-label={`${label}，${run ? resultLabels[run.result] : "待記錄"}`}
                      onClick={() => onEdit({ type: "citation", date, key, label })}>
                      {run ? resultLabels[run.result] : "待記錄"}
                      {run?.result === "cited" && <small>{accuracyLabels[run.accuracy]}</small>}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>
      <div className={styles.sources}>
        <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">ChatGPT</a>
        <a href="https://claude.ai/" target="_blank" rel="noreferrer">Claude</a>
        <a href="https://www.perplexity.ai/" target="_blank" rel="noreferrer">Perplexity</a>
      </div>
    </section>
  );
}

const liveChecks = [
  { name: "robots.txt", detail: "AI 爬蟲規則與指定 User-Agent 回應符合預期", path: "/robots.txt" },
  { name: "Sitemap", detail: "涵蓋當時最新公開單集 EP 39", path: "/sitemap.xml" },
  { name: "Podcast RSS", detail: "最新一集列出完整逐字稿連結", path: "/feed.xml" },
  { name: "單集頁與逐字稿", detail: "EP 39 canonical、JSON-LD 與 VTT 通過", path: "/story/ep-39" },
  { name: "llms.txt／llms-full.txt", detail: "兩個檔案皆可存取，詳細版包含 EP 39", path: "/llms-full.txt" },
];

function AuditReport({ episodes, transcripts, episodeFaqs }: {
  episodes: number; transcripts: number; episodeFaqs: number;
}) {
  return (
    <section className={styles.report} aria-labelledby="audit-report">
      <div className={styles.sectionHeading}>
        <div><h2 id="audit-report">技術抽查</h2><p>正式站 GEO 驗證快照 · {auditDate}</p></div>
        <span className={styles.pass}><Icon name="check" size={16} />抽查通過</span>
      </div>
      <div className={styles.auditList}>
        {liveChecks.map((check) => (
          <div key={check.path}>
            <Icon name="check" size={17} />
            <div><strong>{check.name}</strong><small>{check.detail}</small></div>
            <a href={`${OFFICIAL_SITE_ORIGIN}${check.path}`} target="_blank" rel="noreferrer" aria-label={`查看 ${check.name}`}>查看來源</a>
          </div>
        ))}
      </div>
      <h3 className={styles.subheading}>發行清單內容覆蓋</h3>
      <div className={styles.metrics}>
        <div><span>核准公開集數</span><strong>{episodes}</strong></div>
        <div><span>完整逐字稿</span><strong>{transcripts}／{episodes}</strong></div>
        <div><span>本集專屬 FAQ</span><strong>{episodeFaqs}／{episodes}</strong></div>
      </div>
      <details className={styles.command}>
        <summary>查看正式站驗證指令</summary>
        <code>SITE_EDITION=official NEXT_PUBLIC_SITE_URL=https://carcarplayground.com npm run verify:geo-live -- --base-url=https://carcarplayground.com --production</code>
      </details>
    </section>
  );
}

function SearchForm({ end, existing, onSave, onCancel }: {
  end?: string; existing?: DashboardState["snapshots"][string];
  onSave: (item: DashboardState["snapshots"][string]) => void; onCancel: () => void;
}) {
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const values = Object.fromEntries(metricFields.map(({ id }) => {
      const value = form.get(id);
      return [id, value === "" ? undefined : Number(value)];
    }));
    const parsed = searchSnapshotSchema.safeParse({ end: form.get("end"), ...values });
    if (!parsed.success) {
      setError("請填入非負整數，並確認點擊數不高於曝光數。");
      return;
    }
    onSave(parsed.data);
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      <p>填寫完整 28 天內的數字。相同結束日期會更新既有紀錄。</p>
      <label>期間結束日期<input name="end" type="date" defaultValue={end} max={today()} required readOnly={Boolean(end)} /></label>
      <div className={styles.formGrid}>
        {metricFields.map(({ id, label }) => (
          <label key={id}>{label}
            <input name={id} type="number" min={0} max={Number.MAX_SAFE_INTEGER} step={1}
              defaultValue={existing?.[id]} required={id === "clicks" || id === "impressions"} />
          </label>
        ))}
      </div>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.secondary} onClick={onCancel}>取消</button>
        <button type="submit" className={styles.primary}>儲存搜尋紀錄</button>
      </div>
    </form>
  );
}

function CitationForm({ existing, label, onSave, onCancel }: {
  existing?: Run; label: string; onSave: (run: Run) => void; onCancel: () => void;
}) {
  const [result, setResult] = useState<Run["result"]>(existing?.result ?? "absent");
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = runSchema.safeParse({
      result, url: String(form.get("url") ?? "").trim(),
      accuracy: form.get("accuracy"), note: String(form.get("note") ?? "").trim(),
    });
    if (!parsed.success) {
      setError("請填入完整的官網引用網址（https://carcarplayground.com）。");
      return;
    }
    onSave(parsed.data);
  }
  return (
    <form className={styles.form} onSubmit={submit}>
      <p>{label}</p>
      <label>引用結果
        <select value={result} onChange={(event) => {
          setResult(event.target.value === "cited" ? "cited" : "absent");
          setError("");
        }}>
          <option value="absent">未引用</option>
          <option value="cited">有引用</option>
        </select>
      </label>
      <div hidden={result !== "cited"} className={styles.formGrid}>
        <label>官網引用網址
          <input name="url" type="url" required={result === "cited"} disabled={result !== "cited"}
            defaultValue={existing?.result === "cited" ? existing.url : undefined} />
        </label>
        <label>準確性
          <select name="accuracy" defaultValue={existing?.result === "cited" ? existing.accuracy : "unchecked"}>
            {Object.entries(accuracyLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
      </div>
      {existing?.result === "cited" && (
        <a href={existing.url} target="_blank" rel="noreferrer">查看上次記錄的引用頁</a>
      )}
      <label>備註（選填）<textarea name="note" rows={3} maxLength={400} defaultValue={existing?.note} /></label>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <div className={styles.formActions}>
        <button type="button" className={styles.secondary} onClick={onCancel}>取消</button>
        <button type="submit" className={styles.primary}>儲存測試結果</button>
      </div>
    </form>
  );
}

export default function SearchDashboard({ episodes, transcripts, episodeFaqs }: {
  episodes: number; transcripts: number; episodeFaqs: number;
}) {
  const [state, setState] = useState(emptyState);
  const [tab, setTab] = useState<Tab>("overview");
  const [filter, setFilter] = useState<Area | "全部">("全部");
  const [taskId, setTaskId] = useState<string>();
  const [testDate, setTestDate] = useState("");
  const [editor, setEditor] = useState<DialogState>();
  const [feedback, setFeedback] = useState("");
  const [storageError, setStorageError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event && event.key !== storageKey && event.key !== null) return;
      try {
        setState(readDashboard(window.localStorage.getItem(storageKey)));
        setStorageError(false);
      } catch {
        setStorageError(true);
      }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (editor && !dialog.current?.open) dialog.current?.showModal();
    if (!editor && dialog.current?.open) dialog.current.close();
  }, [editor]);

  function save(update: (current: DashboardState) => DashboardState, message: string) {
    let next = update(state);
    try {
      const stored = readDashboard(window.localStorage.getItem(storageKey));
      next = update(stored);
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setStorageError(false);
      setFeedback(message);
    } catch {
      setStorageError(true);
      setFeedback("");
    }
    setState(next);
  }

  const { latest, previous } = getSearchComparison(state.snapshots);
  const dates = Object.keys(state.runs).sort().reverse();
  const newestRuns = state.runs[dates[0]] ?? {};
  const counts = summarizeRuns(newestRuns);
  const sortedTasks = rankTasks(latest, previous, counts, state.statuses);
  const pending = sortedTasks.find((task) => task.status !== "done");
  const filtered = sortedTasks.filter((task) => filter === "全部" || task.area === filter);
  const selected = filtered.find((task) => task.id === taskId) ?? filtered[0];
  const date = testDate || dates[0] || today();

  function openTab(next: Tab) {
    setTab(next);
  }

  return (
    <main className={styles.dashboard}>
      <aside className={styles.sidebar} aria-label="儀表板側欄">
        <div className={styles.brand}>
          <span className={styles.brandIcon}><Icon name="bar-chart" size={23} /></span>
          <span><strong>車車遊樂園</strong><small>製作工作室</small></span>
        </div>
        <nav className={styles.nav} aria-label="儀表板導覽">
          {tabs.map((item) => (
            <button key={item.id} type="button" aria-current={tab === item.id ? "page" : undefined}
              onClick={() => openTab(item.id)}>
              <Icon name={item.icon} size={18} />{item.label}
            </button>
          ))}
        </nav>
        <div className={styles.sidebarFoot}>
          <Link href="/studio"><Icon name="home" size={17} />節目數據中心</Link>
          <span>紀錄儲存在這個瀏覽器</span>
        </div>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div><span>製作工作室</span><span aria-hidden="true">/</span><strong>SEO／GEO 決策儀表板</strong></div>
          <a href={OFFICIAL_SITE_ORIGIN} target="_blank" rel="noreferrer">查看正式站</a>
        </header>

        {storageError && <p className={styles.errorBanner} role="alert">瀏覽器儲存讀寫失敗，重新整理後可能無法保留這次紀錄。</p>}
        <div className={styles.srOnly} role="status">{feedback}</div>

        {tab === "overview" && (
          <>
            <section className={styles.hero} aria-labelledby="dashboard-title">
              <div className={styles.heroCopy}>
                <h1 id="dashboard-title">SEO／GEO 決策儀表板</h1>
                <p>觀察搜尋與 AI 引用，決定車車遊樂園下一步該改哪一頁。</p>
              </div>
              <div className={styles.heroAction}>
                <span>建議優先處理</span>
                <strong>{pending?.title ?? "本輪改動已完成"}</strong>
                {pending && <button type="button" onClick={() => {
                  setFilter("全部");
                  setTaskId(pending.id);
                  document.getElementById("search-decisions")?.scrollIntoView({ block: "start" });
                }}>查看改動</button>}
              </div>
            </section>

            <div className={styles.statGrid}>
              <Stat icon="bar-chart" label="搜尋點擊" value={latest ? numberFormat.format(latest.clicks) : "—"}
                caption={latest ? searchPeriod(latest.end) : "等待 Search Console 紀錄"} />
              <Stat icon="chat" label="AI 引用" value={counts.measured ? `${counts.cited}／${counts.measured}` : "—"}
                caption={dates[0] ? `${dates[0]} · ${counts.measured}／${runTotal} 筆已測` : "三個平台 · 五個固定問題"} />
              <Stat icon="book" label="核准公開集數" value={numberFormat.format(episodes)}
                caption="官網發行清單" />
              <Stat icon="shield-plus" label="正式站技術抽查" value="通過"
                caption={`GEO 驗證快照 · ${auditDate}`} />
            </div>

            <section id="search-decisions" className={styles.decisions} aria-labelledby="decisions-title">
              <div className={styles.sectionHeading}>
                <div><h2 id="decisions-title">改動優先順序</h2><p>選擇項目，查看判斷依據、改法與驗證指標。</p></div>
                <div className={styles.filters} aria-label="篩選改動類別">
                  {(["全部", "SEO", "GEO", "技術"] as const).map((item) => (
                    <button key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>
                  ))}
                </div>
              </div>
              <div className={styles.workGrid}>
                <div className={styles.taskList}>
                  <div className={styles.taskHead}><span>建議改動</span><span>預估影響／工時</span></div>
                  {filtered.map((task) => (
                    <button type="button" key={task.id} className={styles.taskRow} aria-pressed={selected.id === task.id}
                      aria-controls="search-task-details" onClick={() => {
                        setTaskId(task.id);
                        if (window.matchMedia("(max-width: 620px)").matches) {
                          document.getElementById("search-task-details")?.scrollIntoView({ block: "start" });
                        }
                      }}>
                      <span className={styles.taskText}>
                        <span className={styles.taskTitle}><span className={styles.area} data-area={task.area}>{task.area}</span><strong>{task.title}</strong></span>
                        <span>{task.summary}</span>
                      </span>
                      <span className={styles.taskMeta}><strong>{task.impact}／{task.effort}</strong><small>{statusLabels[task.status]}</small></span>
                    </button>
                  ))}
                </div>
                <TaskDetails task={selected} status={selected.status}
                  onStatus={(status) => save((current) => ({
                    ...current, statuses: { ...current.statuses, [selected.id]: status },
                  }), "已儲存處理狀態。")}
                  action={selected.id === "baseline" ? (
                    <button className={styles.primary} type="button" onClick={() => setEditor({ type: "search" })}>記錄搜尋數據</button>
                  ) : selected.area === "GEO" ? (
                    <button className={styles.primary} type="button" onClick={() => {
                      setTestDate("");
                      openTab("citations");
                    }}>{selected.id === "citations" ? "填寫 AI 實測" : "查看 AI 實測"}</button>
                  ) : undefined} />
              </div>
            </section>
          </>
        )}

        {tab === "search" && <SearchReport snapshots={state.snapshots} onEdit={(end) => setEditor({ type: "search", end })} />}
        {tab === "citations" && (
          <CitationReport date={date} dates={dates} runs={state.runs[date] ?? {}} onDate={setTestDate} onEdit={setEditor} />
        )}
        {tab === "audit" && <AuditReport episodes={episodes} transcripts={transcripts} episodeFaqs={episodeFaqs} />}
      </div>

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="dashboard-editor" onClose={() => setEditor(undefined)}>
        {editor && (
          <>
            <h2 id="dashboard-editor">{editor.type === "search" ? "記錄搜尋數據" : "記錄 AI 引用"}</h2>
            {editor.type === "search" ? (
              <SearchForm end={editor.end} existing={editor.end ? state.snapshots[editor.end] : undefined}
                onCancel={() => setEditor(undefined)} onSave={(item) => {
                  save((current) => ({
                    ...current, snapshots: { ...current.snapshots, [item.end]: item },
                  }), "已儲存搜尋紀錄。");
                  setEditor(undefined);
                  openTab("search");
                }} />
            ) : (
              <CitationForm label={editor.label} existing={state.runs[editor.date]?.[editor.key]}
                onCancel={() => setEditor(undefined)} onSave={(run) => {
                  save((current) => ({
                    ...current,
                    runs: { ...current.runs, [editor.date]: { ...current.runs[editor.date], [editor.key]: run } },
                  }), "已儲存測試結果。");
                  setTestDate(editor.date);
                  setEditor(undefined);
                }} />
            )}
          </>
        )}
      </dialog>
    </main>
  );
}
