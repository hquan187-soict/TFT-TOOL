'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  verifyAdminKey,
  logoutAdmin,
  fetchCompsForAdmin,
  fetchChampionsForAdmin,
  fetchItemsForAdmin,
} from '@/app/admin/actions';
import type { MetaComp, StaticEntity } from '@/types/tft';
import { CompEditor } from './CompEditor';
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

// ─── Constants ───────────────────────────────────────────────────────────────

const LOCAL_STORAGE_KEY = 'tft_admin_authed';

interface AdminClientProps {
  initialAuthed: boolean;
}

// ─── Component ───────────────────────────────────────────────────────────────

export const AdminClient: React.FC<AdminClientProps> = ({ initialAuthed }) => {
  // Auth state: combine server cookie check with localStorage for quick rehydration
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

  // ── Sync localStorage & Auto Rehydration ───────────────────────────────────

  useEffect(() => {
    // If not authed via server cookie, check if key is stored in localStorage
    if (!initialAuthed && !isAuthed) {
      const savedKey = localStorage.getItem('tft_admin_key');
      if (savedKey) {
        setAuthLoading(true);
        verifyAdminKey(savedKey)
          .then((result) => {
            if (result.success) {
              setIsAuthed(true);
            } else {
              localStorage.removeItem('tft_admin_key');
              localStorage.removeItem(LOCAL_STORAGE_KEY);
            }
          })
          .catch(() => {})
          .finally(() => {
            setAuthLoading(false);
          });
      }
    }
  }, [initialAuthed, isAuthed]);

  // ── Login handler ──────────────────────────────────────────────────────────

  const handleLogin = useCallback(async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      const result = await verifyAdminKey(keyInput);
      if (result.success) {
        setIsAuthed(true);
        localStorage.setItem('tft_admin_key', keyInput.trim());
        localStorage.setItem(LOCAL_STORAGE_KEY, 'true');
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
    localStorage.removeItem('tft_admin_key');
    localStorage.removeItem(LOCAL_STORAGE_KEY);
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
      setToast({ type, message });
      setTimeout(() => setToast(null), 3000);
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
        <div className="w-full max-w-sm bg-[#131B2E] border border-[#1E293B] rounded-2xl p-8 shadow-xl">
          <div className="flex flex-col items-center gap-4 mb-6">
            <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Lock className="w-7 h-7 text-white" />
            </div>
            <div className="text-center">
              <h2 className="text-lg font-bold text-slate-100">
                Xác Thực Admin
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Nhập mật khẩu bí mật để truy cập bảng quản trị
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="admin-key"
                className="block text-xs font-semibold text-slate-400 uppercase mb-1.5"
              >
                Mật Khẩu Admin
              </label>
              <input
                id="admin-key"
                type="password"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleLogin();
                }}
                placeholder="••••••••••••"
                className="w-full px-3 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-colors"
                autoFocus
              />
            </div>

            {authError && (
              <div className="flex items-center gap-2 text-xs text-red-400 bg-red-900/20 border border-red-900/40 px-3 py-2 rounded-lg">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button
              onClick={handleLogin}
              disabled={authLoading || !keyInput.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-sm shadow-md shadow-amber-500/20 hover:shadow-amber-500/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
    <div className="space-y-5">
      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed top-20 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl border text-sm font-medium transition-all animate-fadeIn ${
            toast.type === 'success'
              ? 'bg-emerald-900/90 border-emerald-700 text-emerald-200'
              : 'bg-red-900/90 border-red-700 text-red-200'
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

      {/* ── Toolbar ────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#131B2E] border border-[#1E293B] rounded-xl p-4">
        <div className="flex items-center gap-3 flex-wrap flex-1 w-full">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên tướng, hệ, đội hình..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500/50 focus:border-sky-500 transition-colors"
            />
          </div>

          {/* Tier filter pills */}
          <div className="flex items-center gap-1.5">
            {['Tất Cả', 'S', 'A', 'B', 'C', 'Pinned'].map((pill) => (
              <button
                key={pill}
                onClick={() => setTierFilter(pill)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  tierFilter === pill
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                }`}
              >
                {pill === 'Pinned' ? '📌 Ghim' : pill}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Refresh */}
          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </button>

          {/* Count */}
          <span className="text-xs text-slate-500">
            {filteredComps.length}/{comps.length} đội hình
          </span>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-900/30 text-red-400 hover:bg-red-900/50 text-xs font-semibold border border-red-900/40 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* ── Error state ────────────────────────────────────────────────── */}
      {dataError && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-900/20 border border-red-900/40 px-4 py-3 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{dataError}</span>
        </div>
      )}

      {/* ── Loading state ──────────────────────────────────────────────── */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-sky-400" />
          <span className="ml-2 text-sm text-slate-400">Đang tải dữ liệu...</span>
        </div>
      )}

      {/* ── Comp List ──────────────────────────────────────────────────── */}
      {!loading && filteredComps.length === 0 && comps.length > 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-slate-500">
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
