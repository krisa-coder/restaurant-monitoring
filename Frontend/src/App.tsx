import { useState, useEffect } from 'react';
import { api } from './api';
import { Package, Flame, ChefHat, ShoppingCart, Truck, Settings, AlertCircle, Trash2, History } from 'lucide-react';

type Tab = 'warehouse' | 'hot' | 'dishes' | 'order' | 'supply' | 'settings';

export default function App() {
  const [tab, setTab] = useState<Tab>('warehouse');

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'warehouse', label: 'Склад', icon: Package },
    { id: 'hot', label: 'Горячее', icon: Flame },
    { id: 'dishes', label: 'Блюда', icon: ChefHat },
    { id: 'order', label: 'Заказ', icon: ShoppingCart },
    { id: 'supply', label: 'Поставка', icon: Truck },
    { id: 'settings', label: 'Настройки', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Restaurant Monitor</h1>
              <p className="text-xs text-gray-500">Контроль остатков и сроков годности</p>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 flex gap-1 overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-6">
        {tab === 'warehouse' && <WarehouseTab />}
        {tab === 'hot' && <HotTab />}
        {tab === 'dishes' && <DishesTab />}
        {tab === 'order' && <OrderTab />}
        {tab === 'supply' && <SupplyTab />}
        {tab === 'settings' && <SettingsTab />}
      </main>
    </div>
  );
}

