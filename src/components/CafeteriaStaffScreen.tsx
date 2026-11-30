import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  CheckCircle2,
  ClipboardList,
  LogOut,
  Moon,
  Phone,
  Plus,
  Sun,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { UecLogo } from './UecLogo';
import { useTheme } from '../context/ThemeContext';
import { CafeteriaCategory, MenuItem } from '../data/campusData';
import {
  CATEGORY_FALLBACK_IMAGES,
  CafeteriaOrder,
  CafeteriaOrderStatus,
} from '../data/cafeteriaStaffData';

interface CafeteriaStaffScreenProps {
  menuItems: MenuItem[];
  orders: CafeteriaOrder[];
  onUpdateOrderStatus: (orderId: string, status: CafeteriaOrderStatus) => void;
  onAddMenuItem: (item: MenuItem) => void;
  onToggleItemAvailability: (itemId: string) => void;
  onDeleteMenuItem: (itemId: string) => void;
  onSignOut: () => void;
}

type StaffTab = 'orders' | 'menu';
type OrderFilter = 'All' | CafeteriaOrderStatus;

const ITEM_CATEGORIES: Exclude<CafeteriaCategory, 'All'>[] = [
  'Hot Meals',
  'Sandwiches',
  'Beverages',
  'Snacks',
];

const ORDER_FILTERS: OrderFilter[] = ['All', 'New', 'Preparing', 'Ready', 'Delivered'];

