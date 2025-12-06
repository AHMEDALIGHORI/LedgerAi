import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, 
  UploadCloud, 
  Receipt, 
  PieChart, 
  Settings, 
  CreditCard, 
  Menu, 
  X, 
  Plus, 
  Search, 
  FileText, 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  AlertCircle,
  Download,
  CheckCircle,
  Loader2,
  Trash2,
  Camera
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  LineChart, 
  Line,
  PieChart as RePieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  initializeApp,
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged, 
  signInWithCustomToken,
  getFirestore, 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  onSnapshot, 
  query, 
  serverTimestamp 
} from "./firebase";

// --- Configuration ---
// TODO: Paste your Gemini API Key here to hardcode it for this session
const DEFAULT_GEMINI_API_KEY = "AIzaSyC4wQlBlxEMnPbjLO3vAkXoMtG9-Ms1IRc"; 

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(typeof window.__firebase_config !== 'undefined' ? window.__firebase_config : '{}');
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof window.__app_id !== 'undefined' ? window.__app_id : 'ledger-ai-default';

// --- Constants & Types ---
const CURRENCIES = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.92 },
  PKR: { symbol: '₨', rate: 278.5 },
};

const CATEGORIES = [
  'Rent', 'Utilities', 'Supplies', 'Meals', 'Travel', 'Software', 'Salaries', 'Marketing', 'Legal', 'Uncategorized'
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#8dd1e1', '#a4de6c', '#d0ed57'];

// --- Helper Functions ---
const formatCurrency = (amount, currencyCode) => {
  const currency = CURRENCIES[currencyCode] || CURRENCIES.USD;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
    minimumFractionDigits: 2
  }).format(amount);
};

// --- Gemini AI Service ---
const callGemini = async (apiKey, prompt, imageBase64 = null) => {
  if (!apiKey) throw new Error("API Key required");

  // Using the latest available preview model suitable for multimodal tasks
  const baseUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent";
  
  const payload = {
    contents: [{
      parts: [
        { text: prompt },
        ...(imageBase64 ? [{ inlineData: { mimeType: "image/png", data: imageBase64 } }] : [])
      ]
    }]
  };
  
  try {
    const response = await fetch(`${baseUrl}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

// --- Components ---

// 1. Sidebar
const Sidebar = ({ activeView, setActiveView, isMobileOpen, setIsMobileOpen }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: FileText },
    { id: 'upload', label: 'Upload & Scan', icon: UploadCloud },
    { id: 'reports', label: 'Reports & Tax', icon: PieChart },
    { id: 'pricing', label: 'Subscription', icon: CreditCard },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white transform transition-transform duration-200 ease-in-out
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0 flex flex-col
      `}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">LedgerAI</span>
          </div>
          <button onClick={() => setIsMobileOpen(false)} className="md:hidden text-slate-400">
            <X size={24} />
          </button>
        </div>

        <nav className="flex-1 px-4 space-y-2 py-4">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveView(item.id);
                setIsMobileOpen(false);
              }}
              className={`
                w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors
                ${activeView === item.id 
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'}
              `}
            >
              <item.icon size={20} />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="bg-slate-800 rounded-lg p-4">
            <p className="text-xs text-slate-400 uppercase font-bold mb-2">Current Plan</p>
            <div className="flex justify-between items-center mb-2">
              <span className="font-semibold text-sm">Starter</span>
              <span className="text-emerald-400 text-xs bg-emerald-400/10 px-2 py-1 rounded">Active</span>
            </div>
            <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full w-3/4"></div>
            </div>
            <p className="text-xs text-slate-500 mt-2">75% of limit used</p>
          </div>
        </div>
      </div>
    </>
  );
};

