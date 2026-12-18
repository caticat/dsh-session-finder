window.__ModuleLoader__.load({
  id: '@local/dsh-session-finder',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;

    const NS = 'sessionFinder';
    const COMMAND_ID = 'sessionFinder.open';
    const NATIVE_SEARCH_ID = 'session.search';
    const STORAGE_KEY = 'dsh.sessionFinder.includeArchived.v1';
    const SEARCH_DEBOUNCE_MS = 220;
    const SEARCH_QUERY_MAX = 500;
    const DEFAULT_LIMIT = 20;

    const DICT = {
      zh: {
        'command.label': '会话快搜（支持已归档）',
        'trigger.label': '会话快搜',
        'dialog.label': '会话快搜',
        'search.placeholder': '搜索标题、工作区或正文（空格分隔多词）…',
        'search.clear': '清除搜索',
        'toggle.archive.label': '含已归档',
        'toggle.archive.titleOn': '已包含已归档会话（点击仅搜活跃，快捷键 {key}）',
        'toggle.archive.titleOff': '当前仅搜活跃会话（点击包含已归档，快捷键 {key}）',
        'empty.noSessions': '暂无可显示的会话',
        'empty.noMatches': '无匹配会话',
        'empty.tryArchived': '开启「含已归档」再试',
        'status.searching': '正在检索会话正文…',
        'status.hasMore': '匹配结果较多，可输入更精确关键词缩小范围',
        'status.recent': '最近更新',
        'status.results': '共 {n} 条结果',
        'badge.archived': '已归档',
        'badge.running': '进行中',
        'row.untitled': '未命名',
        'row.ungrouped': '未分组',
        'row.restoreAndOpen': '取消归档并打开',
        'row.restoring': '恢复中…',
        'row.noUnarchiveAccess': '当前无权限取消归档此会话',
        'row.restoreError': '取消归档失败：{msg}',
        'time.now': '刚刚 · {hm}',
        'time.minutes': '{n}分钟前 · {hm}',
        'time.today': '今天 {hm}',
        'time.yesterday': '昨天 {hm}',
        'time.updatedTitle': '最后更新：{full}',
        'hint.navigate': '选择',
        'hint.open': '打开',
        'hint.openArchived': '取消归档并打开',
        'hint.toggleArchived': '切换归档',
        'hint.close': '关闭',
        'ctrlK.takeover': '设为 {key}',
        'ctrlK.restore': '还原原生 {key}',
        'ctrlK.busy': '切换中…',
        'ctrlK.conflict': '{key} 已被其他命令占用，请在「设置 → 快捷键」中调整',
        'ctrlK.failed': '快捷键切换失败，可在「设置 → 快捷键」中手动调整',
      },
      en: {
        'command.label': 'Session finder (with archived)',
        'trigger.label': 'Session finder',
        'dialog.label': 'Session finder',
        'search.placeholder': 'Search titles, workspaces, or messages (space for multi-term)…',
        'search.clear': 'Clear search',
        'toggle.archive.label': 'Archived',
        'toggle.archive.titleOn': 'Including archived sessions (click for active only, {key})',
        'toggle.archive.titleOff': 'Active sessions only (click to include archived, {key})',
        'empty.noSessions': 'No sessions found',
        'empty.noMatches': 'No matching sessions',
        'empty.tryArchived': 'Include archived sessions',
        'status.searching': 'Searching session messages…',
        'status.hasMore': 'More results available. Narrow your query to refine.',
        'status.recent': 'Recently updated',
        'status.results': '{n} results',
        'badge.archived': 'Archived',
        'badge.running': 'Running',
        'row.untitled': 'Untitled',
        'row.ungrouped': 'Ungrouped',
        'row.restoreAndOpen': 'Unarchive & open',
        'row.restoring': 'Restoring…',
        'row.noUnarchiveAccess': 'You do not have permission to unarchive this session',
        'row.restoreError': 'Failed to unarchive: {msg}',
        'time.now': 'just now · {hm}',
        'time.minutes': '{n}m ago · {hm}',
        'time.today': 'Today {hm}',
        'time.yesterday': 'Yesterday {hm}',
        'time.updatedTitle': 'Last updated: {full}',
        'hint.navigate': 'Move',
        'hint.open': 'Open',
        'hint.openArchived': 'Unarchive & open',
        'hint.toggleArchived': 'Archived',
        'hint.close': 'Close',
        'ctrlK.takeover': 'Use {key}',
        'ctrlK.restore': 'Restore {key}',
        'ctrlK.busy': 'Saving…',
        'ctrlK.conflict': '{key} is already bound to another command. Adjust it in Settings → Shortcuts.',
        'ctrlK.failed': 'Could not update shortcut. Adjust it in Settings → Shortcuts.',
      },
    };

    const CSS = `
.dsf-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: max(var(--dsh-frame-overlay-top, 20px), min(14vh, 110px)) 16px 24px;
  box-sizing: border-box;
  background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.28));
  pointer-events: auto;
}

.dsf-panel {
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  width: min(600px, 100%);
  max-height: min(520px, calc(100dvh - 140px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 16px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 0 1px rgba(0, 0, 0, 0.2), 0 0 4px rgba(0, 0, 0, 0.04), 0 14px 36px rgba(0, 0, 0, 0.16);
}

.dsf-search-bar {
  flex: none;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 12px 12px 10px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}

.dsf-input-wrap {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 6px 0 12px;
  border-radius: 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-markdown-code-block);
  box-sizing: border-box;
  transition: border-color 120ms ease;
}

.dsf-input-wrap:focus-within {
  border-color: var(--dsw-alias-state-business-primary);
}

.dsf-search-icon {
  flex: none;
  display: inline-flex;
  color: var(--dsw-alias-label-secondary);
}

.dsf-input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13.5px;
  line-height: 20px;
}

.dsf-input::placeholder {
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  opacity: 1;
}

.dsf-clear-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dsf-clear-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

/* VSCode-style inline binary toggle button inside the search field */
.dsf-archive-toggle {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  user-select: none;
  transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;
}

.dsf-archive-toggle:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsf-archive-toggle[aria-pressed='true'] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary) 16%, transparent));
  color: var(--dsw-alias-state-business-primary);
}

.dsf-archive-toggle:focus-visible,
.dsf-clear-btn:focus-visible,
.dsf-empty-btn:focus-visible,
.dsf-ctrlk-btn:focus-visible,
.dsf-sidebar-trigger:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -1px;
}

.dsf-subheader {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 14px 4px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
}

.dsf-error {
  flex: none;
  margin: 0 12px 6px;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 17px;
}

.dsf-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px 8px 8px;
}

.dsf-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border-radius: 10px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  text-align: left;
  cursor: pointer;
}

.dsf-row:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}

.dsf-row[data-active='true'] {
  background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover));
}

.dsf-row[data-archived='true'] .dsf-row-title {
  color: var(--dsw-alias-label-secondary);
}

.dsf-row[data-disabled='true'] {
  opacity: 0.55;
  cursor: not-allowed;
}

.dsf-row-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dsf-row-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.dsf-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-state-business-primary);
}

.dsf-row-title {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13.5px;
  font-weight: 500;
  line-height: 19px;
}

.dsf-mark {
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary) 18%, transparent));
  color: var(--dsw-alias-state-business-primary);
  border-radius: 3px;
  padding: 0 1px;
}

.dsf-badge {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  corner-shape: round;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1;
}

.dsf-row-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-secondary);
}

.dsf-row-workspace {
  flex: none;
  max-width: 42%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
}

.dsf-row-workspace:only-child {
  max-width: 100%;
}

.dsf-row-snippet {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dsf-row-aside {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.dsf-row-time {
  flex: none;
  font-size: 11.5px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

/* Show "Unarchive & open" chip only on active/hovered/restoring archived rows to avoid visual clutter */
.dsf-row-hint {
  display: none;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 7px;
  border-radius: 6px;
  border: 0.5px solid var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent));
  color: var(--dsw-alias-state-business-primary);
  font-size: 11.5px;
  white-space: nowrap;
}

.dsf-row:hover .dsf-row-hint,
.dsf-row[data-active='true'] .dsf-row-hint,
.dsf-row[data-restoring='true'] .dsf-row-hint {
  display: inline-flex;
}

.dsf-empty-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 28px;
  padding: 0 11px;
  border-radius: 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}

.dsf-empty-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-state-business-primary);
}

.dsf-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 36px 16px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  text-align: center;
}

.dsf-more-note {
  padding: 6px 10px 2px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary));
  text-align: center;
}

.dsf-footer {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-1));
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}

.dsf-hints {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.dsf-hint {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.dsf-kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: 4px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 10.5px;
  line-height: 1;
}

.dsf-ctrlk-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 8px;
  border-radius: 6px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
  white-space: nowrap;
}

.dsf-ctrlk-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dsf-ctrlk-btn[data-active='true'] {
  border-color: var(--dsw-alias-state-business-primary);
  background: var(--dsw-alias-state-business-tertiary, color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent));
  color: var(--dsw-alias-state-business-primary);
}

.dsf-ctrlk-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

/* Compact sidebar trigger next to New Session (wide: 38x38 beside New Session; rail: 36x36 below it) */
.dsf-sidebar-trigger {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  padding: 0;
  margin: 0;
  box-sizing: border-box;
  border: 0.5px solid var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-button-elevated-fill, var(--dsw-alias-bg-layer-2));
  color: var(--dsw-alias-label-primary);
  cursor: pointer;
}

.dsf-sidebar-trigger:hover {
  background: var(--dsw-alias-button-floating-hover, var(--dsw-alias-interactive-bg-hover));
}

.dsf-sidebar-trigger[data-rail='true'] {
  width: 36px;
  height: 36px;
  border-color: transparent;
  background: transparent;
}

.dsf-sidebar-trigger[data-rail='true']:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
`;

    function readIncludeArchived() {
      try {
        return window.localStorage.getItem(STORAGE_KEY) === '1';
      } catch {
        return false;
      }
    }

    function writeIncludeArchived(next) {
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors (private mode / quota).
      }
    }

    function sanitizeQuery(value) {
      const clean = value.replaceAll('\0', '');
      if (clean.length <= SEARCH_QUERY_MAX) return clean;
      let end = SEARCH_QUERY_MAX;
      const last = clean.charCodeAt(end - 1);
      const next = clean.charCodeAt(end);
      if (last >= 0xD800 && last <= 0xDBFF && next >= 0xDC00 && next <= 0xDFFF) end -= 1;
      return clean.slice(0, end);
    }

    function tokenizeQuery(normalizedQuery) {
      if (!normalizedQuery) return [];
      const seen = new Set();
      const tokens = [];
      for (const part of normalizedQuery.toLowerCase().split(/\s+/u)) {
        if (part && !seen.has(part)) {
          seen.add(part);
          tokens.push(part);
        }
      }
      return tokens;
    }

    function basenameOf(path) {
      if (!path) return '';
      const trimmed = path.replace(/[\\/]+$/, '');
      if (!trimmed) return path;
      const idx = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
      return idx === -1 ? trimmed : trimmed.slice(idx + 1);
    }

    function pad2(n) {
      return n < 10 ? `0${n}` : String(n);
    }

    function formatFullDateTime(ts) {
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return '';
      return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function formatUpdatedTime(ts, nowMs, t) {
      if (!ts || !Number.isFinite(ts)) return { short: '', full: '' };
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return { short: '', full: '' };
      const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      const full = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${hm}`;
      const diffMs = nowMs - ts;
      if (diffMs >= 0 && diffMs < 60_000) {
        return { short: t('time.now', { hm }), full };
      }
      if (diffMs >= 0 && diffMs < 3_600_000) {
        return { short: t('time.minutes', { n: Math.floor(diffMs / 60_000), hm }), full };
      }
      const nowDate = new Date(nowMs);
      const sameYear = d.getFullYear() === nowDate.getFullYear();
      const sameDay = sameYear && d.getMonth() === nowDate.getMonth() && d.getDate() === nowDate.getDate();
      if (diffMs >= 0 && sameDay) {
        return { short: t('time.today', { hm }), full };
      }
      const yesterday = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1);
      if (d.getFullYear() === yesterday.getFullYear()
        && d.getMonth() === yesterday.getMonth()
        && d.getDate() === yesterday.getDate()) {
        return { short: t('time.yesterday', { hm }), full };
      }
      if (sameYear) {
        return { short: `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${hm}`, full };
      }
      return { short: full, full };
    }

    /**
     * Rank one session against multi-term space-separated query tokens.
     * Lower tier = higher relevance; prefix vs middle match in title share the same tier
     * so task-prefixed titles (e.g. "开发-xxx") are not penalized behind older sessions.
     *
     * Tiers:
     * 0 - exact title match
     * 1 - all tokens present in title (regardless of prefix/middle position)
     * 2 - title matches at least one token and title+workspace+id covers all tokens
     * 3 - workspace covers all tokens
     * 4 - session id / cross-field workspace+id covers all tokens
     */
    function scoreLocalMatch(titleLower, workspaceLower, idLower, fullLower, tokens) {
      if (tokens.length === 0) return null;
      const combined = `${titleLower}\0${workspaceLower}\0${idLower}`;
      for (const tok of tokens) {
        if (!combined.includes(tok)) return null;
      }
      if (titleLower === fullLower) return 0;
      if (tokens.every(tok => titleLower.includes(tok))) return 1;
      if (tokens.some(tok => titleLower.includes(tok))) return 2;
      if (tokens.every(tok => workspaceLower.includes(tok))) return 3;
      return 4;
    }

    function renderHighlighted(text, tokens) {
      if (!text || !tokens || tokens.length === 0) return text;
      const lower = text.toLowerCase();
      // Guard against rare Unicode case-folding length changes (e.g. 'İ' -> 'i\u0307')
      // where lower-string offsets would misalign with original text indices.
      if (lower.length !== text.length) return text;
      const ranges = [];
      for (const tok of tokens) {
        if (!tok) continue;
        let from = 0;
        while (from < lower.length) {
          const at = lower.indexOf(tok, from);
          if (at === -1) break;
          ranges.push([at, at + tok.length]);
          from = at + tok.length;
        }
      }
      if (ranges.length === 0) return text;
      ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      const merged = [ranges[0]];
      for (let i = 1; i < ranges.length; i++) {
        const last = merged[merged.length - 1];
        if (ranges[i][0] <= last[1]) {
          if (ranges[i][1] > last[1]) last[1] = ranges[i][1];
        } else {
          merged.push(ranges[i]);
        }
      }
      const out = [];
      let cursor = 0;
      for (let i = 0; i < merged.length; i++) {
        const [start, end] = merged[i];
        if (start > cursor) out.push(text.slice(cursor, start));
        out.push(h('mark', { key: i, className: 'dsf-mark' }, text.slice(start, end)));
        cursor = end;
      }
      if (cursor < text.length) out.push(text.slice(cursor));
      return out;
    }

    function isPrimaryK(binding, platform) {
      if (!binding || binding.code !== 'KeyK' || binding.secondCode) return false;
      const expected = platform === 'macos' ? 'meta' : 'control';
      return binding.modifiers.length === 1 && binding.modifiers[0] === expected;
    }

    function formatKeys(keys) {
      if (!keys || keys.length === 0) return '';
      return keys.join('');
    }

    function SearchIcon(size) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('circle', { cx: 7, cy: 7, r: 4.75, stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'M10.6 10.6L14 14', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }),
      );
    }

    function ArchiveIcon(size) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
        h('rect', { x: 2, y: 2.5, width: 12, height: 3, rx: 1, stroke: 'currentColor', strokeWidth: 1.35 }),
        h('path', {
          d: 'M3.2 5.5V12.2C3.2 12.92 3.78 13.5 4.5 13.5H11.5C12.22 13.5 12.8 12.92 12.8 12.2V5.5',
          stroke: 'currentColor',
          strokeWidth: 1.35,
        }),
        h('path', { d: 'M6.3 8.5H9.7', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round' }),
      );
    }

    function CloseIcon(size) {
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5',
          stroke: 'currentColor',
          strokeWidth: 1.5,
          strokeLinecap: 'round',
        }),
      );
    }

    function createSimpleStore(initial) {
      let state = initial;
      const listeners = new Set();
      return {
        getSnapshot() {
          return state;
        },
        subscribe(fn) {
          listeners.add(fn);
          return () => { listeners.delete(fn); };
        },
        set(updater) {
          const next = typeof updater === 'function' ? updater(state) : updater;
          if (Object.is(next, state)) return;
          state = next;
          for (const fn of [...listeners]) fn();
        },
      };
    }

    function useObservable(source) {
      const [val, setVal] = useState(() => source.getSnapshot());
      useEffect(() => {
        setVal(source.getSnapshot());
        return source.subscribe(() => { setVal(source.getSnapshot()); });
      }, [source]);
      return val;
    }

    return {
      inject: ['slots', 'sessions', 'workspaces', 'uiWorkspace', 'locale', 'shortcuts'],
      apply(ctx) {
        ctx.effect(() => {
          const el = document.createElement('style');
          el.dataset.plugin = '@local/dsh-session-finder';
          el.textContent = CSS;
          document.head.appendChild(el);
          return () => { el.remove(); };
        }, 'session-finder: styles');

        ctx.effect(() => {
          const offZh = ctx.locale.register(NS, 'zh', DICT.zh);
          const offEn = ctx.locale.register(NS, 'en', DICT.en);
          return () => { offZh(); offEn(); };
        }, 'session-finder: locales');

        const uiStore = createSimpleStore({
          open: false,
          includeArchived: readIncludeArchived(),
          query: '',
        });

        let previousFocusEl = null;

        const closeDrawerIfOpen = () => {
          const drawer = document.querySelector('[role="dialog"][data-shortcut-modal="sidebar"]');
          if (drawer) {
            const layout = ctx.get('layout');
            if (layout && typeof layout.toggleSidebar === 'function') {
              layout.toggleSidebar();
            }
          }
        };

        const openOverlay = () => {
          if (uiStore.getSnapshot().open) return;
          previousFocusEl = document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
          closeDrawerIfOpen();
          uiStore.set(prev => (prev.open ? prev : { ...prev, open: true }));
        };

        const closeOverlay = (restoreFocus, clearQuery) => {
          const prevFocus = restoreFocus ? previousFocusEl : null;
          previousFocusEl = null;
          uiStore.set(prev => ({
            ...prev,
            open: false,
            query: clearQuery ? '' : prev.query,
          }));
          if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === 'function') {
            window.requestAnimationFrame(() => {
              if (!uiStore.getSnapshot().open && prevFocus.isConnected) prevFocus.focus({ preventScroll: true });
            });
          }
        };

        const toggleOverlay = () => {
          if (uiStore.getSnapshot().open) closeOverlay(true, false);
          else openOverlay();
        };

        const setQueryState = (nextQuery) => {
          uiStore.set(prev => (prev.query === nextQuery ? prev : { ...prev, query: nextQuery }));
        };

        const setIncludeArchived = (next) => {
          const value = Boolean(next);
          writeIncludeArchived(value);
          uiStore.set(prev => (prev.includeArchived === value ? prev : { ...prev, includeArchived: value }));
        };

        const toggleIncludeArchived = () => {
          setIncludeArchived(!uiStore.getSnapshot().includeArchived);
        };

        ctx.effect(() => {
          const onStorage = (ev) => {
            if (ev.key === null || ev.key === STORAGE_KEY) {
              const value = readIncludeArchived();
              uiStore.set(prev => (prev.includeArchived === value ? prev : { ...prev, includeArchived: value }));
            }
          };
          window.addEventListener('storage', onStorage);
          return () => { window.removeEventListener('storage', onStorage); };
        }, 'session-finder: storage sync');

        const tRaw = ctx.locale.bind(NS);
        const translate = (key, vars) => {
          const str = tRaw(key, vars);
          if (typeof str === 'string' && str !== key) return str;
          const active = ctx.locale.getLocale()?.active || '';
          const dict = active.startsWith('zh') ? DICT.zh : DICT.en;
          let text = dict[key] ?? DICT.en[key] ?? key;
          if (vars) {
            for (const [k, v] of Object.entries(vars)) {
              text = text.replaceAll(`{${k}}`, String(v));
            }
          }
          return text;
        };

        ctx.effect(() => ctx.shortcuts.register({
          id: COMMAND_ID,
          label: () => translate('command.label'),
          aliases: ['session finder', 'find session', 'search archived', 'huihua', 'guidang'],
          defaults: {
            'desktop:macos': { code: 'KeyK', modifiers: ['primary', 'shift'] },
            'desktop:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
            'desktop:linux': { code: 'KeyK', modifiers: ['primary', 'shift'] },
            'web:macos': { code: 'KeyK', modifiers: ['primary', 'shift'] },
            'web:windows': { code: 'KeyK', modifiers: ['primary', 'shift'] },
          },
          regions: ['page', 'editable', 'terminal'],
          modals: ['sidebar', 'session-finder'],
          resolve: ({ modal }) => {
            if (modal !== null && modal !== 'sidebar' && modal !== 'session-finder') {
              return { status: 'blocked', reason: 'modal' };
            }
            return {
              status: 'handled',
              run: () => { toggleOverlay(); },
            };
          },
        }), 'session-finder: shortcut');

        async function toggleCtrlKBinding() {
          const shortcuts = ctx.shortcuts;
          const platform = shortcuts.platform;
          const catalog = shortcuts.catalog.getSnapshot();
          const mine = catalog.find(r => r.id === COMMAND_ID);
          const alreadyPrimaryK = isPrimaryK(mine?.binding ?? null, platform)
            && (mine?.conflicts?.length ?? 0) === 0
            && mine?.issue === null;

          const applyEdit = async (op) => {
            const rev = shortcuts.config.getSnapshot().revision;
            const res = await shortcuts.edit(op, rev);
            if (res.status === 'stale') {
              return shortcuts.edit(op, res.snapshot.revision);
            }
            return res;
          };

          if (alreadyPrimaryK) {
            const r1 = await applyEdit({ type: 'reset', id: COMMAND_ID });
            if (r1.status !== 'saved') return 'failed';
            const r2 = await applyEdit({ type: 'reset', id: NATIVE_SEARCH_ID });
            return r2.status === 'saved' ? 'ok' : 'failed';
          }

          const described = shortcuts.describeBinding({ code: 'KeyK', modifiers: ['primary'] });
          if (described.issue !== null) return 'failed';
          const foreignConflicts = (described.conflicts || []).filter(
            id => id !== NATIVE_SEARCH_ID && id !== COMMAND_ID,
          );
          if (foreignConflicts.length > 0) return 'conflict';

          const r1 = await applyEdit({ type: 'set', id: NATIVE_SEARCH_ID, binding: null });
          if (r1.status !== 'saved') return 'failed';
          const r2 = await applyEdit({
            type: 'set',
            id: COMMAND_ID,
            binding: { code: 'KeyK', modifiers: ['primary'] },
          });
          if (r2.status !== 'saved') {
            await applyEdit({ type: 'reset', id: NATIVE_SEARCH_ID });
            return 'failed';
          }
          return 'ok';
        }

        // Thin gate component: when closed, subscribes ONLY to uiStore so host
        // session/status streaming updates never trigger re-renders in the background.
        function SessionFinderOverlay(props) {
          const ui = useObservable(uiStore);
          if (!ui.open) return null;
          return h(SessionFinderModal, { ...props, ui });
        }

        function SessionFinderModal(props) {
          const { useSessions, useWorkspaces, useSessionStatus, useSessionAccess, ui } = props;
          const localeSnap = useObservable(ctx.locale);
          const catalog = useObservable(ctx.shortcuts.catalog);
          const shortcutConfig = useObservable(ctx.shortcuts.config);

          const list = useSessions(s => s);
          const workspaces = useWorkspaces(s => s.items);
          const archivedSessionIds = useWorkspaces(s => s.archivedSessionIds);
          const statuses = useSessionStatus(s => s);

          const [activeIndex, setActiveIndex] = useState(0);
          const [restoringId, setRestoringId] = useState(null);
          const [errorMsg, setErrorMsg] = useState(null);
          const [ctrlKBusy, setCtrlKBusy] = useState(false);
          const [nowMs, setNowMs] = useState(() => Date.now());
          const [remote, setRemote] = useState({ query: '', status: 'idle', items: [], hasMore: false });

          const panelRef = useRef(null);
          const inputRef = useRef(null);
          const listRef = useRef(null);
          const composingRef = useRef(false);
          const keyboardNavRef = useRef(false);
          const mountedRef = useRef(true);

          useEffect(() => {
            mountedRef.current = true;
            return () => { mountedRef.current = false; };
          }, []);

          // Refresh relative timestamps every 30s while the modal stays open.
          useEffect(() => {
            const id = window.setInterval(() => { setNowMs(Date.now()); }, 30_000);
            return () => { window.clearInterval(id); };
          }, []);

          const t = useCallback(
            (key, vars) => translate(key, vars),
            [localeSnap?.active, localeSnap?.revision],
          );

          const query = ui.query;
          const normalizedQuery = sanitizeQuery(query).trim();
          const queryTokens = useMemo(() => tokenizeQuery(normalizedQuery), [normalizedQuery]);
          const platform = ctx.shortcuts.platform;
          const primaryKLabel = platform === 'macos' ? '⌘K' : 'Ctrl+K';
          const archiveKeyLabel = platform === 'macos' ? '⌥A' : 'Alt+A';
          const myShortcut = catalog.find(r => r.id === COMMAND_ID);
          const ctrlKTaken = isPrimaryK(myShortcut?.binding ?? null, platform)
            && (myShortcut?.conflicts?.length ?? 0) === 0
            && myShortcut?.issue === null;
          const canToggleCtrlK = ctx.shortcuts.runtime === 'desktop'
            && shortcutConfig.status === 'ready';

          const dismissOverlay = useCallback(() => {
            closeOverlay(true, false);
          }, []);

          // Autofocus and select existing query on mount.
          useEffect(() => {
            const id = window.requestAnimationFrame(() => {
              const el = inputRef.current;
              if (el) {
                el.focus({ preventScroll: true });
                el.select();
              }
            });
            return () => { window.cancelAnimationFrame(id); };
          }, []);

          // Window-level Escape handler so Esc works even if focus leaves the panel.
          useEffect(() => {
            const onWinKeyDown = (e) => {
              if (e.isComposing || composingRef.current || e.keyCode === 229) return;
              if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                dismissOverlay();
              }
            };
            window.addEventListener('keydown', onWinKeyDown, true);
            return () => { window.removeEventListener('keydown', onWinKeyDown, true); };
          }, [dismissOverlay]);

          // Reset highlight and scroll to top when archive filter toggles.
          useEffect(() => {
            setActiveIndex(0);
            if (listRef.current) listRef.current.scrollTop = 0;
          }, [ui.includeArchived]);

          // Debounced Host full-text search while query is non-empty.
          useEffect(() => {
            if (normalizedQuery === '') {
              setRemote({ query: '', status: 'idle', items: [], hasMore: false });
              return;
            }
            const controller = new AbortController();
            setRemote({ query: normalizedQuery, status: 'loading', items: [], hasMore: false });
            const deadline = window.setTimeout(() => {
              controller.abort();
              setRemote({ query: normalizedQuery, status: 'error', items: [], hasMore: false });
            }, 30_000);
            const timer = window.setTimeout(() => {
              const runSearch = async () => {
                const phraseRes = await ctx.sessions.search(normalizedQuery, controller.signal);
                if (controller.signal.aborted) return;
                if (!phraseRes || !phraseRes.ok) {
                  setRemote({ query: normalizedQuery, status: 'error', items: [], hasMore: false });
                  return;
                }
                const phraseItems = phraseRes.value.items || [];
                if (queryTokens.length <= 1 || phraseItems.length > 0 || queryTokens.length > 4) {
                  setRemote({
                    query: normalizedQuery,
                    status: 'ready',
                    items: phraseItems,
                    hasMore: Boolean(phraseRes.value.hasMore),
                  });
                  return;
                }
                // Multi-term space-separated fallback: intersect sessions containing every term.
                const termResults = await Promise.all(
                  queryTokens.map(tok => ctx.sessions.search(tok, controller.signal).catch(() => null)),
                );
                if (controller.signal.aborted) return;
                const lists = termResults.map(r => (r && r.ok && Array.isArray(r.value.items) ? r.value.items : null));
                if (lists.some(l => l === null)) {
                  setRemote({ query: normalizedQuery, status: 'error', items: [], hasMore: false });
                  return;
                }
                // Iterate from the smallest result list for faster intersection.
                const maps = lists.map(l => new Map(l.map(item => [item.sessionId, item])));
                let smallestIdx = 0;
                for (let i = 1; i < lists.length; i++) {
                  if (lists[i].length < lists[smallestIdx].length) smallestIdx = i;
                }
                const intersected = [];
                for (const item of lists[smallestIdx]) {
                  if (maps.every(m => m.has(item.sessionId))) {
                    intersected.push(maps[0].get(item.sessionId) || item);
                  }
                }
                const anyMore = termResults.some(r => r && r.ok && Boolean(r.value.hasMore));
                setRemote({
                  query: normalizedQuery,
                  status: 'ready',
                  items: intersected,
                  hasMore: anyMore && intersected.length > 0,
                });
              };
              runSearch().catch(() => {
                if (controller.signal.aborted) return;
                setRemote({ query: normalizedQuery, status: 'error', items: [], hasMore: false });
              }).finally(() => window.clearTimeout(deadline));
            }, SEARCH_DEBOUNCE_MS);
            return () => {
              window.clearTimeout(deadline);
              window.clearTimeout(timer);
              controller.abort();
            };
          }, [normalizedQuery, queryTokens]);

          const archivedSet = useMemo(() => new Set(archivedSessionIds || []), [archivedSessionIds]);

          const workspaceBySession = useMemo(() => {
            const map = new Map();
            for (const ws of workspaces || []) {
              const title = (ws.title && ws.title.trim()) || basenameOf(ws.path);
              for (const sid of ws.sessionIds || []) {
                if (!map.has(sid)) map.set(sid, title);
              }
            }
            return map;
          }, [workspaces]);

          // Precompute lowercased searchable fields once per list/workspace change rather than per keystroke.
          const indexedSessions = useMemo(() => {
            const byId = list.byId || {};
            const ids = list.ids || [];
            const rows = [];
            for (const id of ids) {
              const s = byId[id];
              if (!s || s.blank || s.origin === 'subagent') continue;
              const title = (s.title && s.title.trim()) || '';
              const workspace = workspaceBySession.get(s.id) || basenameOf(s.cwd) || '';
              rows.push({
                s,
                title,
                titleLower: title.toLowerCase(),
                workspace,
                workspaceLower: workspace.toLowerCase(),
                idLower: s.id.toLowerCase(),
              });
            }
            return rows;
          }, [list, workspaceBySession]);

          const resultLimit = ctx.sessions.searchResultLimit || DEFAULT_LIMIT;

          const { items: ranked, hasMore } = useMemo(() => {
            const byId = list.byId || {};
            const includeArchived = ui.includeArchived;

            const isEligible = (s) => {
              if (!s || s.blank || s.origin === 'subagent') return false;
              if (!includeArchived && archivedSet.has(s.id)) return false;
              return true;
            };

            const buildRow = (s, title, workspace, snippet) => {
              return {
                id: s.id,
                title,
                workspace,
                archived: archivedSet.has(s.id),
                running: Boolean(s.running),
                updatedAt: s.updatedAt || 0,
                snippet,
              };
            };

            if (normalizedQuery === '') {
              const recent = [];
              for (const entry of indexedSessions) {
                if (!includeArchived && archivedSet.has(entry.s.id)) continue;
                recent.push(entry);
              }
              recent.sort((a, b) => (
                (b.s.updatedAt || 0) - (a.s.updatedAt || 0)
                || (a.s.id < b.s.id ? -1 : 1)
              ));
              return {
                items: recent.slice(0, 30).map(e => buildRow(e.s, e.title, e.workspace, undefined)),
                hasMore: false,
              };
            }

            const fullLower = normalizedQuery.toLowerCase();
            const currentRemote = remote.query === normalizedQuery ? remote : { items: [], hasMore: false };
            const snippetById = new Map();
            for (const hit of currentRemote.items || []) {
              if (!snippetById.has(hit.sessionId)) snippetById.set(hit.sessionId, hit.snippet);
            }

            // Tier 0-4: local metadata matches.
            // Within each tier: Active before Archived, then newest updatedAt first.
            const scoredLocal = [];
            for (const entry of indexedSessions) {
              const archived = archivedSet.has(entry.s.id);
              if (!includeArchived && archived) continue;
              const score = scoreLocalMatch(
                entry.titleLower,
                entry.workspaceLower,
                entry.idLower,
                fullLower,
                queryTokens,
              );
              if (score !== null) {
                scoredLocal.push({ entry, score, archived });
              }
            }
            scoredLocal.sort((a, b) => (
              a.score - b.score
              || Number(a.archived) - Number(b.archived)
              || (b.entry.s.updatedAt || 0) - (a.entry.s.updatedAt || 0)
              || (a.entry.s.id < b.entry.s.id ? -1 : 1)
            ));

            const ordered = [];
            const seen = new Set();
            for (const { entry } of scoredLocal) {
              seen.add(entry.s.id);
              ordered.push({ s: entry.s, title: entry.title, workspace: entry.workspace });
            }

            // Tier 5: remote body-only matches (Active before Archived, preserving backend rank within each group).
            const remoteActive = [];
            const remoteArchived = [];
            for (const hit of currentRemote.items || []) {
              if (seen.has(hit.sessionId)) continue;
              const s = byId[hit.sessionId];
              if (!isEligible(s)) continue;
              seen.add(s.id);
              const title = (s.title && s.title.trim()) || '';
              const workspace = workspaceBySession.get(s.id) || basenameOf(s.cwd) || '';
              const item = { s, title, workspace };
              if (archivedSet.has(s.id)) remoteArchived.push(item);
              else remoteActive.push(item);
            }
            for (const item of remoteActive) ordered.push(item);
            for (const item of remoteArchived) ordered.push(item);

            const sliced = ordered.slice(0, resultLimit);
            return {
              items: sliced.map(e => buildRow(e.s, e.title, e.workspace, snippetById.get(e.s.id))),
              hasMore: ordered.length > resultLimit || (Boolean(currentRemote.hasMore) && sliced.length > 0),
            };
          }, [indexedSessions, list, archivedSet, workspaceBySession, ui.includeArchived, normalizedQuery, queryTokens, remote, resultLimit]);

          // Status updates only affect badges on visible rows, never search ranking.
          const items = useMemo(() => ranked.map(row => ({
            ...row,
            running: Boolean(statuses?.get?.(row.id)?.running ?? row.running),
          })), [ranked, statuses]);

          useEffect(() => {
            setActiveIndex((idx) => {
              if (items.length === 0) return 0;
              return Math.min(idx, items.length - 1);
            });
          }, [items.length]);

          // Scroll active row into view only for keyboard navigation, not pointer hover.
          useEffect(() => {
            if (!keyboardNavRef.current) return;
            keyboardNavRef.current = false;
            const el = listRef.current?.querySelector(`[data-index="${activeIndex}"]`);
            if (el && typeof el.scrollIntoView === 'function') {
              el.scrollIntoView({ block: 'nearest' });
            }
          }, [activeIndex, items.length]);

          const canUnarchiveSession = useCallback((sessionId) => {
            const access = ctx.get('remoteAccess');
            if (!access || typeof access.source !== 'function') return true;
            try {
              const src = access.source('session', sessionId, 'workspace/unarchiveSession');
              return src ? Boolean(src.getSnapshot()) : true;
            } catch {
              return true;
            }
          }, []);

          const openRow = useCallback(async (row) => {
            if (!row || restoringId !== null) return;
            setErrorMsg(null);
            if (!row.archived) {
              closeOverlay(false, true);
              ctx.uiWorkspace.openSession(row.id);
              return;
            }
            if (!canUnarchiveSession(row.id)) {
              setErrorMsg(t('row.noUnarchiveAccess'));
              return;
            }
            setRestoringId(row.id);
            try {
              await ctx.uiWorkspace.unarchiveSession(row.id);
              if (!mountedRef.current) return;
              closeOverlay(false, true);
              ctx.uiWorkspace.openSession(row.id);
            } catch (err) {
              if (!mountedRef.current) return;
              setErrorMsg(t('row.restoreError', { msg: err instanceof Error ? err.message : String(err) }));
            } finally {
              if (mountedRef.current) setRestoringId(null);
            }
          }, [restoringId, canUnarchiveSession, t]);

          const onKeyDown = useCallback((e) => {
            const isComposing = Boolean(e.nativeEvent?.isComposing) || composingRef.current || e.keyCode === 229;
            if (isComposing) return;
            if (e.key === 'Tab') {
              const panel = panelRef.current;
              if (panel) {
                const focusables = [...panel.querySelectorAll('input, button:not([disabled])')]
                  .filter(el => el.tabIndex >= 0);
                if (focusables.length > 0) {
                  const idx = focusables.indexOf(document.activeElement);
                  const next = e.shiftKey
                    ? (idx <= 0 ? focusables.length - 1 : idx - 1)
                    : (idx === -1 || idx >= focusables.length - 1 ? 0 : idx + 1);
                  e.preventDefault();
                  focusables[next].focus();
                }
              }
              return;
            }
            if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey
              && !e.getModifierState?.('AltGraph') && e.code === 'KeyA') {
              e.preventDefault();
              e.stopPropagation();
              toggleIncludeArchived();
              return;
            }
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              if (items.length > 0) {
                keyboardNavRef.current = true;
                setActiveIndex(i => (i + 1) % items.length);
              }
              return;
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (items.length > 0) {
                keyboardNavRef.current = true;
                setActiveIndex(i => (i - 1 + items.length) % items.length);
              }
              return;
            }
            if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
              if (document.activeElement === inputRef.current && items[activeIndex]) {
                e.preventDefault();
                void openRow(items[activeIndex]);
              }
            }
          }, [items, activeIndex, openRow]);

          const onToggleCtrlK = useCallback(async () => {
            if (ctrlKBusy) return;
            setCtrlKBusy(true);
            setErrorMsg(null);
            try {
              const status = await toggleCtrlKBinding();
              if (!mountedRef.current) return;
              if (status === 'conflict') setErrorMsg(t('ctrlK.conflict', { key: primaryKLabel }));
              else if (status !== 'ok') setErrorMsg(t('ctrlK.failed'));
            } catch {
              if (mountedRef.current) setErrorMsg(t('ctrlK.failed'));
            } finally {
              if (mountedRef.current) {
                setCtrlKBusy(false);
                inputRef.current?.focus({ preventScroll: true });
              }
            }
          }, [ctrlKBusy, primaryKLabel, t]);

          const pending = normalizedQuery !== '' && (remote.query !== normalizedQuery || remote.status === 'loading');
          const activeRow = items[activeIndex];
          const activeOptionId = activeRow ? `dsf-option-${activeIndex}` : undefined;

          return h(
            'div',
            {
              className: 'dsf-backdrop',
              onMouseDown: (e) => {
                if (e.target === e.currentTarget) dismissOverlay();
              },
            },
            h(
              'div',
              {
                ref: panelRef,
                className: 'dsf-panel',
                role: 'dialog',
                'aria-modal': 'true',
                'aria-label': t('dialog.label'),
                'data-shortcut-modal': 'session-finder',
                onKeyDown,
              },
              h(
                'div',
                { className: 'dsf-search-bar' },
                h(
                  'div',
                  { className: 'dsf-input-wrap' },
                  h('span', { className: 'dsf-search-icon' }, SearchIcon(15)),
                  h('input', {
                    ref: inputRef,
                    className: 'dsf-input',
                    type: 'text',
                    role: 'combobox',
                    'aria-autocomplete': 'list',
                    'aria-expanded': 'true',
                    'aria-controls': 'dsf-results-listbox',
                    'aria-activedescendant': activeOptionId,
                    value: query,
                    maxLength: SEARCH_QUERY_MAX,
                    placeholder: t('search.placeholder'),
                    'aria-label': t('search.placeholder'),
                    onCompositionStart: () => { composingRef.current = true; },
                    onCompositionEnd: () => { composingRef.current = false; },
                    onChange: (e) => {
                      setQueryState(sanitizeQuery(e.target.value));
                      setActiveIndex(0);
                      if (listRef.current) listRef.current.scrollTop = 0;
                    },
                  }),
                  query !== '' && h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsf-clear-btn',
                      title: t('search.clear'),
                      'aria-label': t('search.clear'),
                      onClick: () => {
                        setQueryState('');
                        setActiveIndex(0);
                        if (listRef.current) listRef.current.scrollTop = 0;
                        inputRef.current?.focus({ preventScroll: true });
                      },
                    },
                    CloseIcon(12),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsf-archive-toggle',
                      'aria-pressed': String(ui.includeArchived),
                      title: ui.includeArchived
                        ? t('toggle.archive.titleOn', { key: archiveKeyLabel })
                        : t('toggle.archive.titleOff', { key: archiveKeyLabel }),
                      onClick: () => {
                        toggleIncludeArchived();
                        inputRef.current?.focus({ preventScroll: true });
                      },
                    },
                    ArchiveIcon(13),
                    h('span', null, t('toggle.archive.label')),
                  ),
                ),
              ),
              h(
                'div',
                { className: 'dsf-subheader' },
                h(
                  'span',
                  null,
                  normalizedQuery === ''
                    ? t('status.recent')
                    : t('status.results', { n: items.length }),
                ),
                pending && h('span', null, t('status.searching')),
              ),
              errorMsg && h('div', { className: 'dsf-error', role: 'alert' }, errorMsg),
              h(
                'div',
                {
                  id: 'dsf-results-listbox',
                  className: 'dsf-list',
                  ref: listRef,
                  role: 'listbox',
                  'aria-label': t('dialog.label'),
                },
                items.length === 0 && !pending && h(
                  'div',
                  { className: 'dsf-empty' },
                  h('div', null, normalizedQuery === '' ? t('empty.noSessions') : t('empty.noMatches')),
                  !ui.includeArchived && h(
                    'button',
                    {
                      type: 'button',
                      className: 'dsf-empty-btn',
                      onClick: () => {
                        setIncludeArchived(true);
                        inputRef.current?.focus({ preventScroll: true });
                      },
                    },
                    ArchiveIcon(13),
                    h('span', null, t('empty.tryArchived')),
                  ),
                ),
                items.map((row, idx) => h(ResultRow, {
                  key: row.id,
                  row,
                  index: idx,
                  optionId: `dsf-option-${idx}`,
                  active: idx === activeIndex,
                  restoring: restoringId === row.id,
                  busy: restoringId !== null,
                  nowMs,
                  queryTokens,
                  useSessionAccess,
                  onHover: () => { setActiveIndex(idx); },
                  onSelect: () => { void openRow(row); },
                  t,
                })),
                hasMore && h('div', { className: 'dsf-more-note' }, t('status.hasMore')),
              ),
              h(
                'div',
                { className: 'dsf-footer' },
                h(
                  'div',
                  { className: 'dsf-hints' },
                  h('span', { className: 'dsf-hint' }, h('kbd', { className: 'dsf-kbd' }, '↑↓'), t('hint.navigate')),
                  h(
                    'span',
                    { className: 'dsf-hint' },
                    h('kbd', { className: 'dsf-kbd' }, '↵'),
                    activeRow?.archived ? t('hint.openArchived') : t('hint.open'),
                  ),
                  h('span', { className: 'dsf-hint' }, h('kbd', { className: 'dsf-kbd' }, archiveKeyLabel), t('hint.toggleArchived')),
                  h('span', { className: 'dsf-hint' }, h('kbd', { className: 'dsf-kbd' }, 'Esc'), t('hint.close')),
                ),
                canToggleCtrlK && h(
                  'button',
                  {
                    type: 'button',
                    className: 'dsf-ctrlk-btn',
                    'data-active': String(ctrlKTaken),
                    disabled: ctrlKBusy,
                    title: ctrlKTaken
                      ? t('ctrlK.restore', { key: primaryKLabel })
                      : t('ctrlK.takeover', { key: primaryKLabel }),
                    onClick: () => { void onToggleCtrlK(); },
                  },
                  ctrlKBusy
                    ? t('ctrlK.busy')
                    : ctrlKTaken
                      ? t('ctrlK.restore', { key: primaryKLabel })
                      : t('ctrlK.takeover', { key: primaryKLabel }),
                ),
              ),
            ),
          );
        }

        function ResultRow({ row, index, optionId, active, restoring, busy, nowMs, queryTokens, useSessionAccess, onHover, onSelect, t }) {
          const canUnarchive = !row.archived || useSessionAccess(row.id, 'workspace/unarchiveSession');
          const disabled = busy || !canUnarchive;
          const timeInfo = formatUpdatedTime(row.updatedAt, nowMs, t);
          const displayTitle = row.title || t('row.untitled');
          const displayWorkspace = row.workspace || t('row.ungrouped');

          return h(
            'button',
            {
              id: optionId,
              type: 'button',
              tabIndex: -1,
              role: 'option',
              'aria-selected': String(active),
              'aria-disabled': disabled ? 'true' : undefined,
              'data-index': index,
              'data-active': String(active),
              'data-archived': String(row.archived),
              'data-restoring': String(restoring),
              'data-disabled': String(disabled),
              className: 'dsf-row',
              onMouseEnter: onHover,
              onMouseDown: (e) => {
                e.preventDefault();
              },
              onClick: () => {
                if (!disabled) onSelect();
              },
            },
            h(
              'div',
              { className: 'dsf-row-main' },
              h(
                'div',
                { className: 'dsf-row-head' },
                !row.archived && row.running && h('span', { className: 'dsf-dot', title: t('badge.running') }),
                h(
                  'span',
                  { className: 'dsf-row-title' },
                  row.title ? renderHighlighted(displayTitle, queryTokens) : displayTitle,
                ),
                row.archived && h('span', { className: 'dsf-badge' }, ArchiveIcon(10), t('badge.archived')),
              ),
              h(
                'div',
                { className: 'dsf-row-meta' },
                h(
                  'span',
                  { className: 'dsf-row-workspace' },
                  row.workspace ? renderHighlighted(displayWorkspace, queryTokens) : displayWorkspace,
                ),
                row.snippet && h('span', { className: 'dsf-row-snippet' }, row.snippet),
              ),
            ),
            h(
              'div',
              { className: 'dsf-row-aside' },
              row.archived && canUnarchive && h(
                'span',
                { className: 'dsf-row-hint' },
                restoring ? t('row.restoring') : t('row.restoreAndOpen'),
              ),
              timeInfo.short && h(
                'span',
                {
                  className: 'dsf-row-time',
                  title: t('time.updatedTitle', { full: timeInfo.full }),
                },
                timeInfo.short,
              ),
            ),
          );
        }

        function SidebarSessionTrigger({ wide, children }) {
          const localeSnap = useObservable(ctx.locale);
          const catalog = useObservable(ctx.shortcuts.catalog);
          const t = useCallback(
            (key, vars) => translate(key, vars),
            [localeSnap?.active, localeSnap?.revision],
          );
          const myShortcut = catalog.find(r => r.id === COMMAND_ID);
          const keyText = formatKeys(myShortcut?.keys);
          const label = t('trigger.label');

          return h(
            React.Fragment,
            null,
            children,
            h(
              'button',
              {
                type: 'button',
                className: 'dsf-sidebar-trigger',
                'data-rail': String(!wide),
                title: keyText ? `${label} (${keyText})` : label,
                'aria-label': label,
                'aria-keyshortcuts': myShortcut?.aria,
                onClick: openOverlay,
              },
              SearchIcon(wide ? 15 : 17),
            ),
          );
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'dsh-session-finder.overlay',
          order: 90,
        }, SessionFinderOverlay));

        ctx.slots.inject('sidebar.session.action', () => ctx.slots.register({
          name: 'sidebar.session.action',
          id: 'dsh-session-finder.trigger',
          order: 20,
        }, SidebarSessionTrigger));
      },
    };
  },
});
