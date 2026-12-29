// Shadow DOM isolated stylesheet v2.1.0 — Roomy 436px Panel, Inline Progress, Dual-Row Export Bar & Pro Workbench
(function (global) {
  global.CxPhotoStyles = `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", "Microsoft YaHei", sans-serif;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
    }

    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    button, input, select { font-family: inherit; }
    svg { display: block; flex-shrink: 0; }

    /* ── Floating Action Button ── */
    .cx-fab {
      position: fixed;
      right: 22px;
      bottom: 72px;
      z-index: 2147483640;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      height: 42px;
      padding: 0 18px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      color: #ffffff;
      font-size: 13.5px;
      font-weight: 600;
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.36), 0 2px 6px rgba(15, 23, 42, 0.12);
      cursor: pointer;
      user-select: none;
      transition: transform 0.16s cubic-bezier(.2,.8,.2,1), box-shadow 0.16s ease;
      pointer-events: auto;
    }
    .cx-fab:hover {
      transform: translateY(-2px);
      box-shadow: 0 12px 28px rgba(37, 99, 235, 0.46), 0 4px 10px rgba(15, 23, 42, 0.14);
    }
    .cx-fab-badge {
      background: rgba(255, 255, 255, 0.22);
      border-radius: 999px;
      padding: 1px 8px;
      font-size: 11px;
      font-weight: 700;
      line-height: 1.45;
    }

    /* ── Main Floating Panel ── */
    .cx-panel {
      position: fixed;
      right: 22px;
      bottom: 124px;
      z-index: 2147483641;
      width: 436px;
      max-height: min(740px, calc(100vh - 138px));
      display: none;
      flex-direction: column;
      background: #ffffff;
      border: 1px solid rgba(15, 23, 42, 0.1);
      border-radius: 16px;
      box-shadow: 0 22px 54px rgba(15, 23, 42, 0.2), 0 4px 14px rgba(15, 23, 42, 0.06);
      overflow: hidden;
      pointer-events: auto;
      transform-origin: bottom right;
    }
    .cx-panel.open {
      display: flex;
      animation: cxPopIn 0.16s cubic-bezier(.16,1,.3,1);
    }
    @keyframes cxPopIn {
      from { opacity: 0; transform: translateY(8px) scale(0.98); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* ── Fixed Top Header (Draggable!) ── */
    .cx-head {
      padding: 13px 16px 11px;
      background: linear-gradient(180deg, #f8faff 0%, #ffffff 100%);
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      flex-shrink: 0;
      cursor: grab;
      user-select: none;
    }
    .cx-head:active { cursor: grabbing; }
    .cx-head-actions button { cursor: pointer; }
    .cx-head-left { min-width: 0; flex: 1; }
    .cx-title-row { display: flex; align-items: center; gap: 8px; }
    .cx-logo-dot {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(37, 99, 235, 0.28);
    }
    .cx-title {
      font-size: 14.5px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cx-ver-tag {
      font-size: 10.5px;
      font-weight: 700;
      color: #2563eb;
      background: #eff6ff;
      padding: 1px 6px;
      border-radius: 99px;
      flex-shrink: 0;
    }
    .cx-cache-pill {
      font-size: 10.5px;
      font-weight: 600;
      color: #15803d;
      background: #dcfce7;
      padding: 1px 7px;
      border-radius: 99px;
      flex-shrink: 0;
    }
    .cx-subtitle {
      margin-top: 4px;
      font-size: 12px;
      color: #64748b;
      line-height: 1.4;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cx-subtitle b { color: #1e293b; font-weight: 600; }
    .cx-head-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .cx-ico-btn {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      border: 1px solid transparent;
      background: transparent;
      color: #64748b;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .cx-ico-btn:hover { background: #f1f5f9; color: #0f172a; }
    .cx-ico-btn.active { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }

    /* ── Collapsible Settings Drawer ── */
    .cx-settings-drawer {
      display: none;
      flex-direction: column;
      gap: 9px;
      padding: 11px 16px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      flex-shrink: 0;
    }
    .cx-settings-drawer.open { display: flex; }
    .cx-setting-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 12px;
      color: #334155;
      cursor: pointer;
      user-select: none;
    }
    .cx-setting-row span { line-height: 1.4; }

    /* Segmented Controls */
    .cx-seg {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3px;
      background: #e2e8f0;
      padding: 3px;
      border-radius: 9px;
    }
    .cx-seg.cols3 {
      grid-template-columns: repeat(3, 1fr);
    }
    .cx-seg-btn {
      border: none;
      background: transparent;
      color: #475569;
      font-size: 11.5px;
      font-weight: 600;
      padding: 5.5px 6px;
      border-radius: 7px;
      cursor: pointer;
      transition: all 0.13s ease;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      white-space: nowrap;
    }
    .cx-seg-btn.active {
      background: #ffffff;
      color: #1d4ed8;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.12);
    }
    .cx-mode-hint {
      margin-top: 5px;
      font-size: 11px;
      color: #64748b;
      line-height: 1.45;
      background: #f8fafc;
      border-radius: 7px;
      padding: 4px 8px;
    }

    /* Switch & Custom Checkbox */
    .cx-switch {
      position: relative;
      width: 34px;
      height: 19px;
      border-radius: 999px;
      background: #cbd5e1;
      transition: background 0.16s ease;
      flex-shrink: 0;
    }
    .cx-switch::after {
      content: "";
      position: absolute;
      top: 2px;
      left: 2px;
      width: 15px;
      height: 15px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.22);
      transition: transform 0.16s ease;
    }
    .cx-switch.on { background: #2563eb; }
    .cx-switch.on::after { transform: translateX(15px); }

    .cx-chk {
      width: 16px;
      height: 16px;
      border-radius: 5px;
      border: 1.5px solid #cbd5e1;
      background: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: all 0.12s ease;
      color: transparent;
    }
    .cx-chk.checked {
      background: #2563eb;
      border-color: #2563eb;
      color: #ffffff;
    }

    /* ── Scrollable Middle Body ── */
    .cx-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 11px;
    }
    .cx-body::-webkit-scrollbar,
    .cx-work-list::-webkit-scrollbar,
    .cx-q-list::-webkit-scrollbar,
    .cx-modal-body::-webkit-scrollbar { width: 5px; }
    .cx-body::-webkit-scrollbar-thumb,
    .cx-work-list::-webkit-scrollbar-thumb,
    .cx-q-list::-webkit-scrollbar-thumb,
    .cx-modal-body::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }

    .cx-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 5px;
    }
    .cx-section-title {
      font-size: 11.5px;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.02em;
    }
    .cx-text-actions { display: flex; align-items: center; gap: 9px; }
    .cx-link-btn {
      border: none;
      background: none;
      padding: 0;
      font-size: 11.5px;
      font-weight: 600;
      color: #2563eb;
      cursor: pointer;
    }
    .cx-link-btn:hover { text-decoration: underline; }
    .cx-link-btn.muted { color: #64748b; }
    .cx-link-btn.muted:hover { color: #0f172a; }

    /* ── Category Chips ── */
    .cx-cat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .cx-cat-chip {
      display: flex;
      align-items: center;
      gap: 7px;
      padding: 7px 10px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #475569;
      font-size: 12.5px;
      font-weight: 600;
      cursor: pointer;
      user-select: none;
      transition: all 0.12s ease;
    }
    .cx-cat-chip:hover { border-color: #cbd5e1; background: #f8fafc; }
    .cx-cat-chip.active { border-color: #93c5fd; background: #eff6ff; color: #1d4ed8; }
    .cx-dot { width: 7px; height: 7px; border-radius: 99px; flex-shrink: 0; display: inline-block; }
    .cx-dot.question { background: #2563eb; }
    .cx-dot.student  { background: #16a34a; }
    .cx-dot.answer   { background: #9333ea; }
    .cx-dot.teacher  { background: #ea580c; }
    .cx-cat-count {
      margin-left: auto;
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      background: rgba(15, 23, 42, 0.05);
      padding: 1px 6px;
      border-radius: 99px;
    }
    .cx-cat-chip.active .cx-cat-count { color: #1d4ed8; background: rgba(37, 99, 235, 0.12); }

    /* ── Course Work List ── */
    .cx-search-wrap { position: relative; margin-bottom: 6px; }
    .cx-search-icon {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      pointer-events: none;
    }
    .cx-search-input {
      width: 100%;
      height: 31px;
      padding: 0 10px 0 32px;
      border-radius: 9px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      font-size: 12px;
      color: #0f172a;
      outline: none;
    }
    .cx-search-input:focus {
      border-color: #3b82f6;
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    }

    .cx-work-list {
      max-height: 250px;
      overflow-y: auto;
      border: 1px solid #e2e8f0;
      border-radius: 11px;
      background: #ffffff;
      padding: 4px;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .cx-work-item {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 10px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12.5px;
      color: #1e293b;
      transition: background 0.1s ease;
      user-select: none;
    }
    .cx-work-item:hover { background: #f8fafc; }
    .cx-work-item.checked { background: #f0f6ff; }
    .cx-work-item.disabled {
      opacity: 0.56;
      cursor: not-allowed;
      background: #f8fafc;
    }
    .cx-work-item.disabled:hover { background: #f8fafc; }
    .cx-work-item.disabled .cx-chk {
      background: #e2e8f0;
      border-color: #cbd5e1;
      color: transparent;
    }
    .cx-work-name {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 500;
    }
    .cx-work-item.checked .cx-work-name { color: #0f172a; font-weight: 600; }
    .cx-cached-dot {
      width: 6px;
      height: 6px;
      border-radius: 99px;
      background: #22c55e;
      flex-shrink: 0;
    }
    .cx-badge {
      font-size: 10.5px;
      font-weight: 600;
      padding: 2px 7px;
      border-radius: 99px;
      flex-shrink: 0;
      line-height: 1.3;
    }
    .cx-badge.done    { background: #dcfce7; color: #15803d; }
    .cx-badge.pending { background: #dbeafe; color: #1d4ed8; }
    .cx-badge.todo    { background: #fef3c7; color: #b45309; }
    .cx-badge.expired { background: #f1f5f9; color: #64748b; }
    .cx-badge.other   { background: #f1f5f9; color: #475569; }

    /* ── Source Filter Tabs & Badges (作业 / AI实践 / 随堂练习) ── */
    .cx-src-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      margin-bottom: 6px;
      flex-wrap: wrap;
    }
    .cx-src-tab {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      color: #475569;
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 7px;
      cursor: pointer;
      transition: all 0.12s ease;
    }
    .cx-src-tab:hover { background: #f1f5f9; color: #0f172a; }
    .cx-src-tab.active {
      background: #eff6ff;
      border-color: #93c5fd;
      color: #1d4ed8;
    }
    .cx-src-tag {
      font-size: 10px;
      font-weight: 700;
      padding: 1px 6px;
      border-radius: 5px;
      flex-shrink: 0;
      line-height: 1.4;
    }
    .cx-src-tag.work       { background: #eef2ff; color: #3730a3; }
    .cx-src-tag.exam       { background: #ffe4e6; color: #be123c; }
    .cx-src-tag.aiPractice { background: #e0f2fe; color: #0369a1; }
    .cx-src-tag.quiz       { background: #f3e8ff; color: #7e22ce; }
    .cx-badge.locked       { background: #f1f5f9; color: #64748b; border: 1px solid #e2e8f0; }

    /* ── Space Mode: Course Picker & Back Bar ── */
    .cx-space-list {
      max-height: 390px;
      overflow-y: auto;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      background: #ffffff;
      padding: 5px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .cx-space-list::-webkit-scrollbar { width: 5px; }
    .cx-space-list::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 99px; }
    .cx-course-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 9px;
      border-radius: 10px;
      border: 1px solid transparent;
      cursor: pointer;
      transition: all 0.12s ease;
      user-select: none;
    }
    .cx-course-card:hover {
      background: #f0f6ff;
      border-color: #bfdbfe;
    }
    .cx-course-thumb {
      width: 60px;
      height: 36px;
      border-radius: 7px;
      object-fit: cover;
      background: #e2e8f0;
      flex-shrink: 0;
      border: 1px solid #e2e8f0;
    }
    .cx-course-thumb-ph {
      width: 60px;
      height: 36px;
      border-radius: 7px;
      background: linear-gradient(135deg, #2563eb 0%, #3b82f6 100%);
      color: #ffffff;
      font-size: 13px;
      font-weight: 700;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .cx-course-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .cx-course-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #0f172a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cx-course-teacher {
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cx-course-arrow {
      color: #94a3b8;
      font-size: 14px;
      font-weight: 700;
      flex-shrink: 0;
    }
    .cx-course-card:hover .cx-course-arrow { color: #2563eb; }

    .cx-active-course-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-radius: 10px;
      margin-bottom: 2px;
    }
    .cx-back-btn {
      border: 1px solid #93c5fd;
      background: #ffffff;
      color: #1d4ed8;
      font-size: 11.5px;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: 7px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
    .cx-back-btn:hover { background: #dbeafe; }
    .cx-active-course-name {
      flex: 1;
      min-width: 0;
      font-size: 12px;
      font-weight: 700;
      color: #1e3a8a;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* ── Detail Mode Question Cards ── */
    .cx-q-list {
      max-height: 255px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .cx-q-mini {
      border: 1.5px solid #e2e8f0;
      border-radius: 11px;
      background: #ffffff;
      padding: 9px 11px;
      transition: border-color 0.12s ease, background 0.12s ease;
    }
    .cx-q-mini.checked { border-color: #93c5fd; background: #f8fbff; }
    .cx-q-mini-head {
      display: flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      user-select: none;
    }
    .cx-q-mini-title {
      font-size: 12.5px;
      font-weight: 700;
      color: #0f172a;
      flex: 1;
      min-width: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .cx-q-mini-tags { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
    .cx-mini-tag { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 99px; background: #f1f5f9; color: #475569; }
    .cx-mini-tag.q { background: #eff6ff; color: #1d4ed8; }
    .cx-mini-tag.s { background: #dcfce7; color: #15803d; }
    .cx-mini-tag.a { background: #f3e8ff; color: #7e22ce; }
    .cx-mini-tag.t { background: #ffedd5; color: #c2410c; }
    .cx-q-mini-snippet {
      margin-top: 6px;
      padding: 7px 9px;
      background: #ffffff;
      border: 1px solid #eef2f7;
      border-radius: 8px;
      font-size: 12px;
      color: #334155;
      line-height: 1.55;
      max-height: 70px;
      overflow: hidden;
      cursor: pointer;
    }
    .cx-q-mini-snippet img {
      max-height: 42px;
      max-width: 100%;
      width: auto !important;
      vertical-align: middle;
      display: inline-block;
      margin: 0 3px;
    }
    .cx-q-mini-actions { margin-top: 6px; display: flex; align-items: center; gap: 6px; }
    .cx-tiny-btn {
      height: 24px;
      padding: 0 8px;
      border-radius: 6px;
      border: 1px solid #dbe2ea;
      background: #ffffff;
      color: #334155;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      transition: all 0.12s ease;
    }
    .cx-tiny-btn:hover { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }

    .cx-empty-box {
      padding: 16px 12px;
      text-align: center;
      font-size: 12px;
      color: #64748b;
      background: #f8fafc;
      border: 1px dashed #cbd5e1;
      border-radius: 11px;
      line-height: 1.6;
    }

    /* ── Pinned Bottom Footer (Compact Inline Progress + 2 Clear Action Rows!) ── */
    .cx-footer {
      padding: 10px 14px 12px;
      background: #f8fafc;
      border-top: 1px solid #e2e8f0;
      display: flex;
      flex-direction: column;
      gap: 7px;
      flex-shrink: 0;
    }

    .cx-prog-row {
      display: none;
      flex-direction: column;
      gap: 5px;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      border-radius: 9px;
      padding: 6px 9px;
    }
    .cx-prog-row.show { display: flex; }
    .cx-prog-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      color: #1e3a8a;
      font-weight: 500;
    }
    .cx-prog-text {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .cx-cancel-pill {
      border: none;
      background: #fee2e2;
      color: #dc2626;
      font-size: 11px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 6px;
      cursor: pointer;
      flex-shrink: 0;
    }
    .cx-cancel-pill:hover { background: #fecaca; }
    .cx-prog {
      height: 4px;
      background: #dbeafe;
      border-radius: 99px;
      overflow: hidden;
    }
    .cx-prog-bar {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #2563eb 0%, #3b82f6 100%);
      border-radius: 99px;
      transition: width 0.2s ease;
    }

    .cx-status {
      font-size: 11.5px;
      color: #334155;
      background: #eff6ff;
      border: 1px solid #dbeafe;
      border-radius: 8px;
      padding: 6px 9px;
      line-height: 1.45;
      display: none;
      word-break: break-word;
    }
    .cx-status.show { display: block; }
    .cx-status.err  { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
    .cx-status.ok   { background: #f0fdf4; border-color: #bbf7d0; color: #15803d; }

    .cx-btn {
      width: 100%;
      height: 35px;
      padding: 0 10px;
      border-radius: 9px;
      border: 1px solid #dbe2ea;
      background: #ffffff;
      color: #1e293b;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      transition: all 0.13s ease;
      user-select: none;
      white-space: nowrap;
    }
    .cx-btn:hover:not(:disabled) { background: #f1f5f9; border-color: #cbd5e1; }
    .cx-btn:disabled { opacity: 0.48; cursor: not-allowed; }
    .cx-btn.primary {
      height: 38px;
      background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
      border-color: transparent;
      color: #ffffff;
      font-size: 12.5px;
      box-shadow: 0 3px 10px rgba(37, 99, 235, 0.26);
    }
    .cx-btn.primary:hover:not(:disabled) {
      background: linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);
      box-shadow: 0 5px 14px rgba(37, 99, 235, 0.36);
    }
    .cx-btn.indigo {
      height: 38px;
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      border-color: transparent;
      color: #ffffff;
      font-size: 12.5px;
      box-shadow: 0 3px 10px rgba(15, 23, 42, 0.22);
    }
    .cx-btn.indigo:hover:not(:disabled) {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
    }
    .cx-btn.emerald {
      background: #f0fdf4;
      border-color: #bbf7d0;
      color: #15803d;
    }
    .cx-btn.emerald:hover:not(:disabled) {
      background: #dcfce7;
      border-color: #86efac;
      color: #166534;
    }
    .cx-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
    .cx-row3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; }
    .cx-row4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
    .cx-row4 .cx-btn { padding: 0 5px; font-size: 11.5px; gap: 4px; }
    .cx-badge.wrong { background: #fee2e2; color: #dc2626; }

    /* ── Full-Screen Pro Preview & Extraction Workbench Modal ── */
    .cx-modal {
      position: fixed;
      inset: 0;
      z-index: 2147483645;
      background: rgba(15, 23, 42, 0.58);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      pointer-events: auto;
    }
    .cx-modal.open { display: flex; }
    .cx-modal-card {
      width: min(1180px, 96vw);
      height: min(88vh, 860px);
      background: #ffffff;
      border-radius: 18px;
      box-shadow: 0 24px 64px rgba(15, 23, 42, 0.34);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .cx-modal-head {
      padding: 15px 22px;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }
    .cx-modal-title { font-size: 16px; font-weight: 700; color: #0f172a; }
    .cx-modal-sub { font-size: 12px; color: #64748b; margin-top: 3px; }
    .cx-modal-bar {
      padding: 10px 22px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      flex-shrink: 0;
    }
    .cx-modal-bar-group { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
    .cx-pill-btn {
      height: 30px;
      padding: 0 11px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      background: #ffffff;
      color: #475569;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: all 0.12s ease;
    }
    .cx-pill-btn:hover { background: #f1f5f9; color: #0f172a; }
    .cx-pill-btn.active { background: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }
    .cx-modal-body {
      flex: 1;
      overflow-y: auto;
      padding: 18px 22px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      background: #f8fafc;
    }

    .cx-wb-work-sec { display: flex; flex-direction: column; gap: 12px; }
    .cx-wb-part-banner {
      border-radius: 12px;
      padding: 12px 18px;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .cx-wb-part-banner.part-q { background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%); }
    .cx-wb-part-banner.part-a { background: linear-gradient(135deg, #15803d 0%, #16a34a 100%); margin-top: 8px; }
    .cx-wb-part-title { font-size: 15px; font-weight: 700; }
    .cx-wb-part-sub { font-size: 12px; opacity: 0.9; margin-top: 2px; }
    .cx-wb-jump-btn {
      border: 1px solid rgba(255, 255, 255, 0.35);
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
      font-size: 12px;
      font-weight: 600;
      padding: 5px 11px;
      border-radius: 8px;
      cursor: pointer;
    }
    .cx-wb-jump-btn:hover { background: rgba(255, 255, 255, 0.28); }
    .cx-wb-work-head { display: flex; align-items: center; justify-content: space-between; padding: 0 4px; }
    .cx-wb-work-head h3 { font-size: 15px; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 8px; }

    .cx-wb-qcard {
      background: #ffffff;
      border: 2px solid #e2e8f0;
      border-radius: 14px;
      overflow: hidden;
      transition: border-color 0.13s ease, box-shadow 0.13s ease;
    }
    .cx-wb-qcard.selected { border-color: #3b82f6; box-shadow: 0 4px 18px rgba(37, 99, 235, 0.08); }
    .cx-wb-qhead {
      padding: 11px 16px;
      background: #f8fafc;
      border-bottom: 1px solid #eef2f7;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .cx-wb-qhead-left { display: flex; align-items: center; gap: 9px; cursor: pointer; user-select: none; }
    .cx-wb-qhead-left b { font-size: 14px; color: #0f172a; }
    .cx-wb-qhead-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .cx-wb-qbody { padding: 16px; display: flex; flex-direction: column; gap: 14px; }

    .cx-wb-block { border: 1px solid #eef2f7; border-radius: 10px; overflow: hidden; background: #ffffff; }
    .cx-wb-block-head {
      padding: 7px 12px;
      background: #fafcff;
      border-bottom: 1px solid #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 12px;
      font-weight: 700;
    }
    .cx-wb-block-content { padding: 12px 14px; font-size: 14.5px; line-height: 1.8; color: #0f172a; word-break: break-word; }
    .cx-wb-block-content img.cx-r-formula { display: inline-block; vertical-align: middle; margin: 2px 4px; max-width: 100%; height: auto; }
    .cx-wb-block-content img.cx-r-photo { display: block; margin: 8px 0; max-width: min(100%, 640px); height: auto; border-radius: 6px; cursor: zoom-in; }
    .cx-wb-block-content .cx-r-options { margin-top: 8px; list-style: none; }
    .cx-wb-block-content .cx-r-options li { padding: 5px 10px; margin: 4px 0; background: #f8fafc; border-radius: 7px; font-size: 13.5px; line-height: 1.65; }
    .cx-wb-block-content .cx-r-options li p,
    .cx-wb-block-content .cx-r-options li div { display: inline; margin: 0; padding: 0; }
    .cx-wb-block-content .cx-math,
    .cx-q-mini-snippet .cx-math { font-family: "Cambria Math", "Times New Roman", Georgia, serif; padding: 0 2px; }
    .cx-wb-block-content .cx-frac,
    .cx-q-mini-snippet .cx-frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; margin: 0 3px; line-height: 1.1; font-size: 0.88em; }
    .cx-wb-block-content .cx-frac-num,
    .cx-q-mini-snippet .cx-frac-num { border-bottom: 1px solid #0f172a; padding: 0 3px; }
    .cx-wb-block-content table.cx-mat,
    .cx-q-mini-snippet table.cx-mat { display: inline-table; vertical-align: middle; border-collapse: collapse; margin: 2px 4px; }
    .cx-wb-block-content table.cx-mat td,
    .cx-q-mini-snippet table.cx-mat td { border: none; padding: 1px 5px; text-align: center; }
    .cx-wb-block-content table.cx-mat-v { border-left: 1.5px solid #0f172a; border-right: 1.5px solid #0f172a; }
    .cx-wb-block-content table.cx-mat-p { border-left: 1.6px solid #0f172a; border-right: 1.6px solid #0f172a; border-radius: 8px; }
    .cx-wb-block-content table.cx-mat-b { border-left: 1.8px solid #0f172a; border-right: 1.8px solid #0f172a; }
    .cx-wb-block-content table.cx-mat-c { border-left: 1.8px solid #0f172a; }

    .cx-wb-stu-gallery { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 6px; }
    .cx-wb-stu-photo { width: 220px; border: 1px solid #e2e8f0; border-radius: 9px; overflow: hidden; background: #f1f5f9; }
    .cx-wb-stu-photo img { width: 100%; height: 150px; object-fit: cover; display: block; cursor: zoom-in; }
    .cx-wb-stu-photo-bar { padding: 5px 8px; background: #ffffff; display: flex; align-items: center; justify-content: space-between; font-size: 11px; color: #475569; }

    .cx-modal-foot {
      padding: 12px 22px;
      border-top: 1px solid #e2e8f0;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-shrink: 0;
      flex-wrap: wrap;
    }
    .cx-modal-foot-btns { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .cx-modal-foot-btns .cx-btn { width: auto; height: 36px; padding: 0 13px; }

    /* ── Lightbox ── */
    .cx-lightbox {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      background: rgba(15, 23, 42, 0.88);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 14px;
      padding: 24px;
      cursor: zoom-out;
      pointer-events: auto;
    }
    .cx-lightbox.open { display: flex; }
    .cx-lightbox img {
      max-width: 92vw;
      max-height: 82vh;
      object-fit: contain;
      border-radius: 10px;
      background: #ffffff;
      box-shadow: 0 20px 56px rgba(0, 0, 0, 0.5);
      cursor: default;
    }
    .cx-lightbox-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #f8fafc;
      font-size: 13px;
      background: rgba(15, 23, 42, 0.72);
      padding: 8px 14px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .cx-lightbox-bar .cx-btn { width: auto; height: 32px; padding: 0 12px; font-size: 12px; }
  `;
})(typeof window !== "undefined" ? window : globalThis);
