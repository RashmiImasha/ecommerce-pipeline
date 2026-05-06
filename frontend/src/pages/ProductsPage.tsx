import React, { useState, useEffect, useRef } from 'react';
import { Package } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend} from 'recharts';
import { getTopProducts, getConversionByCategory, getAvailableDates} from '../api';
import DateFilter from '../components/DateFilter';

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b',
  '#ef4444', '#8b5cf6', '#06b6d4'
];

const ProductsPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    getAvailableDates().then((res) => {
      setAvailableDates(res.data.dates.map((d: any) => d.date));
    }).catch(() => {});
  }, []);

  // Fetch data when date changes
  const fetchData = async (date: string) => {
    try {
      setLoading(true);
      const [productsRes, categoriesRes] = await Promise.all([
        getTopProducts(10, date || undefined),
        getConversionByCategory(date || undefined),
      ]);
      setProducts(productsRes.data.products || []);
      setCategories(categoriesRes.data.categories || []);
    } catch (err) {
      console.error('Failed to fetch product data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch on date change
  useEffect(() => {
    fetchData(selectedDate);

    // Auto refresh every 15 seconds
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      fetchData(selectedDate);
    }, 15000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [selectedDate]);

  return (
    <div className="space-y-6">

      {/* Header + Date Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">                      
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package size={22} className="text-yellow-500" /> Products
          </h1>
          <p className="text-gray-500 text-sm mt-1">Product performance and conversion analysis</p>
        </div>
        <DateFilter
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          availableDates={availableDates}
        />
      </div>

      {/* Top Products of the Day */}      
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-gray-800">Top Products of the Day</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Ranked by total views
              {selectedDate
                ? ` — ${selectedDate}`
                : ' — All time'}
            </p>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              Views
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-yellow-500" />
              Cart Adds
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              Purchases
            </span>
          </div>
        </div>

        {loading ? (
          <p className="text-gray-400 text-sm">Loading...</p>
        ) : products.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-6">
            No data available
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b bg-gray-50">
                  <th className="text-left py-3 px-3">Rank</th>
                  <th className="text-left py-3 px-3">Product</th>
                  <th className="text-left py-3 px-3">Category</th>
                  <th className="text-right py-3 px-3">Views</th>
                  <th className="text-right py-3 px-3">Cart Adds</th>
                  <th className="text-right py-3 px-3">Purchases</th>
                  <th className="text-right py-3 px-3"></th>
                </tr>
              </thead>

              <tbody>
                {products.slice(0, 5).map((p: any, i: number) => {
                  const maxViews = Math.max(...products.map((x: any) => x.views || 0));

                  const viewPct = maxViews > 0 ? Math.round((p.views / maxViews) * 100) : 0;
                  const cartPct = maxViews > 0 ? Math.round((p.cart_adds / maxViews) * 100) : 0;
                  const purchasePct = maxViews > 0 ? Math.round((p.purchases / maxViews) * 100) : 0;

                  return (
                    <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-3">
                        <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
                          ${i === 0
                            ? 'bg-yellow-100 text-yellow-700'
                            : i === 1
                            ? 'bg-gray-100 text-gray-600'
                            : i === 2
                            ? 'bg-orange-100 text-orange-600'
                            : 'bg-blue-50 text-blue-500'
                          }`}>
                          {i + 1}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-medium text-gray-800">
                        {p.product_name}
                      </td>

                      <td className="py-3 px-3 text-gray-500">
                        {p.category}
                      </td>

                      <td className="py-3 px-3 text-right text-blue-600 font-medium">
                        {p.views}
                      </td>

                      <td className="py-3 px-3 text-right text-yellow-600">
                        {p.cart_adds}
                      </td>

                      <td className="py-3 px-3 text-right text-green-600 font-medium">
                        {p.purchases}
                      </td>

                      <td className="py-3 px-6 text-right pl-20">
                        <div className="space-y-1.5">
                          {/* Views */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 w-16">Views</span>
                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full">
                              <div
                                className="h-1.5 bg-blue-500 rounded-full"
                                style={{ width: `${viewPct}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400 w-8 text-right">
                              {viewPct}%
                            </span>
                          </div>

                          {/* Cart */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 w-16">Cart Adds</span>
                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full">
                              <div
                                className="h-1.5 bg-yellow-500 rounded-full"
                                style={{ width: `${cartPct}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400 w-8 text-right">
                              {cartPct}%
                            </span>
                          </div>

                          {/* Purchases */}
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-gray-400 w-16">Purchases</span>
                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full">
                              <div
                                className="h-1.5 bg-green-500 rounded-full"
                                style={{ width: `${purchasePct}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-400 w-8 text-right">
                              {purchasePct}%
                            </span>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>          
        )}
      </div>
      
      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {/* Views vs Purchases by product */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Views vs Purchases by Product
            {selectedDate && (
              <span className="text-sm font-normal text-gray-400 ml-2"> - {selectedDate}</span>
            )}
          </h2>

          {loading ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-gray-400 text-sm">Loading chart...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-gray-400 text-sm">
                No data for {selectedDate || 'this period'}
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={products}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="product_id" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Legend
                      layout="vertical"
                      align="right"
                      verticalAlign="top"                      
                />
                <Bar dataKey="views" fill="#3b82f6" name="Views" radius={[4, 4, 0, 0]} />
                <Bar dataKey="purchases" fill="#10b981" name="Purchases" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Conversion by Category */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Conversion Rate by Product Category
            {selectedDate && (
              <span className="text-sm font-normal text-gray-400 ml-2">- {selectedDate}</span>
            )}
          </h2>

          {loading ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-gray-400 text-sm">Loading chart...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="flex items-center justify-center h-48">
              <p className="text-gray-400 text-sm">No data for {selectedDate || 'this period'}</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={categories} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis type="number" tick={{ fontSize: 10 }}
                  tickFormatter={(v) => `${v}%`} />
                <YAxis dataKey="category" type="category"
                  tick={{ fontSize: 11 }} width={90} />
                <Tooltip formatter={(v: any) => `${v}%`} />
                <Bar dataKey="conversion_rate" name="Conversion %" radius={[0, 4, 4, 0]}>
                  {categories.map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="text-base font-semibold text-gray-800 mb-4">
          Product Performance Table
          {selectedDate && (
            <span className="text-sm font-normal text-gray-400 ml-2">
              — {selectedDate}
            </span>
          )}
        </h2>
        {loading ? (
          <p className="text-gray-400 text-sm">Loading...</p>
        ) : products.length === 0 ? (
          <p className="text-gray-400 text-sm text-center py-8">
            No product data for {selectedDate || 'this period'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs border-b bg-gray-50">
                  <th className="text-left py-3 px-3">Product</th>
                  <th className="text-left py-3 px-3">Category</th>
                  <th className="text-right py-3 px-3">Views</th>
                  <th className="text-right py-3 px-3">Cart Adds</th>
                  <th className="text-right py-3 px-3">Purchases</th>
                  <th className="text-right py-3 px-3">Conversion</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p: any, i: number) => (
                  <tr key={i}
                    className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-3 font-medium text-gray-800">
                      {p.product_name}
                    </td>
                    <td className="py-3 px-3 text-gray-500">
                      {p.category}
                    </td>
                    <td className="py-3 px-3 text-right
                                   text-blue-600 font-medium">
                      {p.views}
                    </td>
                    <td className="py-3 px-3 text-right text-yellow-600">
                      {p.cart_adds}
                    </td>
                    <td className="py-3 px-3 text-right
                                   text-green-600 font-medium">
                      {p.purchases}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full
                                        text-xs font-medium
                        ${Number(p.conversion_rate) < 5
                          ? 'bg-red-100 text-red-600'
                          : Number(p.conversion_rate) < 10
                          ? 'bg-yellow-100 text-yellow-600'
                          : 'bg-green-100 text-green-600'
                        }`}>
                        {p.conversion_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;