// ===== ВКЛАДКА: СКЛАД =====
function WarehouseTab() {
  const [summary, setSummary] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getInventorySummary(), api.getInventoryBatches()])
      .then(([s, b]) => { setSummary(s); setBatches(b); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-gray-500 p-8">Загрузка...</div>;

  const getStatusColor = (days: number) => {
    if (days < 0) return 'bg-red-100 text-red-800';
    if (days <= 3) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Складские остатки</h2>
        <p className="text-sm text-gray-500 mt-1">Общая сводка по продуктам</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {summary.map((s) => (
          <div key={s.productId} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{s.productName}</h3>
                <p className="text-3xl font-bold text-indigo-600 mt-2">{s.totalQuantity}</p>
                <p className="text-xs text-gray-500 mt-1">единиц на складе</p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(s.daysToExpiration)}`}>
                {s.daysToExpiration < 0 ? 'Просрочено' : `${s.daysToExpiration} дн.`}
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
              Ближайший срок: {new Date(s.earliestExpiration).toLocaleDateString('ru-RU')}
            </div>
          </div>
        ))}
        {summary.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-400">
            На складе пока пусто. Создайте поставку во вкладке "Поставка".
          </div>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-3">Детализация по партиям</h3>
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Продукт</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Количество</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Срок годности</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Осталось</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Статус</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {batches.map((b) => (
                <tr key={b.batchId} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{b.productName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{b.quantity}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{new Date(b.expirationDate).toLocaleDateString('ru-RU')}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{b.daysLeft} дн.</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(b.daysLeft)}`}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
              {batches.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Нет активных партий</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ===== ВКЛАДКА: ГОРЯЧИЕ ПРЕДЛОЖЕНИЯ =====
function HotTab() {
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getHotOffers()
      .then(setOffers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-gray-500 p-8">Загрузка...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Flame className="w-6 h-6 text-orange-500" />
          Горячие предложения
        </h2>
        <p className="text-sm text-gray-500 mt-1">Блюда, которые рекомендуется готовить в первую очередь</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {offers.map((o, idx) => {
          const urgency = o.daysLeft <= 0 ? 'urgent' : o.daysLeft <= 2 ? 'warning' : 'normal';
          const colors = {
            urgent: 'border-red-500 bg-red-50',
            warning: 'border-yellow-500 bg-yellow-50',
            normal: 'border-gray-200 bg-white',
          };
          return (
            <div key={o.dishId} className={`rounded-xl border-2 p-5 ${colors[urgency as keyof typeof colors]}`}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl font-bold text-gray-900">#{idx + 1}</span>
                    <h3 className="text-lg font-semibold text-gray-900">{o.dishName}</h3>
                  </div>
                  <p className="text-sm text-gray-700 mt-2">{o.reason}</p>
                </div>
                <div className="text-right">
                  <div className={`text-2xl font-bold ${urgency === 'urgent' ? 'text-red-600' : urgency === 'warning' ? 'text-yellow-600' : 'text-gray-600'}`}>
                    {o.daysLeft}
                  </div>
                  <div className="text-xs text-gray-500">дн. осталось</div>
                </div>
              </div>
            </div>
          );
        })}
        {offers.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-400">
            Сейчас нет срочных предложений. Все ингредиенты в норме.
          </div>
        )}
      </div>
    </div>
  );
}

// ===== ВКЛАДКА: БЛЮДА =====
function DishesTab() {
  const [dishes, setDishes] = useState<any[]>([]);
  const [stopList, setStopList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getDishes(), api.getStopList()])
      .then(([d, s]) => { setDishes(d); setStopList(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-gray-500 p-8">Загрузка...</div>;

  const stopIds = new Set(stopList.map((s: any) => s.dishId));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Меню</h2>
        <p className="text-sm text-gray-500 mt-1">Доступные блюда и стоп-лист</p>
      </div>

      {stopList.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <h3 className="font-semibold text-red-900">Стоп-лист ({stopList.length})</h3>
          </div>
          <div className="space-y-2">
            {stopList.map((s: any) => (
              <div key={s.dishId} className="bg-white rounded-lg p-3 border border-red-100">
                <div className="font-medium text-gray-900">{s.dishName}</div>
                <div className="text-sm text-red-700 mt-1">
                  {s.missingIngredients && s.missingIngredients.length > 0
                    ? `Не хватает: ${s.missingIngredients.map((m: any) => `${m.productName} (нужно ${m.required}, есть ${m.available})`).join(', ')}`
                    : (s.reason || 'Блюдо недоступно')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dishes.map((d: any) => {
          const inStop = stopIds.has(d.id);
          return (
            <div key={d.id} className={`rounded-xl border p-5 ${inStop ? 'border-red-300 bg-red-50 opacity-60' : 'border-gray-200 bg-white'}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">{d.name}</h3>
                {inStop && <span className="px-2 py-1 bg-red-600 text-white text-xs rounded-full">В стопе</span>}
              </div>
              <div className="mt-3 space-y-1">
                {d.ingredients?.length > 0 ? (
                  d.ingredients.map((ing: any) => (
                    <div key={ing.productId} className="text-sm text-gray-600 flex justify-between">
                      <span>{ing.productName}</span>
                      <span className="font-medium">{ing.requiredQuantity}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-red-500 italic">Нет ингредиентов в составе</div>
                )}
              </div>
            </div>
          );
        })}
        {dishes.length === 0 && (
          <div className="col-span-full text-center py-12 text-gray-400">
            Блюда не созданы. Добавьте их во вкладке "Настройки".
          </div>
        )}
      </div>
    </div>
  );
}

// ===== ВКЛАДКА: ЗАКАЗ =====
function OrderTab() {
  const [dishes, setDishes] = useState<any[]>([]);
  const [stopList, setStopList] = useState<any[]>([]);
  const [items, setItems] = useState<{ dishId: number; quantity: number; name: string }[]>([]);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    Promise.all([api.getDishes(), api.getStopList()])
      .then(([d, s]) => { setDishes(d); setStopList(s); })
      .catch(console.error);
  }, []);

  const stopIds = new Set(stopList.map((s: any) => s.dishId));

  const addDish = (dishId: number) => {
    if (stopIds.has(dishId)) return;
    const dish = dishes.find((d: any) => d.id === dishId);
    if (!dish) return;
    setItems([...items, { dishId, quantity: 1, name: dish.name }]);
  };

  const updateQty = (idx: number, qty: number) => {
    const next = [...items];
    next[idx].quantity = Math.max(1, qty);
    setItems(next);
  };

  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));

  const submit = async () => {
    setMessage(null);
    try {
      const payload = { items: items.map(i => ({ dishId: i.dishId, quantity: i.quantity })) };
      await api.createOrder(payload);
      setMessage({ type: 'success', text: 'Заказ успешно оформлен!' });
      setItems([]);
      api.getStopList().then(setStopList).catch(console.error);
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Новый заказ</h2>
        <p className="text-sm text-gray-500 mt-1">Выберите блюда и укажите количество</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-3">Добавить блюдо</h3>
          <div className="space-y-2">
            {dishes.map((d: any) => {
              const inStop = stopIds.has(d.id);
              return (
                <button
                  key={d.id}
                  onClick={() => addDish(d.id)}
                  disabled={inStop}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors ${
                    inStop
                      ? 'border-red-200 bg-red-50 text-gray-400 cursor-not-allowed'
                      : 'border-gray-200 hover:border-indigo-500 hover:bg-indigo-50'
                  }`}
                >
                  <span className="font-medium">{d.name}</span>
                  {inStop && <span className="ml-2 text-xs text-red-600">(в стоп-листе)</span>}
                </button>
              );
            })}
            {dishes.length === 0 && <p className="text-sm text-gray-400">Сначала создайте блюда во вкладке "Настройки"</p>}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-3">Состав заказа</h3>
          {items.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">Добавьте блюда слева</p>
          ) : (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <span className="flex-1 font-medium text-gray-900">{item.name}</span>
                  <input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) => updateQty(idx, parseInt(e.target.value) || 1)}
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-center"
                  />
                  <button onClick={() => removeItem(idx)} className="text-red-600 hover:text-red-800 text-sm">Удалить</button>
                </div>
              ))}
              <button
                onClick={submit}
                className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-lg transition-colors"
              >
                Оформить заказ
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===== ВКЛАДКА: ПОСТАВКА (с историей и удалением) =====
function SupplyTab() {
  const [products, setProducts] = useState<any[]>([]);
  const [items, setItems] = useState<{ productId: number; quantity: number; shelfLifeDays: number }[]>([]);
  const [supplyNumber, setSupplyNumber] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [history, setHistory] = useState<any[]>([]);

  const reloadHistory = () => api.getSupplyHistory().then(setHistory).catch(console.error);

  useEffect(() => {
    api.getProducts().then(setProducts).catch(console.error);
    reloadHistory();
  }, []);

  const addItem = () => setItems([...items, { productId: products[0]?.id || 0, quantity: 10, shelfLifeDays: 5 }]);
  const updateItem = (idx: number, field: string, value: any) => {
    const next = [...items];
    (next[idx] as any)[field] = value;
    setItems(next);
  };
  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));

  const submit = async () => {
    setMessage(null);
    if (!supplyNumber.trim()) return setMessage({ type: 'error', text: 'Укажите номер поставки' });
    if (items.length === 0) return setMessage({ type: 'error', text: 'Добавьте хотя бы один продукт' });
    try {
      await api.createSupply({ supplyNumber, items });
      setMessage({ type: 'success', text: `Поставка "${supplyNumber}" создана!` });
      setSupplyNumber('');
      setItems([]);
      reloadHistory();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  const deleteSupply = async (id: number, number: string, units: number) => {
    const warn = units > 0
      ? `В поставке "${number}" ещё ${units} единиц на складе. Удаление уберёт их из учёта. Продолжить?`
      : `Удалить поставку "${number}"?`;
    if (!confirm(warn)) return;
    try {
      await api.deleteSupply(id);
      setMessage({ type: 'success', text: `Поставка "${number}" удалена` });
      reloadHistory();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'ACTIVE') return 'bg-green-100 text-green-800';
    if (status === 'EXPIRED') return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Новая поставка</h2>
        <p className="text-sm text-gray-500 mt-1">Зарегистрируйте поступление продуктов</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Номер поставки</label>
          <input
            value={supplyNumber}
            onChange={(e) => setSupplyNumber(e.target.value)}
            placeholder="SUP-003"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Продукты</h3>
            <button onClick={addItem} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">+ Добавить продукт</button>
          </div>

          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-3 p-3 bg-gray-50 rounded-lg items-end">
              <div className="col-span-5">
                <label className="block text-xs text-gray-500 mb-1">Продукт</label>
                <select
                  value={item.productId}
                  onChange={(e) => updateItem(idx, 'productId', parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="col-span-3">
                <label className="block text-xs text-gray-500 mb-1">Количество</label>
                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div className="col-span-3">
                <label className="block text-xs text-gray-500 mb-1">Срок (дней)</label>
                <input
                  type="number"
                  value={item.shelfLifeDays}
                  onChange={(e) => updateItem(idx, 'shelfLifeDays', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div className="col-span-1">
                <button onClick={() => removeItem(idx)} className="w-full py-2 text-red-600 hover:bg-red-50 rounded-lg">✕</button>
              </div>
            </div>
          ))}

          {items.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">Нажмите "+ Добавить продукт"</p>}
        </div>

        <button
          onClick={submit}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-lg transition-colors"
        >
          Зарегистрировать поставку
        </button>
      </div>

      {/* ИСТОРИЯ ПОСТАВОК */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-5 h-5 text-gray-600" />
          <h3 className="font-semibold text-gray-900">История поставок ({history.length})</h3>
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-gray-400 py-4 text-center">Поставок ещё не было</p>
        ) : (
          <div className="space-y-4">
            {history.map((supply: any) => {
              const remainingUnits = supply.batches.reduce((acc: number, b: any) => acc + (b.status === 'ACTIVE' ? b.quantity : 0), 0);
              return (
                <div key={supply.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className="font-semibold text-gray-900">{supply.supplyNumber}</span>
                      <span className="text-sm text-gray-500 ml-2">
                        {new Date(supply.date).toLocaleDateString('ru-RU')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-500">{supply.batches.length} партий</span>
                      <button
                        onClick={() => deleteSupply(supply.id, supply.supplyNumber, remainingUnits)}
                        className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded"
                        title="Удалить поставку"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    {supply.batches.map((batch: any) => (
                      <div key={batch.id} className="flex items-center justify-between py-1 px-2 bg-gray-50 rounded text-sm">
                        <span className="font-medium text-gray-700">{batch.productName}</span>
                        <div className="flex items-center gap-4">
                          <span className="text-gray-600">{batch.quantity} шт.</span>
                          <span className="text-gray-500 text-xs">
                            до {new Date(batch.expirationDate).toLocaleDateString('ru-RU')}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(batch.status)}`}>
                            {batch.status === 'ACTIVE' ? 'Активна' : batch.status === 'EXPIRED' ? 'Просрочена' : 'Пустая'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ===== ВКЛАДКА: НАСТРОЙКИ (с удалением) =====
function SettingsTab() {
  const [products, setProducts] = useState<any[]>([]);
  const [dishes, setDishes] = useState<any[]>([]);
  const [newProduct, setNewProduct] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [dishName, setDishName] = useState('');
  const [dishIngredients, setDishIngredients] = useState<{ productId: number; requiredQuantity: number }[]>([]);

  const reload = () => {
    api.getProducts().then(setProducts).catch(console.error);
    api.getDishes().then(setDishes).catch(console.error);
  };

  useEffect(() => { reload(); }, []);

  const createProduct = async () => {
    if (!newProduct.trim()) return;
    try {
      await api.createProduct(newProduct.trim());
      setMessage({ type: 'success', text: `Продукт "${newProduct}" создан` });
      setNewProduct('');
      reload();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  const deleteProduct = async (id: number, name: string) => {
    if (!confirm(`Удалить продукт "${name}"?`)) return;
    try {
      await api.deleteProduct(id);
      setMessage({ type: 'success', text: `Продукт "${name}" удалён` });
      reload();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  const addIngredientRow = () => {
    if (products.length === 0) return setMessage({ type: 'error', text: 'Сначала добавьте продукты' });
    setDishIngredients([...dishIngredients, { productId: products[0].id, requiredQuantity: 1 }]);
  };

  const updateIngredient = (idx: number, field: string, value: any) => {
    const next = [...dishIngredients];
    (next[idx] as any)[field] = value;
    setDishIngredients(next);
  };

  const removeIngredient = (idx: number) =>
    setDishIngredients(dishIngredients.filter((_, i) => i !== idx));

  const createDish = async () => {
    if (!dishName.trim()) return setMessage({ type: 'error', text: 'Укажите название блюда' });
    if (dishIngredients.length === 0) return setMessage({ type: 'error', text: 'Добавьте хотя бы один ингредиент' });
    try {
      await api.createDish({ name: dishName.trim(), ingredients: dishIngredients });
      setMessage({ type: 'success', text: `Блюдо "${dishName}" создано` });
      setDishName('');
      setDishIngredients([]);
      reload();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  const deleteDish = async (id: number, name: string) => {
    if (!confirm(`Удалить блюдо "${name}"?`)) return;
    try {
      await api.deleteDish(id);
      setMessage({ type: 'success', text: `Блюдо "${name}" удалено` });
      reload();
    } catch (e: any) {
      setMessage({ type: 'error', text: e.message });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Настройки</h2>
        <p className="text-sm text-gray-500 mt-1">Управление справочниками продуктов и блюд</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      {/* Продукты */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-3">Продукты ({products.length})</h3>
        <div className="flex gap-2 mb-4">
          <input
            value={newProduct}
            onChange={(e) => setNewProduct(e.target.value)}
            placeholder="Название продукта"
            onKeyDown={(e) => e.key === 'Enter' && createProduct()}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          />
          <button onClick={createProduct} className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700">Добавить</button>
        </div>
        <div className="space-y-1">
          {products.map((p: any) => (
            <div key={p.id} className="flex items-center justify-between px-4 py-2 bg-gray-50 rounded-lg">
              <div className="text-sm text-gray-700">
                <span className="font-medium">#{p.id}</span> — {p.name}
              </div>
              <button
                onClick={() => deleteProduct(p.id, p.name)}
                className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded"
                title="Удалить"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {products.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">Нет продуктов. Добавьте первый выше.</p>}
        </div>
      </div>

      {/* Блюда */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-3">Создание блюда</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Название блюда</label>
            <input
              value={dishName}
              onChange={(e) => setDishName(e.target.value)}
              placeholder="Например: Омлет"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Состав</label>
              <button onClick={addIngredientRow} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">+ Ингредиент</button>
            </div>

            {dishIngredients.map((ing, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-3 p-3 bg-gray-50 rounded-lg mb-2 items-end">
                <div className="col-span-8">
                  <label className="block text-xs text-gray-500 mb-1">Продукт</label>
                  <select
                    value={ing.productId}
                    onChange={(e) => updateIngredient(idx, 'productId', parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="col-span-3">
                  <label className="block text-xs text-gray-500 mb-1">Кол-во</label>
                  <input
                    type="number"
                    min={1}
                    value={ing.requiredQuantity}
                    onChange={(e) => updateIngredient(idx, 'requiredQuantity', parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div className="col-span-1">
                  <button onClick={() => removeIngredient(idx)} className="w-full py-2 text-red-600 hover:bg-red-50 rounded-lg">✕</button>
                </div>
              </div>
            ))}

            {dishIngredients.length === 0 && (
              <p className="text-sm text-gray-400 py-2">Нажмите "+ Ингредиент", чтобы добавить состав</p>
            )}
          </div>

          <button
            onClick={createDish}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-lg transition-colors"
          >
            Создать блюдо
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-100">
          <h4 className="text-sm font-semibold text-gray-700 mb-2">Уже созданные блюда ({dishes.length})</h4>
          <div className="space-y-2">
            {dishes.map((d: any) => (
              <div key={d.id} className="flex items-center justify-between px-4 py-3 bg-gray-50 rounded-lg">
                <div>
                  <div className="font-medium text-gray-900">{d.name}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {d.ingredients?.length > 0
                      ? d.ingredients.map((ing: any) => `${ing.productName} ×${ing.requiredQuantity}`).join(', ')
                      : 'Нет ингредиентов'}
                  </div>
                </div>
                <button
                  onClick={() => deleteDish(d.id, d.name)}
                  className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded"
                  title="Удалить"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {dishes.length === 0 && <p className="text-sm text-gray-400">Блюд пока нет.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}