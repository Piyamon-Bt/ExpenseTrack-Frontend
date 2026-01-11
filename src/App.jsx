import React, { useState, useEffect } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { PlusCircle, Trash2, DollarSign, TrendingUp, Filter } from 'lucide-react';

const API_URL = 'https://expensetrack-backend-bka5.onrender.com';

const COLORS = ['#8B5CF6', '#EC4899', '#06B6D4', '#F59E0B', '#10B981', '#EF4444', '#6366F1', '#F97316'];

export default function ExpenseTracker() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newExpense, setNewExpense] = useState({ amount: '', category_id: '', description: '' });
  const [newCategory, setNewCategory] = useState({ name: '', color: '#8B5CF6' });
  const [activeTab, setActiveTab] = useState('expenses');
  
  // Filter states
  const [chartType, setChartType] = useState('weekly');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  
  // Chart data
  const [chartData, setChartData] = useState([]);
  const [totalExpense, setTotalExpense] = useState(0);

  useEffect(() => {
    fetchExpenses();
    fetchCategories();
    fetchDashboardData();
  }, []);

  useEffect(() => {
    fetchChartData();
  }, [chartType, startDate, endDate]);

  const fetchExpenses = async () => {
    try {
      const res = await fetch(`${API_URL}/expenses`);
      const data = await res.json();
      setExpenses(data);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/categories`);
      const data = await res.json();
      setCategories(data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const res = await fetch(`${API_URL}/dashboard/total`);
      const data = await res.json();
      setTotalExpense(data.total);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    }
  };

  const getWeekDates = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    
    return {
      start: monday.toISOString().split('T')[0],
      end: sunday.toISOString().split('T')[0]
    };
  };

  const getCurrentYear = () => {
    const year = new Date().getFullYear();
    return {
      start: `${year}-01-01`,
      end: `${year}-12-31`
    };
  };

  const fetchChartData = async () => {
    try {
      let url = '';
      const params = [];
      
      if (chartType === 'weekly') {
        const { start, end } = getWeekDates();
        params.push(`start_date=${start}`);
        params.push(`end_date=${end}`);
        url = `${API_URL}/dashboard/chart/daily?${params.join('&')}`;
        
        const res = await fetch(url);
        const data = await res.json();
        
        const completeData = [];
        const startDate = new Date(start);
        for (let i = 0; i < 7; i++) {
          const currentDate = new Date(startDate);
          currentDate.setDate(startDate.getDate() + i);
          const dateStr = currentDate.toISOString().split('T')[0];
          const existing = data.find(d => d.date === dateStr);
          completeData.push({
            date: dateStr,
            total: existing ? existing.total : 0
          });
        }
        setChartData(completeData);
        
      } else if (chartType === 'yearly') {
        const { start, end } = getCurrentYear();
        params.push(`start_date=${start}`);
        params.push(`end_date=${end}`);
        url = `${API_URL}/dashboard/chart/monthly?${params.join('&')}`;
        
        const res = await fetch(url);
        const data = await res.json();
        
        const year = new Date().getFullYear();
        const completeData = [];
        for (let month = 1; month <= 12; month++) {
          const monthStr = `${year}-${String(month).padStart(2, '0')}`;
          const existing = data.find(d => d.month === monthStr);
          completeData.push({
            month: monthStr,
            total: existing ? existing.total : 0
          });
        }
        setChartData(completeData);
        
      } else if (chartType === 'custom') {
        if (!startDate || !endDate) {
          setChartData([]);
          return;
        }
        params.push(`start_date=${startDate}`);
        params.push(`end_date=${endDate}`);
        url = `${API_URL}/dashboard/chart/daily?${params.join('&')}`;
        
        const res = await fetch(url);
        const data = await res.json();
        
        const completeData = [];
        const start = new Date(startDate);
        const end = new Date(endDate);
        const currentDate = new Date(start);
        
        while (currentDate <= end) {
          const dateStr = currentDate.toISOString().split('T')[0];
          const existing = data.find(d => d.date === dateStr);
          completeData.push({
            date: dateStr,
            total: existing ? existing.total : 0
          });
          currentDate.setDate(currentDate.getDate() + 1);
        }
        setChartData(completeData);
      }
    } catch (error) {
      console.error('Error fetching chart data:', error);
    }
  };

  const createExpense = async () => {
    if (!newExpense.amount || !newExpense.category_id) return;
    
    try {
      await fetch(`${API_URL}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newExpense,
          amount: parseFloat(newExpense.amount)
        })
      });
      setNewExpense({ amount: '', category_id: '', description: '' });
      fetchExpenses();
      fetchDashboardData();
      fetchChartData();
    } catch (error) {
      console.error('Error creating expense:', error);
    }
  };

  const deleteExpense = async (id) => {
    try {
      await fetch(`${API_URL}/expenses/${id}`, { method: 'DELETE' });
      fetchExpenses();
      fetchDashboardData();
      fetchChartData();
    } catch (error) {
      console.error('Error deleting expense:', error);
    }
  };

  const createCategory = async () => {
    if (!newCategory.name) return;
    
    try {
      await fetch(`${API_URL}/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCategory)
      });
      setNewCategory({ name: '', color: '#8B5CF6' });
      fetchCategories();
    } catch (error) {
      console.error('Error creating category:', error);
    }
  };

  const getCategoryName = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.name : 'Unknown';
  };

  const getCategoryColor = (categoryId) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? category.color : '#999';
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('th-TH', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatChartLabel = (value) => {
    if (chartType === 'weekly' || chartType === 'custom') {
      const date = new Date(value);
      return date.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
    } else if (chartType === 'yearly') {
      const [year, month] = value.split('-');
      const monthNames = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
      return monthNames[parseInt(month) - 1];
    }
    return value;
  };

  const handleExpenseKeyPress = (e) => {
    if (e.key === 'Enter') {
      createExpense();
    }
  };

  const handleCategoryKeyPress = (e) => {
    if (e.key === 'Enter') {
      createCategory();
    }
  };

  const getChartTitle = () => {
    if (chartType === 'weekly') {
      const { start, end } = getWeekDates();
      const startDate = new Date(start);
      const endDate = new Date(end);
      return `กราฟค่าใช้จ่ายรายอาทิตย์ (${startDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })} - ${endDate.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })})`;
    } else if (chartType === 'yearly') {
      const year = new Date().getFullYear();
      return `กราฟค่าใช้จ่ายรายปี ${year + 543}`;
    } else if (chartType === 'custom') {
      return 'กราฟค่าใช้จ่ายตามช่วงที่เลือก';
    }
    return '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header with Sidebar Navigation */}
        <div className="mb-8">
          <div className="bg-gradient-to-b from-indigo-600 to-purple-700 rounded-3xl p-8 shadow-2xl">
            <div className="flex items-center gap-3 mb-8">
              <DollarSign size={36} className="text-white" />
              <h1 className="text-3xl font-bold text-white">Expense</h1>
            </div>
            
            <nav className="flex flex-wrap gap-3">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: '📊' },
                { id: 'expenses', label: 'รายการค่าใช้จ่าย', icon: '💰' },
                { id: 'categories', label: 'หมวดหมู่', icon: '📁' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-3 rounded-2xl font-medium transition-all flex items-center gap-3 ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white shadow-lg backdrop-blur-sm'
                      : 'text-white/70 hover:bg-white/10'
                  }`}
                >
                  <span className="text-xl">{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Main Content */}
        <div>
          <header className="mb-8">
            <h2 className="text-4xl font-bold text-gray-800">
              {activeTab === 'expenses' ? 'รายการค่าใช้จ่าย' : activeTab === 'dashboard' ? 'Dashboard' : 'หมวดหมู่'}
            </h2>
            <p className="text-gray-500 mt-2">จัดการค่าใช้จ่ายและดูสถิติของคุณ</p>
          </header>

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Total Card */}
            <div className="bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-3xl p-8 text-white shadow-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white/80 text-sm font-medium">ค่าใช้จ่ายทั้งหมด</p>
                  <p className="text-5xl font-bold mt-2">฿{totalExpense.toLocaleString()}</p>
                </div>
                <TrendingUp size={64} className="opacity-20" />
              </div>
            </div>

            {/* Filters */}
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 shadow-xl border border-purple-100">
              <div className="flex items-center gap-2 mb-4">
                <Filter size={20} className="text-purple-600" />
                <h3 className="text-lg font-semibold text-gray-800">ตัวกรอง</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">ประเภทกราฟ</label>
                  <select
                    value={chartType}
                    onChange={(e) => {
                      setChartType(e.target.value);
                      setStartDate('');
                      setEndDate('');
                    }}
                    className="w-full px-4 py-2 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                  >
                    <option value="weekly">รายอาทิตย์ (จันทร์-อาทิตย์)</option>
                    <option value="yearly">รายปี (ปีปัจจุบัน)</option>
                    <option value="custom">ตามช่วงที่เลือก</option>
                  </select>
                </div>

                {chartType === 'custom' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">วันเริ่มต้น</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-4 py-2 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">วันสิ้นสุด</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-4 py-2 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                      />
                    </div>
                  </>
                )}
              </div>

              {chartType === 'custom' && (
                <button
                  onClick={() => {
                    setStartDate('');
                    setEndDate('');
                  }}
                  className="mt-4 px-4 py-2 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200 transition-colors"
                >
                  ล้างตัวกรอง
                </button>
              )}
            </div>

            {/* Charts */}
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 shadow-xl border border-purple-100">
              <h3 className="text-xl font-semibold text-gray-800 mb-6">
                {getChartTitle()}
              </h3>

              {chartData.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  {chartType === 'custom' && (!startDate || !endDate) 
                    ? 'กรุณาเลือกวันเริ่มต้นและวันสิ้นสุด'
                    : 'ไม่มีข้อมูลในช่วงเวลาที่เลือก'
                  }
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E9D5FF" />
                    <XAxis 
                      dataKey={chartType === 'yearly' ? 'month' : 'date'} 
                      tickFormatter={formatChartLabel}
                      stroke="#9333EA"
                    />
                    <YAxis stroke="#9333EA" />
                    <Tooltip 
                      formatter={(value) => `฿${value.toLocaleString()}`}
                      labelFormatter={formatChartLabel}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E9D5FF' }}
                    />
                    <Legend />
                    <Bar dataKey="total" fill="url(#colorGradient)" name="ค่าใช้จ่าย" radius={[8, 8, 0, 0]} />
                    <defs>
                      <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8B5CF6" />
                        <stop offset="100%" stopColor="#EC4899" />
                      </linearGradient>
                    </defs>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}

        {/* Expenses Tab */}
        {activeTab === 'expenses' && (
          <div className="space-y-6">
            {/* Add Expense */}
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 shadow-xl border border-purple-100">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">เพิ่มค่าใช้จ่ายใหม่</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input
                  type="number"
                  step="0.01"
                  placeholder="จำนวนเงิน"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({...newExpense, amount: e.target.value})}
                  onKeyPress={handleExpenseKeyPress}
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <select
                  value={newExpense.category_id}
                  onChange={(e) => setNewExpense({...newExpense, category_id: e.target.value})}
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">เลือกหมวดหมู่</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="รายละเอียด (ไม่บังคับ)"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({...newExpense, description: e.target.value})}
                  onKeyPress={handleExpenseKeyPress}
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <button
                  onClick={createExpense}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center gap-2 font-semibold shadow-lg"
                >
                  <PlusCircle size={20} />
                  เพิ่มรายการ
                </button>
              </div>
            </div>

            {/* Filter */}
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 shadow-xl border border-purple-100">
              <div className="flex items-center gap-2 mb-4">
                <Filter size={20} className="text-purple-600" />
                <h3 className="text-lg font-semibold text-gray-800">กรองตามหมวดหมู่</h3>
              </div>
              <div className="flex gap-4">
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-4 py-2 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="">ทั้งหมด</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                {filterCategory && (
                  <button
                    onClick={() => setFilterCategory('')}
                    className="px-4 py-2 bg-purple-100 text-purple-700 rounded-xl hover:bg-purple-200 transition-colors"
                  >
                    ล้างตัวกรอง
                  </button>
                )}
              </div>
            </div>

            {/* Expenses List */}
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl shadow-xl overflow-hidden border border-purple-100">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">วันที่</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">จำนวนเงิน</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">หมวดหมู่</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">รายละเอียด</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-100">
                    {expenses
                      .filter(expense => !filterCategory || expense.category_id === parseInt(filterCategory))
                      .map(expense => (
                      <tr key={expense.id} className="hover:bg-purple-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {formatDate(expense.created_at)}
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-lg font-semibold text-gray-800">
                            ฿{parseFloat(expense.amount).toLocaleString()}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span 
                            className="px-3 py-1 rounded-full text-sm font-medium text-white"
                            style={{ backgroundColor: getCategoryColor(expense.category_id) }}
                          >
                            {getCategoryName(expense.category_id)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {expense.description || '-'}
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => deleteExpense(expense.id)}
                            className="text-pink-600 hover:text-pink-800 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Categories Tab */}
        {activeTab === 'categories' && (
          <div className="space-y-6">
            {/* Add Category */}
            <div className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 shadow-xl border border-purple-100">
              <h2 className="text-2xl font-semibold text-gray-800 mb-4">เพิ่มหมวดหมู่ใหม่</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="text"
                  placeholder="ชื่อหมวดหมู่"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({...newCategory, name: e.target.value})}
                  onKeyPress={handleCategoryKeyPress}
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
                <input
                  type="color"
                  value={newCategory.color}
                  onChange={(e) => setNewCategory({...newCategory, color: e.target.value})}
                  className="px-4 py-3 border border-purple-200 rounded-xl h-12"
                />
                <button
                  onClick={createCategory}
                  className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl hover:from-purple-700 hover:to-pink-700 transition-all flex items-center justify-center gap-2 font-semibold shadow-lg"
                >
                  <PlusCircle size={20} />
                  เพิ่มหมวดหมู่
                </button>
              </div>
            </div>

            {/* Categories Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {categories.map(category => (
                <div
                  key={category.id}
                  className="bg-white/80 backdrop-blur-lg rounded-3xl p-6 shadow-xl hover:shadow-2xl transition-all border border-purple-100"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full shadow-lg"
                      style={{ backgroundColor: category.color }}
                    />
                    <div>
                      <h3 className="font-semibold text-gray-800 capitalize">{category.name}</h3>
                      <p className="text-sm text-gray-500">{category.color}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}