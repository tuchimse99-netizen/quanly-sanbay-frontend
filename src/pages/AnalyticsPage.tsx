import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  analyticsRevenue,
  categorySales,
  customerGrowth,
  orderStatusData,
  products,
} from '../data/mockData'
import { PageHeader } from '../components/common/PageHeader'
import { StatCard } from '../components/dashboard/StatCard'
import { DollarSign, ShoppingCart, TrendingUp, Users } from 'lucide-react'
import { formatCurrency } from '../lib/utils'

export function AnalyticsPage() {
  const topProducts = [...products]
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 6)

  return (
    <>
      <PageHeader
        title="Analytics"
        description="Performance trends and business intelligence."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Revenue"
          value="$74.2K"
          change="+12.8%"
          icon={<DollarSign size={19} />}
        />

        <StatCard
          title="Orders"
          value="1,284"
          change="+8.4%"
          icon={<ShoppingCart size={19} />}
        />

        <StatCard
          title="Customers"
          value="4,892"
          change="+14.2%"
          icon={<Users size={19} />}
        />

        <StatCard
          title="Conversion rate"
          value="4.82%"
          change="+0.7%"
          icon={<TrendingUp size={19} />}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.7fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-semibold">Revenue & Orders</h2>

          <div className="mt-4 h-[300px]">
            <ResponsiveContainer>
              <LineChart data={analyticsRevenue}>
                <CartesianGrid vertical={false} strokeDasharray="4 4" />

                <XAxis dataKey="label" />

                <YAxis
                  yAxisId="revenue"
                  tickFormatter={(v) => `$${v / 1000}k`}
                />

                <YAxis
                  yAxisId="orders"
                  orientation="right"
                />

                <Tooltip
                  formatter={(value, name) => [
                    name === 'revenue'
                      ? formatCurrency(Number(value))
                      : value,
                    name === 'revenue' ? 'Revenue' : 'Orders',
                  ]}
                />

                <Line
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4f7cff"
                  strokeWidth={3}
                  dot={false}
                />

                <Line
                  yAxisId="orders"
                  type="monotone"
                  dataKey="orders"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-semibold">Sales by Category</h2>

          <div className="h-[300px]">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={categorySales}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={65}
                  outerRadius={100}
                  paddingAngle={3}
                >
                  {categorySales.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        ['#4f7cff', '#10b981', '#f59e0b', '#8b5cf6'][
                          index % 4
                        ]
                      }
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {categorySales.map((item) => (
              <div
                key={item.name}
                className="flex justify-between text-slate-500"
              >
                <span>{item.name}</span>

                <b className="text-slate-800 dark:text-slate-200">
                  {item.value}%
                </b>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-semibold">Customer Growth</h2>

          <div className="mt-4 h-[260px]">
            <ResponsiveContainer>
              <BarChart data={customerGrowth}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="4 4"
                />

                <XAxis dataKey="label" />

                <YAxis />

                <Tooltip />

                <Bar
                  dataKey="customers"
                  fill="#4f7cff"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-semibold">Order Status</h2>

          <div className="mt-4 space-y-4">
            {orderStatusData.map((item) => (
              <div key={item.name}>
                <div className="mb-1 flex justify-between text-xs">
                  <span>{item.name}</span>

                  <span className="font-semibold">
                    {item.value}%
                  </span>
                </div>

                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-2 rounded-full bg-brand-500"
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-semibold">Top Products</h2>

        <div className="mt-4 h-[260px]">
          <ResponsiveContainer>
            <BarChart data={topProducts} layout="vertical">
              <CartesianGrid
                horizontal={false}
                strokeDasharray="4 4"
              />

              <XAxis type="number" />

              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 11 }}
              />

              <Tooltip />

              <Bar
                dataKey="sales"
                fill="#4f7cff"
                radius={[0, 5, 5, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  )
}