export function CafeteriaStaffScreen({
  menuItems,
  orders,
  onUpdateOrderStatus,
  onAddMenuItem,
  onToggleItemAvailability,
  onDeleteMenuItem,
  onSignOut,
}: CafeteriaStaffScreenProps) {
  const { isDark, toggleTheme } = useTheme();

  // Direct operational workspace — no intermediate Home screen
  const [activeTab, setActiveTab] = useState<StaffTab>('orders');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('All');
  const [idPhotoPreview, setIdPhotoPreview] = useState<{
    orderNumber: string;
    universityId: string;
    photo: string;
  } | null>(null);

  // Add New Item Form State
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCalories, setNewCalories] = useState('280');
  const [newCategory, setNewCategory] =
    useState<Exclude<CafeteriaCategory, 'All'>>('Hot Meals');
  const [newDescription, setNewDescription] = useState('');
  const [newImage, setNewImage] = useState<string | null>(null);
  const [newImageName, setNewImageName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSavedNotice, setFormSavedNotice] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Menu category filter
  const [menuCategoryFilter, setMenuCategoryFilter] = useState<CafeteriaCategory>('All');

  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered').length,
    [orders]
  );

  const newCount = useMemo(
    () => orders.filter((o) => o.status === 'New').length,
    [orders]
  );

  const readyCount = useMemo(
    () => orders.filter((o) => o.status === 'Ready').length,
    [orders]
  );

  const todayRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderFilter);
  }, [orders, orderFilter]);

  const filteredMenu = useMemo(() => {
    if (menuCategoryFilter === 'All') return menuItems;
    return menuItems.filter((item) => item.category === menuCategoryFilter);
  }, [menuItems, menuCategoryFilter]);

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewImage(reader.result);
        setNewImageName(file.name);
        setFormError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newName.trim();
    const parsedPrice = Number(newPrice);
    const parsedCalories = Math.max(0, Number(newCalories) || 0);

    if (!cleanedName) {
      setFormError('Please enter an item name.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFormError('Please enter a valid price in EGP.');
      return;
    }

    const created: MenuItem = {
      id: `caf-custom-${Date.now()}`,
      name: cleanedName,
      price: Math.round(parsedPrice),
      calories: Math.round(parsedCalories),
      category: newCategory,
      description:
        newDescription.trim() ||
        `Freshly prepared ${newCategory.toLowerCase()} item available at Main Cafeteria.`,
      image: newImage || CATEGORY_FALLBACK_IMAGES[newCategory],
      available: true,
    };

    onAddMenuItem(created);
    setNewName('');
    setNewPrice('');
    setNewCalories('280');
    setNewDescription('');
    setNewImage(null);
    setNewImageName('');
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
    setFormError(null);
    setFormSavedNotice(`Added "${created.name}" (${created.price} EGP) to Cafeteria menu.`);
  };

  const getNextStatusAction = (
    status: CafeteriaOrderStatus
  ): { next: CafeteriaOrderStatus; label: string } | null => {
    if (status === 'New') return { next: 'Preparing', label: 'Start Preparing' };
    if (status === 'Preparing') return { next: 'Ready', label: 'Mark Ready for Pickup' };
    if (status === 'Ready') return { next: 'Delivered', label: 'Confirm Picked Up & Paid' };
    return null;
  };

  const getStatusStyle = (status: CafeteriaOrderStatus) => {
    if (status === 'New') {
      return {
        backgroundColor: 'var(--status-pending-bg)',
        color: 'var(--status-pending-text)',
        border: '1px solid var(--border-color)',
      };
    }
    if (status === 'Preparing') {
      return {
        backgroundColor: 'var(--bg-subcard)',
        color: 'var(--text-accent)',
        border: '1px solid var(--border-color)',
      };
    }
    if (status === 'Ready') {
      return {
        backgroundColor: 'var(--status-bg)',
        color: 'var(--status-text)',
        border: '1px solid var(--status-border)',
      };
    }
    return {
      backgroundColor: 'var(--bg-subcard)',
      color: 'var(--text-secondary)',
      border: '1px solid var(--border-color)',
    };
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-10 select-none transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Compact Direct Header */}
      <header
        className="px-4 pt-3.5 pb-3 flex items-center justify-between gap-3 text-white"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(16, 22, 66, 0.98) 0%, rgba(22, 28, 78, 0.90) 100%)'
            : 'linear-gradient(180deg, #1D1E44 0%, #2C2454 100%)',
          borderBottom: isDark
            ? '1px solid rgba(245, 226, 172, 0.16)'
            : '1px solid rgba(255, 255, 255, 0.12)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <UecLogo size="sm" />
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[16px] text-[#F5E2AC] leading-tight truncate">
              Main Cafeteria
            </h1>
            <p className="text-[10.5px] font-sans text-white/80 truncate">
              Counter A · Orders &amp; Menu
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-[#F5E2AC] flex items-center justify-center transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
          </button>

          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out to login"
            className="min-w-[44px] min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-[11.5px] font-sans font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Primary Two-Section Switcher ("حاجتين": Orders vs Add/Menu) */}
      <div className="px-4 pt-3.5 pb-3">
        <div
          role="tablist"
          aria-label="Cafeteria workspace sections"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-[15px]"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-card)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'orders'}
            onClick={() => setActiveTab('orders')}
            className="min-h-[44px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12.5px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap"
            style={
              activeTab === 'orders'
                ? {
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                    boxShadow: 'var(--shadow-card)',
                  }
                : {
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <ClipboardList className="w-4 h-4 shrink-0" />
            <span>Orders ({activeOrdersCount})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'menu'}
            onClick={() => setActiveTab('menu')}
            className="min-h-[44px] rounded-[11px] px-3 flex items-center justify-center gap-2 text-[12.5px] font-sans font-bold transition-all cursor-pointer whitespace-nowrap"
            style={
              activeTab === 'menu'
                ? {
                    backgroundColor: 'var(--pill-active-bg)',
                    color: 'var(--pill-active-text)',
                    boxShadow: 'var(--shadow-card)',
                  }
                : {
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                  }
            }
          >
            <UtensilsCrossed className="w-4 h-4 shrink-0" />
            <span>Menu &amp; Add ({menuItems.length})</span>
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: INCOMING ORDERS */}
        {activeTab === 'orders' && (
          <motion.div
            key="staff-orders"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="px-4 space-y-3.5"
          >
            {/* Compact Live Summary Strip */}
            <div
              className="rounded-[16px] px-3.5 py-2.5 grid grid-cols-3 gap-2 text-center"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div>
                <p className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)]">
                  New
                </p>
                <p className="text-[16px] font-sans font-extrabold text-[var(--text-accent)] tabular-nums">
                  {newCount}
                </p>
              </div>
              <div style={{ borderLeft: '1px solid var(--border-color)', borderRight: '1px solid var(--border-color)' }}>
                <p className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)]">
                  Ready
                </p>
                <p className="text-[16px] font-sans font-extrabold text-[var(--status-text)] tabular-nums">
                  {readyCount}
                </p>
              </div>
              <div>
                <p className="text-[10.5px] font-sans font-semibold text-[var(--text-secondary)]">
                  Today Total
                </p>
                <p className="text-[15px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums">
                  {todayRevenue} EGP
                </p>
              </div>
            </div>

            {/* Order Status Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {ORDER_FILTERS.map((status) => {
                const active = orderFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                          }
                        : {
                            backgroundColor: 'var(--pill-inactive-bg)',
                            border: '1px solid var(--pill-inactive-border)',
                            color: 'var(--pill-inactive-text)',
                          }
                    }
                  >
                    {status}
                  </button>
                );
              })}
            </div>

            {/* Orders List */}
            {filteredOrders.length === 0 ? (
              <div
                className="rounded-[18px] p-6 text-center space-y-1.5"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <CheckCircle2 className="w-8 h-8 text-[var(--status-text)] mx-auto" />
                <p className="text-[14.5px] font-sans font-bold text-[var(--text-primary)]">
                  No {orderFilter === 'All' ? '' : orderFilter.toLowerCase()} orders
                </p>
                <p className="text-[12px] font-sans text-[var(--text-secondary)]">
                  New student cafeteria orders will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order, idx) => {
                  const action = getNextStatusAction(order.status);
                  const isAccent = isDark && idx % 2 === 1;
                  return (
                    <article
                      key={order.id}
                      className="rounded-[18px] p-4 space-y-3"
                      style={{
                        backgroundColor: isAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                        border: isAccent
                          ? '1px solid var(--border-accent-card)'
                          : '1px solid var(--border-color)',
                        boxShadow: 'var(--shadow-card)',
                      }}
                    >
                      {/* Top row: Order #, student & status */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h2 className="text-[15.5px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums">
                              #{order.orderNumber}
                            </h2>
                            <span className="text-[11px] font-sans text-[var(--text-secondary)]">
                              · {order.placedAt}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[12.5px] font-sans font-bold text-[var(--text-accent)] truncate">
                            {order.studentName} · ID {order.universityId}
                          </p>
                          <p className="mt-0.5 text-[11.5px] font-sans text-[var(--text-secondary)] flex items-center gap-1.5 tabular-nums">
                            <Phone className="w-3.5 h-3.5 text-[var(--text-accent)] shrink-0" />
                            <span>{order.phoneNumber}</span>
                          </p>
                        </div>

                        <span
                          className="px-2.5 py-1 rounded-full text-[11px] font-sans font-bold shrink-0"
                          style={getStatusStyle(order.status)}
                        >
                          {order.status}
                        </span>
                      </div>

                      {/* Ordered Items */}
                      <div
                        className="rounded-[13px] p-3 space-y-1.5"
                        style={{
                          backgroundColor: 'var(--bg-subcard)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        {order.items.map((entry) => (
                          <div
                            key={`${order.id}-${entry.item.id}`}
                            className="flex items-center justify-between gap-2 text-[12.5px] font-sans"
                          >
                            <span className="text-[var(--text-primary)] font-semibold truncate">
                              <span className="tabular-nums font-bold text-[var(--text-accent)]">
                                {entry.qty}x
                              </span>{' '}
                              {entry.item.name}
                            </span>
                            <span className="text-[var(--text-primary)] font-bold tabular-nums shrink-0">
                              {(entry.item.price * entry.qty).toFixed(0)} EGP
                            </span>
                          </div>
                        ))}

                        {order.note && (
                          <p
                            className="pt-1.5 text-[11.5px] font-sans text-[var(--text-secondary)]"
                            style={{ borderTop: '1px solid var(--border-color)' }}
                          >
                            Note: {order.note}
                          </p>
                        )}
                      </div>

                      {/* Footer: Total + ID Card Preview (if uploaded) + Status CTA */}
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="min-w-0">
                          <span className="block text-[10px] font-sans font-semibold text-[var(--text-secondary)]">
                            Pay on Pickup
                          </span>
                          <span className="text-[16px] font-sans font-extrabold text-[var(--text-primary)] tabular-nums">
                            {order.total.toFixed(0)} EGP
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {order.idCardPhoto && (
                            <button
                              type="button"
                              onClick={() =>
                                setIdPhotoPreview({
                                  orderNumber: order.orderNumber,
                                  universityId: order.universityId,
                                  photo: order.idCardPhoto!,
                                })
                              }
                              className="min-h-[40px] px-3 rounded-[10px] text-[11.5px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                              style={{
                                backgroundColor: 'var(--btn-secondary-bg)',
                                color: 'var(--btn-secondary-text)',
                              }}
                            >
                              ID Card
                            </button>
                          )}

                          {action ? (
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(order.id, action.next)}
                              className="min-h-[40px] px-3.5 rounded-[10px] text-[12px] font-sans font-bold cursor-pointer whitespace-nowrap active:scale-[0.98] transition-transform"
                              style={{
                                backgroundColor: 'var(--btn-primary-bg)',
                                color: 'var(--btn-primary-text)',
                              }}
                            >
                              {action.label}
                            </button>
                          ) : (
                            <span className="text-[11.5px] font-sans font-bold text-[var(--status-text)] inline-flex items-center gap-1">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Picked Up</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* TAB 2: ADD NEW MENU ITEM & MANAGE MENU */}
        {activeTab === 'menu' && (
          <motion.div
            key="staff-menu"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="px-4 space-y-4"
          >
            {/* Add New Item Form */}
            <form
              onSubmit={handleCreateItem}
              className="rounded-[20px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif font-bold text-[17px] text-[var(--text-primary)]">
                  Add New Cafeteria Item
                </h2>
                <span className="text-[11px] font-sans font-semibold text-[var(--text-accent)]">
                  Live in Student Menu
                </span>
              </div>

              {formSavedNotice && (
                <div
                  role="status"
                  className="rounded-[11px] px-3 py-2 text-[11.5px] font-sans font-semibold flex items-center gap-2"
                  style={{
                    backgroundColor: 'var(--status-bg)',
                    border: '1px solid var(--status-border)',
                    color: 'var(--status-text)',
                  }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{formSavedNotice}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="caf-new-name"
                  className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Item Name
                </label>
                <input
                  id="caf-new-name"
                  type="text"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    setFormError(null);
                    setFormSavedNotice(null);
                  }}
                  placeholder="e.g., Chicken Shawarma Sandwich"
                  className="w-full h-[42px] px-3 rounded-[10px] text-[13px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="caf-new-price"
                    className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    Price (EGP)
                  </label>
                  <input
                    id="caf-new-price"
                    type="number"
                    min={1}
                    value={newPrice}
                    onChange={(e) => {
                      setNewPrice(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="e.g., 75"
                    className="w-full h-[42px] px-3 rounded-[10px] text-[13px] font-sans tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="caf-new-cal"
                    className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                  >
                    Calories (kcal)
                  </label>
                  <input
                    id="caf-new-cal"
                    type="number"
                    min={0}
                    value={newCalories}
                    onChange={(e) => setNewCalories(e.target.value)}
                    placeholder="280"
                    className="w-full h-[42px] px-3 rounded-[10px] text-[13px] font-sans tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                    style={{
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              </div>

              <div>
                <span className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1.5">
                  Category
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {ITEM_CATEGORIES.map((cat) => {
                    const selected = newCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setNewCategory(cat)}
                        className="min-h-[34px] px-3 py-1 rounded-full text-[11px] font-sans font-semibold cursor-pointer whitespace-nowrap"
                        style={
                          selected
                            ? {
                                backgroundColor: 'var(--pill-active-bg)',
                                color: 'var(--pill-active-text)',
                              }
                            : {
                                backgroundColor: 'var(--pill-inactive-bg)',
                                border: '1px solid var(--pill-inactive-border)',
                                color: 'var(--pill-inactive-text)',
                              }
                        }
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="caf-new-desc"
                  className="block text-[11px] font-sans font-semibold text-[var(--text-secondary)] mb-1"
                >
                  Description (Optional)
                </label>
                <input
                  id="caf-new-desc"
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Short description for students..."
                  className="w-full h-[40px] px-3 rounded-[10px] text-[12.5px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <input
                  ref={imageInputRef}
                  id="caf-new-photo-input"
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="sr-only"
                />
                <label
                  htmlFor="caf-new-photo-input"
                  className="w-full min-h-[48px] rounded-[11px] border border-dashed px-3 py-2 flex items-center justify-center gap-2 text-[12px] font-sans font-semibold text-[var(--text-primary)] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    borderColor: 'var(--pill-inactive-border)',
                  }}
                >
                  <Camera className="w-4 h-4 text-[var(--text-accent)] shrink-0" />
                  <span className="truncate">
                    {newImageName
                      ? `Selected photo: ${newImageName}`
                      : 'Upload Item Photo (Optional)'}
                  </span>
                </label>
              </div>

              {formError && (
                <p role="alert" className="text-[11.5px] font-sans font-semibold text-[var(--status-danger-text)]">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full h-[44px] rounded-[12px] text-[13px] font-sans font-bold flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 active:scale-[0.985] transition-all"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-text)',
                }}
              >
                <Plus className="w-4 h-4" strokeWidth={2.4} />
                <span>Add Item to Menu</span>
              </button>
            </form>

            {/* Current Menu List & Availability Toggle */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif font-bold text-[16px] text-[var(--text-primary)]">
                  Menu Items ({filteredMenu.length})
                </h2>
                <select
                  aria-label="Filter menu items by category"
                  value={menuCategoryFilter}
                  onChange={(e) => setMenuCategoryFilter(e.target.value as CafeteriaCategory)}
                  className="h-[34px] px-2.5 rounded-lg text-[11.5px] font-sans font-semibold focus:outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <option value="All">All Categories</option>
                  {ITEM_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {filteredMenu.map((item, idx) => {
                const isAvailable = item.available !== false;
                const useAccent = isDark && idx % 2 === 1;
                return (
                  <div
                    key={item.id}
                    className="rounded-[16px] p-3 flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: useAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                      border: useAccent
                        ? '1px solid var(--border-accent-card)'
                        : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className={`w-[52px] h-[52px] rounded-[11px] object-cover shrink-0 ${
                        isAvailable ? '' : 'opacity-45 grayscale'
                      }`}
                      style={{ border: '1px solid var(--border-color)' }}
                    />

                    <div className="min-w-0 flex-1">
                      <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                        {item.name}
                      </h3>
                      <p className="text-[11px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                        {item.price.toFixed(0)} EGP · {item.category}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleItemAvailability(item.id)}
                        className="min-h-[36px] px-2.5 rounded-full text-[10.5px] font-sans font-bold cursor-pointer whitespace-nowrap"
                        style={
                          isAvailable
                            ? {
                                backgroundColor: 'var(--status-bg)',
                                border: '1px solid var(--status-border)',
                                color: 'var(--status-text)',
                              }
                            : {
                                backgroundColor: 'var(--status-danger-bg)',
                                border: '1px solid var(--status-danger-border)',
                                color: 'var(--status-danger-text)',
                              }
                        }
                      >
                        {isAvailable ? 'Available' : 'Sold Out'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteMenuItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--status-danger-text)] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: STUDENT ID PHOTO VERIFICATION */}
      <AnimatePresence>
        {idPhotoPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIdPhotoPreview(null)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-5"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[380px] rounded-[22px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card-solid)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-sans font-bold text-[var(--text-accent)]">
                    Order #{idPhotoPreview.orderNumber}
                  </p>
                  <h3 className="font-serif font-bold text-[17px] text-[var(--text-primary)]">
                    Student ID {idPhotoPreview.universityId}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIdPhotoPreview(null)}
                  aria-label="Close ID card photo"
                  className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <img
                src={idPhotoPreview.photo}
                alt={`Student ID card for ${idPhotoPreview.universityId}`}
                referrerPolicy="no-referrer"
                className="w-full max-h-[260px] rounded-[12px] object-cover"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
