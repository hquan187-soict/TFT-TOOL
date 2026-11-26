'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  verifyAdminKey,
  logoutAdmin,
  fetchCompsForAdmin,
  fetchChampionsForAdmin,
  fetchItemsForAdmin,
} from '@/app/admin/actions';
import type { MetaComp, StaticEntity } from '@/types/tft';
import { CompEditor } from './CompEditor';
import { SystemHealthPanel } from './SystemHealthPanel';
import {
  Lock,
  LogOut,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Shield,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface AdminClientProps {
  initialAuthed: boolean;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const AdminClient: React.FC<AdminClientProps> = ({ initialAuthed }) => {
  // Auth state strictly backed by server HTTP-only session cookie
  const [isAuthed, setIsAuthed] = useState(initialAuthed);
  const [keyInput, setKeyInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Data state
  const [comps, setComps] = useState<MetaComp[]>([]);
  const [champions, setChampions] = useState<StaticEntity[]>([]);
  const [items, setItems] = useState<StaticEntity[]>([]);
  const [dataError, setDataError] = useState('');
  const [loading, setLoading] = useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<string>('Tất Cả');

  // Editing state
  const [editingSignature, setEditingSignature] = useState<string | null>(null);

  // Toast state
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Clean up any legacy plaintext secret keys in browser storage ───────────

  useEffect(() => {
    try {
      localStorage.removeItem('tft_admin_key');
      localStorage.removeItem('tft_admin_authed');
      sessionStorage.removeItem('tft_tier_admin_key');
    } catch {
      // Ignore storage errors
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // ── Login handler ──────────────────────────────────────────────────────────

  const handleLogin = useCallback(async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const trimmedKey = keyInput.trim();
      const result = await verifyAdminKey(trimmedKey);
      if (result.success) {
        setIsAuthed(true);
        setKeyInput('');
      } else {
        setAuthError(result.error ?? 'Lỗi không xác định.');
      }
    } catch {
      setAuthError('Lỗi kết nối đến server.');
    } finally {
      setAuthLoading(false);
    }
  }, [keyInput]);

  // ── Logout handler ─────────────────────────────────────────────────────────

  const handleLogout = useCallback(async () => {
    await logoutAdmin();
    try {
      localStorage.removeItem('tft_admin_key');
      localStorage.removeItem('tft_admin_authed');
      sessionStorage.removeItem('tft_tier_admin_key');
    } catch {
      // Ignore storage errors
    }
    setIsAuthed(false);
    setComps([]);
    setChampions([]);
    setItems([]);
    setEditingSignature(null);
  }, []);

  // ── Fetch data once authenticated ──────────────────────────────────────────

  const loadData = useCallback(async () => {
    setLoading(true);
    setDataError('');
    try {
      const [compsResult, champsResult, itemsResult] = await Promise.all([
        fetchCompsForAdmin(),
        fetchChampionsForAdmin(),
        fetchItemsForAdmin(),
      ]);

      if (compsResult.error) {
        setDataError(compsResult.error);
        return;
      }

      setComps(compsResult.comps);
      setChampions(champsResult.champions);
      setItems(itemsResult.items);
    } catch {
      setDataError('Lỗi tải dữ liệu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthed) {
      loadData();
    }
  }, [isAuthed, loadData]);

  // ── Filter comps ───────────────────────────────────────────────────────────

  const filteredComps = useMemo(() => {
    let result = comps;

    // Tier filter
    if (tierFilter !== 'Tất Cả') {
      if (tierFilter === 'Pinned') {
        result = result.filter((c) => c.is_pinned);
      } else if (tierFilter === 'Spicy') {
        result = result.filter(
          (c) =>
            c.tier_override === 'Spicy' ||
            c.tier_override === 'SPECIAL' ||
            Boolean(c.guide_notes?.is_spicy)
        );
      } else {
        result = result.filter(
          (c) => (c.tier_override ?? 'B') === tierFilter
        );
      }
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((c) => {
        const compName = (c.custom_name ?? c.comp_signature).toLowerCase();
        const unitNames = c.core_units
          ?.map((u) => u.name.toLowerCase())
          .join(' ') ?? '';
        const traitNames = c.core_traits
          ?.map((t) => t.name.toLowerCase())
          .join(' ') ?? '';
        return (
          compName.includes(q) ||
          unitNames.includes(q) ||
          traitNames.includes(q) ||
          c.comp_signature.toLowerCase().includes(q)
        );
      });
    }

    return result;
  }, [comps, searchQuery, tierFilter]);

  // ── Show toast ─────────────────────────────────────────────────────────────

  const showToast = useCallback(
    (type: 'success' | 'error', message: string) => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      setToast({ type, message });
      toastTimerRef.current = setTimeout(() => setToast(null), 3000);
    },
    []
  );

  // ── After save, refresh data ───────────────────────────────────────────────

  const handleSaveSuccess = useCallback(
    (signature: string) => {
      showToast('success', `Đã lưu thành công: ${signature}`);
      loadData();
    },
    [showToast, loadData]
  );

  // ── LOGIN GATE ─────────────────────────────────────────────────────────────

  if (!isAuthed) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-full max-w-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-7 shadow-md">
          <div className="flex flex-col items-center gap-3.5 mb-6">
            <div className="w-12 h-12 rounded-lg bg-[var(--accent-subtle)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-primary)]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Xác Thực Admin
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Nhập mật khẩu bí mật để truy cập bảng quản trị
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="admin-key"
                className="block text-xs font-semibold text-[var(--text-secondary)] uppercase mb-1.5"
              >
                Mật Khẩu Admin
              </label>
              <input
                key="admin-secret-key-login-input"
                id="admin-key"
                name="admin-secret-key"
                type="password"
                autoComplete="current-password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleLogin();
                }}
                placeholder="••••••••••••"
                className="w-full px-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
                autoFocus
              />
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-xs text-[var(--tier-s)] bg-[var(--tier-s-bg)] border border-[var(--tier-s)]/35 px-3 py-2 rounded-md">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={authLoading || !keyInput.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[var(--accent-primary)] text-white dark:text-[#131519] font-bold text-sm hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Shield className="w-4 h-4" />
              )}
              <span>{authLoading ? 'Đang xác thực...' : 'Đăng Nhập'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── AUTHENTICATED VIEW ─────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed top-20 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl border text-sm font-medium transition-all animate-fadeIn ${
            toast.type === 'success'
              ? 'bg-[var(--bg-elevated)] border-[var(--accent-primary)] text-[var(--accent-primary)]'
              : 'bg-[var(--bg-elevated)] border-[var(--tier-s)]/50 text-[var(--tier-s)]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── System Health & 3-Second Hot-Swap Console ──────────────────── */}
      <SystemHealthPanel
        onRequireReauth={handleLogout}
        onToast={showToast}
      />

      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg p-3.5">
        <div className="flex items-center gap-3 flex-wrap flex-1 w-full">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên tướng, hệ, đội hình..."
              className="w-full pl-9 pr-3 py-2 rounded-md bg-[var(--bg-slot)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
            />
          </div>

          {/* Tier filter pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {['Tất Cả', 'SPECIAL', 'S', 'A', 'B', 'C', 'D', 'Spicy', 'Pinned'].map((pill) => (
              <button
                key={pill}
                type="button"
                onClick={() => setTierFilter(pill)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors border ${
                  tierFilter === pill
                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary)]/40'
                    : 'bg-[var(--bg-slot)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {pill === 'Pinned' ? 'Đã Ghim' : pill === 'Spicy' ? 'Bài Dị' : pill === 'SPECIAL' ? 'Special' : pill}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Refresh */}
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[var(--bg-slot)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>

          {/* Count */}
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {filteredComps.length}/{comps.length} đội hình
          </span>

          {/* Logout */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[var(--tier-s-bg)] text-[var(--tier-s)] hover:opacity-90 text-xs font-semibold border border-[var(--tier-s)]/35 transition-opacity"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* ── Error state ────────────────────────────────────────────────── */}
      {dataError && (
        <div className="flex items-center gap-2 text-sm text-[var(--tier-s)] bg-[var(--tier-s-bg)] border border-[var(--tier-s)]/35 px-4 py-3 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dataError}</span>
        </div>
      )}

      {/* ── Loading state ──────────────────────────────────────────────── */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)]" />
          <span className="ml-2 text-sm text-[var(--text-secondary)]">Đang tải dữ liệu...</span>
        </div>
      )}

      {/* ── Empty DB / Filtered State ─────────────────────────────────── */}
      {!loading && comps.length === 0 && !dataError && (
        <div className="flex flex-col items-center justify-center py-12 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg text-[var(--text-secondary)] gap-2">
          <Search className="w-8 h-8 text-[var(--text-muted)]" />
          <p className="text-sm font-medium">Chưa có đội hình nào trong cơ sở dữ liệu cho mùa hiện tại.</p>
          <p className="text-xs text-[var(--text-muted)]">Hãy chạy crawler hoặc seed dữ liệu mẫu để bắt đầu quản trị.</p>
        </div>
      )}

      {!loading && filteredComps.length === 0 && comps.length > 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-[var(--text-secondary)]">
          <Search className="w-8 h-8 mb-2" />
          <p className="text-sm">Không tìm thấy đội hình phù hợp.</p>
        </div>
      )}

      {!loading &&
        filteredComps.map((comp) => (
          <CompEditor
            key={comp.comp_signature}
            comp={comp}
            champions={champions}
            items={items}
            isEditing={editingSignature === comp.comp_signature}
            onToggleEdit={() =>
              setEditingSignature(
                editingSignature === comp.comp_signature
                  ? null
                  : comp.comp_signature
              )
            }
            onSaveSuccess={handleSaveSuccess}
            onSaveError={(msg) => showToast('error', msg)}
          />
        ))}
    </div>
  );
};
