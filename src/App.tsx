import {
  Calendar,
  Download,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Upload,
  Wrench,
  X,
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
  calculateOrderPrice,
  formatCurrencyVN,
  formatDateVN,
  getTodayISO,
  getUnitPrice,
  isOverdue,
} from './types/order';

type SortOption =
  | 'ngay_nhan_desc'
  | 'ngay_nhan_asc'
  | 'ngay_giao_asc'
  | 'ngay_giao_desc'
  | 'so_luong_desc';

type DateField = 'ngay_nhan' | 'ngay_giao';

function isMissingTableError(
  err: { code?: string; message?: string } | null
): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    Boolean(err.message?.includes('Could not find the table')) ||
    Boolean(err.message?.includes('does not exist'))
  );
}

function addDaysISO(baseISO: string, deltaDays: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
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

  const [dateField, setDateField] = useState<DateField>('ngay_nhan');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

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
      .filter(
        (c): c is string => Boolean(c) && !DEFAULT_CATEGORIES.includes(c)
      )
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

      if (dateFrom || dateTo) {
        const targetDate = order[dateField];
        if (!targetDate) return false;
        if (dateFrom && targetDate < dateFrom) return false;
        if (dateTo && targetDate > dateTo) return false;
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
  }, [
    orders,
    selectedStatus,
    selectedCategory,
    dateField,
    dateFrom,
    dateTo,
    searchQuery,
    sortBy,
  ]);

  const filteredTotalQty = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + (o.so_luong || 0), 0),
    [filteredOrders]
  );

  const filteredTotalAmount = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + calculateOrderPrice(o), 0),
    [filteredOrders]
  );

  const hasActiveFilters =
    selectedStatus !== 'all' ||
    selectedCategory !== 'all' ||
    Boolean(searchQuery) ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const applyDatePreset = (preset: 'today' | '7days' | 'month' | 'clear') => {
    const today = getTodayISO();
    if (preset === 'clear') {
      setDateFrom('');
      setDateTo('');
      return;
    }
    if (preset === 'today') {
      setDateFrom(today);
      setDateTo(today);
      return;
    }
    if (preset === '7days') {
      setDateFrom(addDaysISO(today, -6));
      setDateTo(today);
      return;
    }
    if (preset === 'month') {
      setDateFrom(`${today.slice(0, 8)}01`);
      setDateTo(today);
    }
  };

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

    const payload: Partial<OrderInput> = {
      trang_thai: newStatus,
      ...(newStatus === 'đã giao' ? { ngay_giao: getTodayISO() } : {}),
    };

    const { data, error } = await supabase
      .from(ORDERS_TABLE)
      .update(payload)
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
      'Đơn giá',
      'Giá tiền',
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
        getUnitPrice(o.phan_loai),
        calculateOrderPrice(o),
        STATUS_CONFIG[o.trang_thai].label,
        o.ghi_chu || '',
      ]
        .map(escapeCSV)
        .join(',')
    );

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
    <div className="min-h-screen bg-gradient-to-b from-slate-100/80 via-slate-50 to-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 sm:text-xl">
                Quản Lý Đơn Hàng Gia Công
              </h1>
              <p className="text-xs text-slate-500">
                Theo dõi tiến độ, ngày giao &amp; doanh thu gia công
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOrders()}
              disabled={loading}
              title="Làm mới dữ liệu"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
            >
              <Upload className="h-4 w-4" />
              <span>Nhập Excel</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredOrders.length === 0}
              title="Xuất file CSV"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50 sm:text-sm"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Xuất CSV</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreate}
              disabled={needsSetup}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50 sm:ml-0 sm:px-4 sm:text-sm"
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
            <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:p-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo phân loại, ghi chú, trạng thái..."
                    className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                  <div className="flex items-center gap-1.5">
                    <Filter className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      aria-label="Lọc theo phân loại"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none sm:w-auto"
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
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none sm:w-auto"
                  >
                    <option value="ngay_nhan_desc">Ngày nhận: Mới nhất</option>
                    <option value="ngay_nhan_asc">Ngày nhận: Cũ nhất</option>
                    <option value="ngay_giao_asc">Ngày giao: Gần nhất</option>
                    <option value="ngay_giao_desc">Ngày giao: Xa nhất</option>
                    <option value="so_luong_desc">Số lượng: Nhiều nhất</option>
                  </select>
                </div>
              </div>

              {/* Date Range Filter */}
              <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                    <Calendar className="h-4 w-4 text-indigo-500" />
                    <span>Lọc ngày:</span>
                  </div>
                  <select
                    value={dateField}
                    onChange={(e) => setDateField(e.target.value as DateField)}
                    aria-label="Chọn loại ngày để lọc"
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="ngay_nhan">Ngày nhận</option>
                    <option value="ngay_giao">Ngày giao</option>
                  </select>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      aria-label="Từ ngày"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">đến</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      aria-label="Đến ngày"
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyDatePreset('today')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Hôm nay
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDatePreset('7days')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    7 ngày qua
                  </button>
                  <button
                    type="button"
                    onClick={() => applyDatePreset('month')}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Tháng này
                  </button>
                  {(dateFrom || dateTo) && (
                    <button
                      type="button"
                      onClick={() => applyDatePreset('clear')}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-100"
                    >
                      <X className="h-3 w-3" />
                      Bỏ lọc ngày
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Result count & Total Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>
                  Hiển thị <strong className="text-slate-800">{filteredOrders.length}</strong> /{' '}
                  {orders.length} đơn hàng
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStatus('all');
                      setSelectedCategory('all');
                      setSearchQuery('');
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    Xóa tất cả bộ lọc
                  </button>
                )}
              </div>

              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/90 px-3.5 py-1.5 text-xs shadow-2xs">
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Total
                </span>
                <span className="font-medium text-slate-600">
                  SL:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {filteredTotalQty.toLocaleString('vi-VN')}
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span className="font-bold text-indigo-700 tabular-nums">
                  {formatCurrencyVN(filteredTotalAmount)}
                </span>
              </div>
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-xs">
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