// 2. Dashboard View
const Dashboard = ({ transactions, currency }) => {
  const stats = useMemo(() => {
    const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
    const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
    const netProfit = totalIncome - totalExpense;
    const pendingCount = transactions.filter(t => t.status === 'pending').length;

    return { totalIncome, totalExpense, netProfit, pendingCount };
  }, [transactions]);

  // Chart Data Preparation
  const chartData = useMemo(() => {
    // Group by month (simplified for last 6 months)
    const months = {};
    const today = new Date();
    for(let i=5; i>=0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short' });
      months[key] = { name: key, income: 0, expense: 0 };
    }

    transactions.forEach(t => {
      if(!t.date) return;
      const d = new Date(t.date);
      const key = d.toLocaleString('default', { month: 'short' });
      if(months[key]) {
        if(t.type === 'income') months[key].income += t.amount;
        else months[key].expense += t.amount;
      }
    });
    return Object.values(months);
  }, [transactions]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Net Profit" amount={stats.netProfit} currency={currency} icon={DollarSign} trend="+12.5%" trendUp={true} color="blue" />
        <StatCard title="Total Income" amount={stats.totalIncome} currency={currency} icon={TrendingUp} trend="+8.2%" trendUp={true} color="emerald" />
        <StatCard title="Total Expenses" amount={stats.totalExpense} currency={currency} icon={TrendingDown} trend="-2.1%" trendUp={true} color="rose" />
        <StatCard title="Pending Review" value={stats.pendingCount} icon={AlertCircle} subtext="Transactions need attention" color="amber" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Cash Flow Overview</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${value/1000}k`} />
                <Tooltip 
                  formatter={(value) => formatCurrency(value, currency)}
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
                <Legend />
                <Bar dataKey="income" fill="#10b981" radius={[4, 4, 0, 0]} name="Income" />
                <Bar dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Recent Transactions</h3>
          <div className="space-y-4">
            {transactions.slice(0, 5).map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer">
                <div className="flex items-center space-x-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === 'income' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                    {t.type === 'income' ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 truncate w-32 md:w-40">{t.description}</p>
                    <p className="text-xs text-slate-500">{new Date(t.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-semibold ${t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, currency)}
                  </p>
                  <p className="text-xs text-slate-400">{t.category}</p>
                </div>
              </div>
            ))}
            {transactions.length === 0 && (
              <div className="text-center py-8 text-slate-400">No transactions yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, amount, value, currency, icon: Icon, trend, trendUp, subtext, color }) => {
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    rose: "bg-rose-50 text-rose-600",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
      <div className="flex justify-between items-start mb-4">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">
            {amount !== undefined ? formatCurrency(amount, currency) : value}
          </h3>
        </div>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <Icon size={20} />
        </div>
      </div>
      {(trend || subtext) && (
        <div className="flex items-center text-sm">
          {trend && (
            <span className={`font-medium ${trendUp ? 'text-emerald-600' : 'text-rose-600'} mr-2`}>
              {trend}
            </span>
          )}
          <span className="text-slate-400">{subtext || "vs last month"}</span>
        </div>
      )}
    </div>
  );
};

// 3. Transactions List
const TransactionTable = ({ transactions, onDelete, onUpdate }) => {
  const [filter, setFilter] = useState('');
  
  const filtered = transactions.filter(t => 
    t.description.toLowerCase().includes(filter.toLowerCase()) ||
    t.category.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h3 className="text-lg font-bold text-slate-800">All Transactions</h3>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Search transactions..." 
            className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full md:w-64"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-slate-700 font-medium">
            <tr>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Description</th>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-right">Amount</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">{new Date(t.date).toLocaleDateString()}</td>
                <td className="px-6 py-4 font-medium text-slate-900">{t.description}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 bg-slate-100 rounded text-xs font-medium text-slate-600 border border-slate-200">
                    {t.category}
                  </span>
                </td>
                <td className="px-6 py-4">
                  {t.status === 'verified' ? (
                    <span className="flex items-center text-emerald-600 text-xs font-medium">
                      <CheckCircle size={14} className="mr-1" /> Verified
                    </span>
                  ) : (
                    <span className="flex items-center text-amber-500 text-xs font-medium">
                      <AlertCircle size={14} className="mr-1" /> Review
                    </span>
                  )}
                </td>
                <td className={`px-6 py-4 text-right font-medium ${t.type === 'income' ? 'text-emerald-600' : 'text-slate-900'}`}>
                  {t.type === 'income' ? '+' : '-'}{t.amount.toFixed(2)}
                </td>
                <td className="px-6 py-4 text-right">
                  <button 
                    onClick={() => onDelete(t.id)}
                    className="text-slate-400 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="p-8 text-center text-slate-400">No transactions found</div>
        )}
      </div>
    </div>
  );
};

// 4. Upload & Scan
const UploadView = ({ onUpload, isProcessing, apiKey }) => {
  const [dragActive, setDragActive] = useState(false);
  const [inputType, setInputType] = useState('csv'); // csv or receipt
  const fileInputRef = useRef(null);

  const handleFile = (files) => {
    if (files && files[0]) {
      onUpload(files[0], inputType);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-8 text-white shadow-lg">
        <h2 className="text-2xl font-bold mb-2">Smart Import Center</h2>
        <p className="opacity-90 mb-6">Upload bank statements or scan receipts. Gemini AI will handle the rest.</p>
        
        <div className="flex space-x-4 bg-white/20 p-1 rounded-lg w-fit backdrop-blur-sm">
          <button 
            onClick={() => setInputType('csv')}
            className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${inputType === 'csv' ? 'bg-white text-indigo-600 shadow-sm' : 'text-white hover:bg-white/10'}`}
          >
            Bank CSV
          </button>
          <button 
            onClick={() => setInputType('receipt')}
            className={`px-4 py-2 rounded-md font-medium text-sm transition-all ${inputType === 'receipt' ? 'bg-white text-indigo-600 shadow-sm' : 'text-white hover:bg-white/10'}`}
          >
            Receipt Scan (OCR)
          </button>
        </div>
      </div>

      <div 
        className={`
          border-3 border-dashed rounded-2xl p-12 text-center transition-all duration-200
          ${dragActive ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white hover:border-indigo-300'}
          ${isProcessing ? 'opacity-50 pointer-events-none' : ''}
        `}
        onDragEnter={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
        onDragOver={(e) => { e.preventDefault(); }}
        onDrop={handleDrop}
      >
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600">
            {isProcessing ? (
              <Loader2 className="animate-spin" size={40} />
            ) : inputType === 'csv' ? (
              <FileText size={40} />
            ) : (
              <Camera size={40} />
            )}
          </div>
          
          <div className="space-y-1">
            <p className="text-xl font-semibold text-slate-800">
              {isProcessing ? 'Analyzing with Gemini...' : 'Drag & Drop your file here'}
            </p>
            <p className="text-slate-500">
              {inputType === 'csv' ? 'Supports standard bank CSV formats' : 'Upload PNG or JPG receipt'}
            </p>
          </div>

          {!isProcessing && (
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors shadow-sm"
            >
              Browse Files
            </button>
          )}
          <input 
            ref={fileInputRef}
            type="file" 
            className="hidden" 
            accept={inputType === 'csv' ? ".csv" : "image/*"}
            onChange={(e) => handleFile(e.target.files)}
          />
        </div>
      </div>

      {!apiKey && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start space-x-3">
          <AlertCircle className="text-amber-500 mt-0.5" size={20} />
          <div>
            <h4 className="font-semibold text-amber-800">AI Features Limited</h4>
            <p className="text-amber-700 text-sm mt-1">
              Add your Gemini API key in settings for full OCR and intelligent categorization. Without a key, we use keyword matching.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

// 5. Reports View
const ReportsView = ({ transactions, currency }) => {
  const categoryData = useMemo(() => {
    const expenses = transactions.filter(t => t.type === 'expense');
    const grouped = expenses.reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
      return acc;
    }, {});
    return Object.entries(grouped).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value);
  }, [transactions]);

  const totalIncome = transactions.filter(t => t.type === 'income').reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = transactions.filter(t => t.type === 'expense').reduce((acc, curr) => acc + curr.amount, 0);
  const estimatedTax = (totalIncome - totalExpense) * 0.20; // Flat 20% estimate

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Expense Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                <Legend />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Tax Estimator (Est. 20%)</h3>
          <div className="space-y-4">
            <div className="flex justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-600">Gross Income</span>
              <span className="font-semibold">{formatCurrency(totalIncome, currency)}</span>
            </div>
            <div className="flex justify-between p-3 bg-slate-50 rounded-lg">
              <span className="text-slate-600">Deductible Expenses</span>
              <span className="font-semibold">-{formatCurrency(totalExpense, currency)}</span>
            </div>
            <div className="my-4 border-t border-slate-200"></div>
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-slate-800">Est. Tax Liability</span>
              <span className="text-2xl font-bold text-indigo-600">
                {formatCurrency(Math.max(0, estimatedTax), currency)}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-4">* This is an estimate based on a flat 20% rate. Consult a tax professional.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// 6. Pricing View
const PricingView = ({}) => {
  const plans = [
    { name: 'Starter', price: '9.99', features: ['100 Transactions', 'Basic Reports', 'Email Support'], color: 'slate' },
    { name: 'Small Biz', price: '29.99', features: ['Unlimited Transactions', 'AI Receipt Scanning', 'Tax Exports', 'Priority Support'], color: 'emerald', popular: true },
    { name: 'Accounting Firm', price: '99.00', features: ['Multiple Clients', 'White Labeling', 'API Access', 'Dedicated Manager'], color: 'indigo' },
  ];

  return (
    <div className="max-w-5xl mx-auto text-center space-y-8">
      <div>
        <h2 className="text-3xl font-bold text-slate-900">Simple, Transparent Pricing</h2>
        <p className="text-slate-500 mt-2">Choose the plan that fits your business scale.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <div key={plan.name} className={`relative bg-white rounded-2xl shadow-sm border p-8 flex flex-col ${plan.popular ? 'border-emerald-500 ring-4 ring-emerald-500/10' : 'border-slate-200'}`}>
            {plan.popular && (
              <span className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Most Popular
              </span>
            )}
            <h3 className="text-lg font-semibold text-slate-900">{plan.name}</h3>
            <div className="mt-4 mb-6">
              <span className="text-4xl font-bold text-slate-900">${plan.price}</span>
              <span className="text-slate-500">/mo</span>
            </div>
            <ul className="space-y-3 mb-8 flex-1">
              {plan.features.map((f, i) => (
                <li key={i} className="flex items-center text-sm text-slate-600">
                  <CheckCircle size={16} className={`mr-2 ${plan.color === 'emerald' ? 'text-emerald-500' : 'text-slate-400'}`} />
                  {f}
                </li>
              ))}
            </ul>
            <button className={`w-full py-2.5 rounded-lg font-semibold transition-colors ${plan.popular ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}`}>
              Choose {plan.name}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// 7. Settings View
const SettingsView = ({ apiKey, setApiKey, currency, setCurrency, user }) => {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Gemini AI Configuration</h3>
        <p className="text-sm text-slate-500 mb-4">
          To enable advanced OCR receipt scanning and deep-learning categorization, please provide your Google Gemini API key.
        </p>
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">API Key</label>
          <input 
            type="password" 
            value={apiKey} 
            onChange={(e) => setApiKey(e.target.value)}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="Enter key starting with AIza..."
          />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Preferences</h3>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-2">Base Currency</label>
            <div className="flex space-x-2">
              {Object.keys(CURRENCIES).map(c => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border ${currency === c ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                >
                  {c} ({CURRENCIES[c].symbol})
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <div className="text-center text-xs text-slate-400">
        User ID: {user?.uid || 'Not connected'}
      </div>
    </div>
  );
};

// --- Main Application ---
export default function LedgerAI() {
  const [activeView, setActiveView] = useState('dashboard');
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [user, setUser] = useState(null);
  
  // Initialize apiKey from LocalStorage OR the constant defined above
  const [apiKey, setApiKey] = useState(() => {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem('gemini_api_key') || DEFAULT_GEMINI_API_KEY;
    }
    return DEFAULT_GEMINI_API_KEY;
  });

  const [currency, setCurrency] = useState('USD');
  const [isProcessing, setIsProcessing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Auth & Initialization
  useEffect(() => {
    const init = async () => {
      // 1. Authenticate
      const authPromise = new Promise((resolve) => {
        const unsubscribe = onAuthStateChanged(auth, (u) => {
          if (u) {
            setUser(u);
            resolve(u);
          } else {
             // Fallback auth
            if (typeof window.__initial_auth_token !== 'undefined' && window.__initial_auth_token) {
              signInWithCustomToken(auth, window.__initial_auth_token).then(({user}) => resolve(user));
            } else {
              signInAnonymously(auth).then(({user}) => resolve(user));
            }
          }
        });
        return unsubscribe;
      });

      const currentUser = await authPromise;

      // 2. Load Data from Firestore
      if (currentUser) {
        const q = query(collection(db, 'artifacts', appId, 'users', currentUser.uid, 'transactions'));
        const unsubTx = onSnapshot(q, (snapshot) => {
          const txs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          // Client-side sort by date desc
          txs.sort((a, b) => new Date(b.date) - new Date(a.date));
          setTransactions(txs);
          setLoading(false);
        }, (error) => {
           console.error("Firestore Error:", error);
           setLoading(false);
        });

        // We handle the API key initialization in the useState hook now, 
        // but we still sync changes to localStorage in the useEffect below.
        
        return () => unsubTx();
      }
    };
    init();
  }, []);

  // Persist API Key locally for convenience
  useEffect(() => {
    if(apiKey) {
      localStorage.setItem('gemini_api_key', apiKey);
    }
  }, [apiKey]);

  // File Upload Handlers
  const handleUpload = async (file, type) => {
    setIsProcessing(true);
    try {
      if (type === 'csv') {
        const text = await file.text();
        const rows = text.split('\n').slice(1); // Assume header
        const newTxs = [];
        
        // Process in chunks or individually
        for (const row of rows) {
            if (!row.trim()) continue;
            // Simple CSV parse assuming Date, Description, Amount
            const cols = row.split(',');
            if (cols.length < 3) continue;

            const description = cols[1].replace(/"/g, '');
            const amount = parseFloat(cols[2]);
            const dateStr = cols[0];
            
            // AI or Rule-based Categorization
            let category = 'Uncategorized';
            if (apiKey) {
               try {
                 const prompt = `Categorize this bank transaction into one of these: ${CATEGORIES.join(', ')}. Return ONLY the category name. Description: "${description}", Amount: ${amount}.`;
                 const result = await callGemini(apiKey, prompt);
                 if (CATEGORIES.includes(result.trim())) category = result.trim();
               } catch (e) { console.warn("AI Cat failed", e); }
            } else {
               // Simple Heuristics
               const descLower = description.toLowerCase();
               if (descLower.includes('rent')) category = 'Rent';
               else if (descLower.includes('uber') || descLower.includes('fuel')) category = 'Travel';
               else if (descLower.includes('food') || descLower.includes('restaurant')) category = 'Meals';
               else if (descLower.includes('slack') || descLower.includes('adobe')) category = 'Software';
            }

            newTxs.push({
              date: new Date(dateStr).toISOString(),
              description,
              amount: Math.abs(amount), // store magnitude
              type: amount > 0 ? 'income' : 'expense',
              category,
              status: apiKey ? 'verified' : 'pending', // Trust AI more than heuristics
              createdAt: serverTimestamp()
            });
        }
        
        // Batch add (one by one for this demo simplicity)
        for (const t of newTxs) {
           await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'), t);
        }

      } else if (type === 'receipt') {
        // Handle Image
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = async () => {
          const base64 = reader.result.split(',')[1];
          
          if (apiKey) {
             const prompt = `Analyze this receipt. Return a JSON object with: { "date": "YYYY-MM-DD", "total": number, "merchant": "string", "category": "string" (choose from: ${CATEGORIES.join(', ')}).`;
             try {
               const raw = await callGemini(apiKey, prompt, base64);
               // Clean markdown json
               const jsonStr = raw.replace(/```json/g, '').replace(/```/g, '');
               const data = JSON.parse(jsonStr);
               
               await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'), {
                 date: new Date(data.date).toISOString(),
                 description: data.merchant,
                 amount: data.total,
                 type: 'expense',
                 category: data.category || 'Supplies',
                 status: 'verified',
                 createdAt: serverTimestamp()
               });

             } catch (e) {
               alert("AI Analysis failed: " + e.message);
             }
          } else {
            // Mock response if no API key
            await new Promise(r => setTimeout(r, 1500));
            await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'), {
              date: new Date().toISOString(),
              description: "Scanned Receipt (Demo)",
              amount: 45.00,
              type: 'expense',
              category: 'Supplies',
              status: 'pending',
              createdAt: serverTimestamp()
            });
            alert("Demo scan complete. Add API key for real OCR.");
          }
        };
      }
      
      setActiveView('transactions');
    } catch (error) {
      console.error(error);
      alert("Error processing file");
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteTransaction = async (id) => {
    if (window.confirm("Delete this transaction?")) {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'transactions', id));
    }
  };

  const addDemoData = async () => {
    if(!user) return;
    const demoData = [
       { date: new Date().toISOString(), description: "Client Payment - Inv #102", amount: 1200, type: 'income', category: 'Marketing', status: 'verified' },
       { date: new Date(Date.now() - 86400000).toISOString(), description: "Office Rent", amount: 800, type: 'expense', category: 'Rent', status: 'verified' },
       { date: new Date(Date.now() - 172800000).toISOString(), description: "Starbucks Coffee", amount: 12.50, type: 'expense', category: 'Meals', status: 'pending' },
       { date: new Date(Date.now() - 259200000).toISOString(), description: "AWS Service", amount: 150, type: 'expense', category: 'Software', status: 'verified' },
    ];
    for (const d of demoData) {
       await addDoc(collection(db, 'artifacts', appId, 'users', user.uid, 'transactions'), d);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-400"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      <Sidebar 
        activeView={activeView} 
        setActiveView={setActiveView} 
        isMobileOpen={isMobileOpen}
        setIsMobileOpen={setIsMobileOpen}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 z-10">
          <div className="flex items-center">
            <button onClick={() => setIsMobileOpen(true)} className="mr-4 md:hidden text-slate-500">
              <Menu />
            </button>
            <h2 className="text-xl font-bold capitalize text-slate-800">{activeView}</h2>
          </div>
          <div className="flex items-center space-x-4">
             {transactions.length === 0 && (
                <button onClick={addDemoData} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                  + Load Demo Data
                </button>
             )}
            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold border border-slate-300">
               {user?.uid?.substring(0,2).toUpperCase() || "U"}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          {activeView === 'dashboard' && <Dashboard transactions={transactions} currency={currency} />}
          {activeView === 'transactions' && <TransactionTable transactions={transactions} onDelete={deleteTransaction} />}
          {activeView === 'upload' && <UploadView onUpload={handleUpload} isProcessing={isProcessing} apiKey={apiKey} />}
          {activeView === 'reports' && <ReportsView transactions={transactions} currency={currency} />}
          {activeView === 'pricing' && <PricingView />}
          {activeView === 'settings' && <SettingsView apiKey={apiKey} setApiKey={setApiKey} currency={currency} setCurrency={setCurrency} user={user} />}
        </main>
      </div>
    </div>
  );
} 
