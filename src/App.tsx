import {
  Download,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Upload,
  Wrench,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ImportModal } from './components/ImportModal';
import { OrderFormModal } from './components/OrderFormModal';
import { OrdersTable } from './components/OrdersTable';
import { SetupGuide } from './components/SetupGuide';
import { StatusStats } from './components/StatusStats';
import { ORDERS_TABLE, supabase } from './lib/supabase';
import {
  DEFAULT_CATEGORIES,
  type Order,
  type OrderInput,
  type OrderStatus,
  STATUS_CONFIG,
  formatDateVN,
  isOverdue,
} from './types/order';

type SortOption =
  | 'ngay_nhan_desc'
  | 'ngay_nhan_asc'
  | 'ngay_giao_asc'
  | 'ngay_giao_desc'
  | 'so_luong_desc';

function isMissingTableError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    Boolean(err.message?.includes('Could not find the table')) ||
    Boolean(err.message?.includes('does not exist'))
  );
}

export function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<
    OrderStatus | 'all' | 'overdue'
  >('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('ngay_nhan_desc');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .select('*')
      .order('ngay_nhan', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissingTableError(error)) {
        setNeedsSetup(true);
      } else {
        setErrorMessage(`Lỗi tải dữ liệu: ${error.message}`);
      }
      setLoading(false);
      return;
    }

    setNeedsSetup(false);
    setOrders((data as Order[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  const existingCategories = useMemo(() => {
    const custom = orders
      .map((o) => o.phan_loai)
      .filter((c): c is string => Boolean(c) && !DEFAULT_CATEGORIES.includes(c))
      .sort((a, b) => a.localeCompare(b, 'vi'));
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...custom]));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = orders.filter((order) => {
      if (selectedStatus === 'overdue') {
        if (!isOverdue(order)) return false;
      } else if (selectedStatus !== 'all') {
        if (order.trang_thai !== selectedStatus) return false;
      }

      if (selectedCategory !== 'all' && order.phan_loai !== selectedCategory) {
        return false;
      }

      if (q) {
        const matchCategory = order.phan_loai.toLowerCase().includes(q);
        const matchNotes = (order.ghi_chu || '').toLowerCase().includes(q);
        const matchStatus = STATUS_CONFIG[order.trang_thai].label
          .toLowerCase()
          .includes(q);
        if (!matchCategory && !matchNotes && !matchStatus) return false;
      }

      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'ngay_nhan_asc':
          return a.ngay_nhan.localeCompare(b.ngay_nhan);
        case 'ngay_nhan_desc':
          return b.ngay_nhan.localeCompare(a.ngay_nhan);
        case 'ngay_giao_asc':
          return (a.ngay_giao || '9999-12-31').localeCompare(
            b.ngay_giao || '9999-12-31'
          );
        case 'ngay_giao_desc':
          return (b.ngay_giao || '0000-01-01').localeCompare(
            a.ngay_giao || '0000-01-01'
          );
        case 'so_luong_desc':
          return b.so_luong - a.so_luong;
      }
    });
  }, [orders, selectedStatus, selectedCategory, searchQuery, sortBy]);

  const handleOpenCreate = () => {
    setEditingOrder(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (order: Order) => {
    setEditingOrder(order);
    setIsModalOpen(true);
  };

  const handleSaveOrder = async (input: OrderInput) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    if (editingOrder) {
      const { data, error } = await supabase
        .from(ORDERS_TABLE)
        .update(input)
        .eq('id', editingOrder.id)
        .select()
        .single();

      if (error) {
        setErrorMessage(`Không thể cập nhật đơn hàng: ${error.message}`);
        setIsSubmitting(false);
        return;
      }

      setOrders((prev) =>
        prev.map((item) =>
          item.id === editingOrder.id ? (data as Order) : item
        )
      );
    } else {
      const { data, error } = await supabase
        .from(ORDERS_TABLE)
        .insert(input)
        .select()
        .single();

      if (error) {
        setErrorMessage(`Không thể thêm đơn hàng: ${error.message}`);
        setIsSubmitting(false);
        return;
      }

      setOrders((prev) => [data as Order, ...prev]);
    }

    setIsSubmitting(false);
    setIsModalOpen(false);
    setEditingOrder(null);
  };

  const handleQuickStatusChange = async (
    order: Order,
    newStatus: OrderStatus
  ) => {
    if (order.trang_thai === newStatus) return;
    setUpdatingId(order.id);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .update({ trang_thai: newStatus })
      .eq('id', order.id)
      .select()
      .single();

    if (error) {
      setErrorMessage(`Không thể đổi trạng thái: ${error.message}`);
      setUpdatingId(null);
      return;
    }

    setOrders((prev) =>
      prev.map((item) => (item.id === order.id ? (data as Order) : item))
    );
    setUpdatingId(null);
  };

  const handleDeleteOrder = async (order: Order) => {
    const confirmed = window.confirm(
      `Bạn có chắc muốn xóa đơn "${order.phan_loai}" (SL: ${order.so_luong}, nhận ngày ${formatDateVN(order.ngay_nhan)})?`
    );
    if (!confirmed) return;

    setErrorMessage(null);
    const { error } = await supabase
      .from(ORDERS_TABLE)
      .delete()
      .eq('id', order.id);

    if (error) {
      setErrorMessage(`Không thể xóa đơn hàng: ${error.message}`);
      return;
    }

    setOrders((prev) => prev.filter((item) => item.id !== order.id));
  };

  const handleExportCSV = () => {
    const headers = [
      'Ngày nhận',
      'Ngày giao',
      'Phân loại',
      'Số lượng',
      'Trạng thái',
      'Ghi chú',
    ];
    const escapeCSV = (val: string | number | null) => {
      const s = String(val ?? '');
      if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const rows = filteredOrders.map((o) =>
      [
        formatDateVN(o.ngay_nhan),
        formatDateVN(o.ngay_giao),
        o.phan_loai,
        o.so_luong,
        STATUS_CONFIG[o.trang_thai].label,
        o.ghi_chu || '',
      ]
        .map(escapeCSV)
        .join(',')
    );

    // UTF-8 BOM để Excel hiển thị tiếng Việt chuẩn
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `don-hang-gia-cong-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                Quản Lý Đơn Hàng Gia Công
              </h1>
              <p className="text-xs text-slate-500">
                Theo dõi tiến độ, ngày giao &amp; phân loại đơn hàng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOrders()}
              disabled={loading}
              title="Làm mới dữ liệu"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>

            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              disabled={needsSetup}
              title="Nhập dữ liệu cũ từ file Excel (.xlsx)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Nhập Excel</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredOrders.length === 0}
              title="Xuất file CSV"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Xuất CSV</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreate}
              disabled={needsSetup}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Thêm đơn hàng
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {errorMessage}
          </div>
        )}

        {needsSetup ? (
          <SetupGuide onRetry={() => void fetchOrders()} />
        ) : (
          <>
            <StatusStats
              orders={orders}
              selectedStatus={selectedStatus}
              onSelectStatus={setSelectedStatus}
            />

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo phân loại, ghi chú, trạng thái..."
                  className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Filter className="h-4 w-4 text-slate-400" />
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    aria-label="Lọc theo phân loại"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="all">Tất cả phân loại</option>
                    {existingCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sắp xếp"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="ngay_nhan_desc">Ngày nhận: Mới nhất</option>
                  <option value="ngay_nhan_asc">Ngày nhận: Cũ nhất</option>
                  <option value="ngay_giao_asc">Ngày giao: Gần nhất</option>
                  <option value="ngay_giao_desc">Ngày giao: Xa nhất</option>
                  <option value="so_luong_desc">Số lượng: Nhiều nhất</option>
                </select>
              </div>
            </div>

            {/* Result count */}
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                Hiển thị <strong>{filteredOrders.length}</strong> /{' '}
                {orders.length} đơn hàng
              </span>
              {(selectedStatus !== 'all' ||
                selectedCategory !== 'all' ||
                searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatus('all');
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="font-medium text-indigo-600 hover:underline"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>

            {loading ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                Đang tải danh sách đơn hàng...
              </div>
            ) : (
              <OrdersTable
                orders={filteredOrders}
                updatingId={updatingId}
                onEdit={handleOpenEdit}
                onDelete={(o) => void handleDeleteOrder(o)}
                onStatusChange={(o, st) => void handleQuickStatusChange(o, st)}
              />
            )}
          </>
        )}
      </main>

      <OrderFormModal
        isOpen={isModalOpen}
        editingOrder={editingOrder}
        existingCategories={existingCategories}
        isSubmitting={isSubmitting}
        onClose={() => {
          setIsModalOpen(false);
          setEditingOrder(null);
        }}
        onSubmit={handleSaveOrder}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        isImporting={isImporting}
        onClose={() => setIsImportModalOpen(false)}
        onImport={async (rows) => {
          setIsImporting(true);
          setErrorMessage(null);

          const { data, error } = await supabase
            .from(ORDERS_TABLE)
            .insert(rows)
            .select();

          if (error) {
            setErrorMessage(`Không thể nhập dữ liệu: ${error.message}`);
            setIsImporting(false);
            return;
          }

          setOrders((prev) => [...((data as Order[]) || []), ...prev]);
          setIsImporting(false);
          setIsImportModalOpen(false);
        }}
      />
    </div>
  );
}

export default App;
