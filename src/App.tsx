import { useState, useEffect, useCallback } from 'react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { 
  TrendingUp, AlertTriangle, Shield, Zap, 
  BarChart3, PieChart as PieIcon, Activity, 
  Play, Pause, RefreshCw, IndianRupee, DollarSign,
  ArrowRightLeft, Plus, Calculator, Wallet,
  Check, ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// ─── Types ────────────────────────────────────────────
interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  volume: number;
  exchange: 'US' | 'IN';
}

interface PortfolioHolding {
  symbol: string;
  shares: number;
  avgPrice: number;
  investedINR: number;
}

interface HistoricalData {
  date: string;
  price: number;
  volume: number;
}

interface RiskMetric {
  label: string;
  value: string | number;
  change?: number;
  color?: string;
}

// ─── Constants ────────────────────────────────────────
const USD_INR_RATE = 83.45;

const EXCHANGE_COLORS = ['#10b981', '#eab308', '#a855f7', '#3b82f6', '#ec4899', '#f97316'];

// ─── Main Component ───────────────────────────────────
const CRASHTEST = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'portfolio' | 'invest' | 'markets' | 'analysis' | 'stress' | 'predict'>('overview');
  const [selectedStock, setSelectedStock] = useState('AAPL');
  const [isLive, setIsLive] = useState(true);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

  // Invest form state
  const [investAmount, setInvestAmount] = useState<string>('100000');
  const [investStock, setInvestStock] = useState<string>('RELIANCE');
  const [investDropdownOpen, setInvestDropdownOpen] = useState(false);
  const [showInvestSuccess, setShowInvestSuccess] = useState(false);

  // Portfolio add form
  const [addAmountINR, setAddAmountINR] = useState<string>('');
  const [addingSymbol, setAddingSymbol] = useState<string | null>(null);

  const [portfolio, setPortfolio] = useState<PortfolioHolding[]>([
    { symbol: 'AAPL', shares: 45, avgPrice: 185.2, investedINR: 45 * 185.2 * USD_INR_RATE },
    { symbol: 'TSLA', shares: 28, avgPrice: 242.1, investedINR: 28 * 242.1 * USD_INR_RATE },
    { symbol: 'RELIANCE', shares: 120, avgPrice: 1245, investedINR: 120 * 1245 },
    { symbol: 'TCS', shares: 35, avgPrice: 3870, investedINR: 35 * 3870 },
  ]);

  const [stocks, setStocks] = useState<Stock[]>([
    { symbol: 'AAPL', name: 'Apple Inc.', price: 231.65, change: 1.24, volume: 45230000, exchange: 'US' },
    { symbol: 'TSLA', name: 'Tesla, Inc.', price: 348.20, change: -0.87, volume: 89120000, exchange: 'US' },
    { symbol: 'GOOGL', name: 'Alphabet Inc.', price: 165.85, change: 0.65, volume: 23100000, exchange: 'US' },
    { symbol: 'RELIANCE', name: 'Reliance Industries', price: 1248.75, change: 1.45, volume: 12480000, exchange: 'IN' },
    { symbol: 'TCS', name: 'TCS Ltd.', price: 3892.30, change: -0.32, volume: 8750000, exchange: 'IN' },
    { symbol: 'NVDA', name: 'NVIDIA Corporation', price: 141.92, change: 2.34, volume: 289400000, exchange: 'US' },
    { symbol: 'INFY', name: 'Infosys Ltd.', price: 1587.40, change: 0.78, volume: 6320000, exchange: 'IN' },
    { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd.', price: 1642.85, change: -0.45, volume: 9870000, exchange: 'IN' },
  ]);

  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [selectedScenario, setSelectedScenario] = useState('covid');
  const [isPredicting, setIsPredicting] = useState(false);
  const [prediction, setPrediction] = useState<any>(null);

  // ─── Helpers ──────────────────────────────────────
  const isIndianStock = (symbol: string) => {
    const stock = stocks.find(s => s.symbol === symbol);
    return stock?.exchange === 'IN';
  };

  const getPriceInINR = useCallback((symbol: string, price: number) => {
    return isIndianStock(symbol) ? price : price * USD_INR_RATE;
  }, [stocks]);

  const formatCurrency = useCallback((amount: number, forceCurrency?: 'INR' | 'USD') => {
    const cur = forceCurrency || currency;
    if (cur === 'INR') {
      // Indian numbering system
      if (amount >= 10000000) {
        return `₹${(amount / 10000000).toFixed(2)} Cr`;
      } else if (amount >= 100000) {
        return `₹${(amount / 100000).toFixed(2)} L`;
      }
      return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    }
    return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, [currency]);

  const formatPriceWithSymbol = useCallback((price: number, stockSymbol: string) => {
    if (isIndianStock(stockSymbol)) {
      return `₹${price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `$${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }, [stocks]);

  const getHoldingValueINR = useCallback((holding: PortfolioHolding) => {
    const currentStock = stocks.find(s => s.symbol === holding.symbol);
    const currentPrice = currentStock?.price || holding.avgPrice;
    return isIndianStock(holding.symbol)
      ? holding.shares * currentPrice
      : holding.shares * currentPrice * USD_INR_RATE;
  }, [stocks]);

  const getHoldingValueUSD = useCallback((holding: PortfolioHolding) => {
    const currentStock = stocks.find(s => s.symbol === holding.symbol);
    const currentPrice = currentStock?.price || holding.avgPrice;
    return isIndianStock(holding.symbol)
      ? holding.shares * currentPrice / USD_INR_RATE
      : holding.shares * currentPrice;
  }, [stocks]);

  const getPortfolioValueINR = useCallback(() => {
    return portfolio.reduce((sum, h) => sum + getHoldingValueINR(h), 0);
  }, [portfolio, getHoldingValueINR]);

  const getPortfolioValueUSD = useCallback(() => {
    return portfolio.reduce((sum, h) => sum + getHoldingValueUSD(h), 0);
  }, [portfolio, getHoldingValueUSD]);

  const portfolioValueINR = getPortfolioValueINR();
  const portfolioValueUSD = getPortfolioValueUSD();
  const portfolioValue = currency === 'INR' ? portfolioValueINR : portfolioValueUSD;

  const totalInvestedINR = portfolio.reduce((sum, h) => sum + h.investedINR, 0);
  const totalPnLINR = portfolioValueINR - totalInvestedINR;
  const totalPnLPercent = totalInvestedINR > 0 ? (totalPnLINR / totalInvestedINR) * 100 : 0;

  // ─── Effects ──────────────────────────────────────
  // Live price updates
  useEffect(() => {
    if (!isLive) return;
    const interval = setInterval(() => {
      setStocks(prev => prev.map(stock => {
        const volatility = stock.symbol === 'TSLA' || stock.symbol === 'NVDA' ? 1.8 : 0.8;
        const changeDelta = (Math.random() - 0.5) * volatility;
        const newChange = Math.max(-4, Math.min(4, stock.change + changeDelta * 0.2));
        const newPrice = Math.max(10, parseFloat((stock.price * (1 + changeDelta / 100)).toFixed(2)));
        return { ...stock, price: newPrice, change: parseFloat(newChange.toFixed(2)) };
      }));
    }, 2800);
    return () => clearInterval(interval);
  }, [isLive]);

  // Generate historical data for selected stock
  useEffect(() => {
    const stock = stocks.find(s => s.symbol === selectedStock);
    const basePrice = stock?.price || 200;
    const data: HistoricalData[] = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    let price = basePrice * 0.92;
    for (let i = 0; i < 30; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dailyChange = (Math.random() - 0.45) * 2.8;
      price = Math.max(20, price * (1 + dailyChange / 100));
      data.push({
        date: date.toISOString().split('T')[0].slice(5),
        price: parseFloat(price.toFixed(2)),
        volume: Math.floor(Math.random() * 80000000 + 15000000),
      });
    }
    setHistoricalData(data);
  }, [selectedStock]);

  const portfolioChange = 2.8;

  const riskMetrics: RiskMetric[] = [
    { label: 'Sharpe Ratio', value: '1.84', change: 0.12 },
    { label: 'Volatility', value: '18.4%', change: -2.1 },
    { label: 'Max Drawdown', value: '-11.2%', color: 'text-rose-400' },
    { label: 'Beta', value: '1.12' },
  ];

  const crashScenarios = [
    { id: 'covid', name: 'COVID-19 Crash', drop: -34, date: 'Mar 2020', duration: '3 weeks' },
    { id: '2008', name: 'Global Financial Crisis', drop: -51, date: '2008-09', duration: '17 months' },
    { id: 'dotcom', name: 'Dot-com Bubble', drop: -78, date: '2000-02', duration: '2.5 years' },
    { id: 'blackmonday', name: 'Black Monday', drop: -23, date: 'Oct 1987', duration: '1 day' },
  ];

  const currentScenario = crashScenarios.find(s => s.id === selectedScenario)!;

  const models = [
    { name: 'Logistic Regression', acc: 68.4, color: '#22c55e' },
    { name: 'Random Forest', acc: 74.2, color: '#eab308' },
    { name: 'SVM (RBF)', acc: 71.9, color: '#a855f7' },
    { name: 'Decision Tree', acc: 66.8, color: '#3b82f6' },
    { name: 'KNN', acc: 69.3, color: '#ec4899' },
  ];

  const handlePredict = () => {
    setIsPredicting(true);
    setTimeout(() => {
      const direction = Math.random() > 0.45 ? 'UP' : 'DOWN';
      const confidence = Math.floor(Math.random() * 18 + 73);
      const bestModel = models[Math.floor(Math.random() * models.length)];
      setPrediction({
        symbol: selectedStock,
        direction,
        confidence,
        priceTarget: stocks.find(s => s.symbol === selectedStock)?.price || 0,
        bestModel: bestModel.name,
        timestamp: new Date().toLocaleTimeString(),
      });
      setIsPredicting(false);
    }, 1350);
  };

  // ─── Invest with ₹ Amount ────────────────────────
  const calculateShares = (amountINR: number, symbol: string) => {
    const stock = stocks.find(s => s.symbol === symbol);
    if (!stock) return { shares: 0, pricePerShareINR: 0, totalCostINR: 0, leftover: 0 };
    const pricePerShareINR = isIndianStock(symbol) ? stock.price : stock.price * USD_INR_RATE;
    const shares = Math.floor(amountINR / pricePerShareINR);
    const totalCostINR = shares * pricePerShareINR;
    const leftover = amountINR - totalCostINR;
    return { shares, pricePerShareINR, totalCostINR, leftover };
  };

  const handleInvest = () => {
    const amount = parseFloat(investAmount);
    if (!amount || amount <= 0) return;
    const { shares, pricePerShareINR } = calculateShares(amount, investStock);
    if (shares <= 0) return;

    const stock = stocks.find(s => s.symbol === investStock);
    if (!stock) return;

    const existing = portfolio.find(p => p.symbol === investStock);
    if (existing) {
      setPortfolio(portfolio.map(p => {
        if (p.symbol !== investStock) return p;
        const newShares = p.shares + shares;
        const newInvested = p.investedINR + shares * pricePerShareINR;
        const newAvg = isIndianStock(investStock)
          ? newInvested / newShares
          : newInvested / newShares / USD_INR_RATE;
        return { ...p, shares: newShares, avgPrice: parseFloat(newAvg.toFixed(2)), investedINR: newInvested };
      }));
    } else {
      setPortfolio([...portfolio, {
        symbol: investStock,
        shares,
        avgPrice: stock.price,
        investedINR: shares * pricePerShareINR,
      }]);
    }

    setShowInvestSuccess(true);
    setTimeout(() => setShowInvestSuccess(false), 3000);
  };

  const handleAddWithAmount = (symbol: string) => {
    const amount = parseFloat(addAmountINR);
    if (!amount || amount <= 0) return;
    const { shares, pricePerShareINR } = calculateShares(amount, symbol);
    if (shares <= 0) return;

    const stock = stocks.find(s => s.symbol === symbol);
    if (!stock) return;

    const existing = portfolio.find(p => p.symbol === symbol);
    if (existing) {
      setPortfolio(portfolio.map(p => {
        if (p.symbol !== symbol) return p;
        const newShares = p.shares + shares;
        const newInvested = p.investedINR + shares * pricePerShareINR;
        const newAvg = isIndianStock(symbol)
          ? newInvested / newShares
          : newInvested / newShares / USD_INR_RATE;
        return { ...p, shares: newShares, avgPrice: parseFloat(newAvg.toFixed(2)), investedINR: newInvested };
      }));
    } else {
      setPortfolio([...portfolio, {
        symbol,
        shares,
        avgPrice: stock.price,
        investedINR: shares * pricePerShareINR,
      }]);
    }

    setAddAmountINR('');
    setAddingSymbol(null);
  };

  const removeFromPortfolio = (symbol: string) => {
    setPortfolio(portfolio.filter(p => p.symbol !== symbol));
  };

  const getChangeColor = (change: number) => {
    return change >= 0 ? 'text-emerald-400' : 'text-rose-400';
  };

  // Preset amounts
  const presetAmounts = [10000, 25000, 50000, 100000, 250000, 500000];

  // ─── Quick Invest Calculator data ────────────────
  const investCalc = calculateShares(parseFloat(investAmount) || 0, investStock);
  const investStockData = stocks.find(s => s.symbol === investStock);

  // ─── Allocation data for charts ───────────────────
  const allocationData = portfolio.map((h, i) => ({
    name: h.symbol,
    value: getHoldingValueINR(h),
    color: EXCHANGE_COLORS[i % EXCHANGE_COLORS.length],
  }));

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 text-white">
      {/* Sidebar */}
      <div className="w-72 border-r border-zinc-800 bg-zinc-950 flex flex-col">
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center">
              <span className="text-zinc-950 font-bold text-2xl">C</span>
            </div>
            <div>
              <div className="font-semibold tracking-tighter text-3xl">CRASHTEST</div>
              <div className="text-[10px] text-zinc-500 -mt-1">RISK • ANALYTICS • AI</div>
            </div>
          </div>
        </div>

        <div className="px-3 py-6 flex flex-col">
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'invest', label: 'Invest in ₹', icon: IndianRupee },
            { id: 'portfolio', label: 'Portfolio', icon: PieIcon },
            { id: 'markets', label: 'Live Markets', icon: BarChart3 },
            { id: 'analysis', label: 'Historical', icon: TrendingUp },
            { id: 'stress', label: 'Stress Tests', icon: AlertTriangle },
            { id: 'predict', label: 'AI Predictor', icon: Zap },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl mb-1 text-sm transition-all duration-200
                  ${isActive
                    ? tab.id === 'invest'
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow shadow-orange-500/30'
                      : 'bg-white text-zinc-950 shadow shadow-emerald-500/30'
                    : 'hover:bg-zinc-900 text-zinc-400 hover:text-white'}`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.id === 'invest' && !isActive && (
                  <span className="ml-auto text-[9px] bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-full">NEW</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Currency Toggle */}
        <div className="px-6 mb-4">
          <div className="bg-zinc-900 rounded-2xl p-1 flex">
            <button
              onClick={() => setCurrency('INR')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all ${currency === 'INR' ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'}`}
            >
              <IndianRupee className="w-3 h-3" /> INR
            </button>
            <button
              onClick={() => setCurrency('USD')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-medium transition-all ${currency === 'USD' ? 'bg-emerald-500 text-white' : 'text-zinc-400 hover:text-white'}`}
            >
              <DollarSign className="w-3 h-3" /> USD
            </button>
          </div>
          <div className="text-center text-[10px] text-zinc-500 mt-2">1 USD = ₹{USD_INR_RATE}</div>
        </div>

        <div className="mt-auto p-6">
          <div className="bg-zinc-900 rounded-3xl p-5 text-xs">
            <div className="flex justify-between items-center mb-4">
              <div className="text-emerald-400 flex items-center gap-1.5">
                <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                MARKET OPEN
              </div>
              <div className="text-zinc-500">NYSE • NSE</div>
            </div>
            <div className="text-[11px] text-zinc-400 leading-relaxed">
              Data from Yahoo Finance • Updated live
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="h-16 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-lg px-8 flex items-center justify-between z-20">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2 text-sm">
              <div className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 ${isLive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-800 text-zinc-400'}`}>
                <div onClick={() => setIsLive(!isLive)} className="cursor-pointer">
                  {isLive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                </div>
                <span>LIVE DATA</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[1px] text-zinc-500">
              <span className="bg-white/5 px-3 py-1 rounded">NIFTY 50</span>
              <span>22,456</span>
              <span className="text-emerald-400">↑ +0.84%</span>
            </div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[1px] text-zinc-500">
              <span className="bg-white/5 px-3 py-1 rounded">SENSEX</span>
              <span>73,812</span>
              <span className="text-emerald-400">↑ +0.62%</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Portfolio Value in ₹ quick view */}
            <div className="flex items-center gap-2 bg-orange-500/10 border border-orange-500/20 px-4 py-1.5 rounded-2xl">
              <IndianRupee className="w-3.5 h-3.5 text-orange-400" />
              <span className="text-sm font-semibold text-orange-300">{formatCurrency(portfolioValueINR, 'INR')}</span>
            </div>

            <div className="flex items-center gap-2 bg-zinc-900 px-5 py-2 rounded-3xl text-sm">
              <div className="text-emerald-400">•</div>
              <span className="font-mono text-zinc-400">09:41:22</span>
              <span className="text-xs text-zinc-500">IST</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="text-sm font-medium">Alex Rivera</div>
                <div className="text-[10px] text-zinc-500 -mt-0.5">Portfolio Manager</div>
              </div>
              <div className="w-9 h-9 bg-violet-200 text-violet-800 rounded-2xl flex items-center justify-center font-semibold">AR</div>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-9 h-9 flex items-center justify-center hover:bg-zinc-900 rounded-2xl transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto p-8 bg-zinc-950">
          <AnimatePresence mode="wait">

            {/* ═══════════════════════════════════════════
                OVERVIEW TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div>
                  <div className="flex justify-between items-end mb-6">
                    <div>
                      <div className="uppercase text-xs tracking-[2px] text-emerald-500 mb-1">WELCOME BACK</div>
                      <h1 className="text-6xl font-semibold tracking-tighter">Market Overview</h1>
                    </div>
                    <div className="text-right">
                      <div className="text-4xl font-semibold tabular-nums">{formatCurrency(portfolioValue)}</div>
                      <div className="text-sm text-zinc-400 mt-0.5">
                        {currency === 'INR' ? `≈ ${formatCurrency(portfolioValueUSD, 'USD')}` : `≈ ${formatCurrency(portfolioValueINR, 'INR')}`}
                      </div>
                      <div className={`text-sm flex items-center justify-end gap-1 ${portfolioChange > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {portfolioChange > 0 ? '+' : ''}{portfolioChange}% TODAY
                      </div>
                    </div>
                  </div>
                </div>

                {/* Key Indices */}
                <div className="grid grid-cols-4 gap-4">
                  {stocks.slice(0, 4).map((stock, index) => (
                    <motion.div
                      key={index}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => {
                        setSelectedStock(stock.symbol);
                        setActiveTab('analysis');
                      }}
                      className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 cursor-pointer hover:border-emerald-500/30 transition-all"
                    >
                      <div className="flex justify-between">
                        <div>
                          <div className="font-mono text-xl">{stock.symbol}</div>
                          <div className="text-zinc-500 text-sm mt-0.5 flex items-center gap-1">
                            {stock.name.split(' ')[0]}
                            <span className={`text-[9px] px-1.5 py-0.5 rounded ${stock.exchange === 'IN' ? 'bg-orange-500/15 text-orange-400' : 'bg-blue-500/15 text-blue-400'}`}>
                              {stock.exchange === 'IN' ? 'NSE' : 'NASDAQ'}
                            </span>
                          </div>
                        </div>
                        <div className={`text-right font-semibold text-xl ${getChangeColor(stock.change)}`}>
                          {stock.change > 0 ? '↑' : '↓'} {Math.abs(stock.change)}%
                        </div>
                      </div>
                      <div className="mt-8 text-4xl font-semibold tabular-nums tracking-tighter">
                        {formatPriceWithSymbol(stock.price, stock.symbol)}
                      </div>
                      <div className="text-xs text-zinc-500 mt-1">
                        {stock.exchange === 'US' ? `≈ ₹${(stock.price * USD_INR_RATE).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : `≈ $${(stock.price / USD_INR_RATE).toFixed(2)}`}
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="grid grid-cols-12 gap-6">
                  {/* Portfolio Performance */}
                  <div className="col-span-7 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
                    <div className="flex items-center justify-between mb-6">
                      <div className="font-medium flex items-center gap-2">
                        <TrendingUp className="text-emerald-400" /> Portfolio Performance
                      </div>
                      <div className="text-xs px-4 py-1 bg-zinc-800 rounded-full">30 DAY</div>
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                      <LineChart data={historicalData}>
                        <CartesianGrid strokeDasharray="2 2" stroke="#27272a" />
                        <XAxis dataKey="date" stroke="#3f3f46" />
                        <YAxis stroke="#3f3f46" />
                        <Tooltip contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px', color: '#fff' }} />
                        <Line type="natural" dataKey="price" stroke="#10b981" strokeWidth={3} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Risk Snapshot */}
                  <div className="col-span-5 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
                    <div className="font-medium mb-6 flex items-center gap-2">
                      <Shield className="text-amber-400" /> Risk Snapshot
                    </div>
                    <div className="space-y-6">
                      {riskMetrics.map((metric, i) => (
                        <div key={i} className="flex justify-between items-center border-b border-zinc-800 pb-5 last:border-none last:pb-0">
                          <div className="text-zinc-400">{metric.label}</div>
                          <div className={`font-mono text-2xl font-semibold ${metric.color || ''}`}>
                            {metric.value}
                            {metric.change && (
                              <span className="text-xs ml-3 text-emerald-400">
                                {metric.change > 0 ? '↑' : ''}{metric.change}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Holdings */}
                  <div className="col-span-12 bg-zinc-900 border border-zinc-800 rounded-3xl p-7">
                    <div className="flex justify-between mb-6">
                      <div className="font-medium">Your Holdings</div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setActiveTab('invest')}
                          className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1 bg-orange-500/10 px-4 py-1.5 rounded-full"
                        >
                          <IndianRupee className="w-3 h-3" /> INVEST IN ₹
                        </button>
                        <button
                          onClick={() => setActiveTab('portfolio')}
                          className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                        >
                          MANAGE PORTFOLIO →
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-4">
                      {portfolio.map((holding, index) => {
                        const valueINR = getHoldingValueINR(holding);
                        const pnl = ((valueINR) - holding.investedINR) / holding.investedINR * 100;
                        return (
                          <div key={index} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5">
                            <div className="flex justify-between text-sm">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{holding.symbol}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded ${isIndianStock(holding.symbol) ? 'bg-orange-500/15 text-orange-400' : 'bg-blue-500/15 text-blue-400'}`}>
                                  {isIndianStock(holding.symbol) ? 'NSE' : 'US'}
                                </span>
                              </div>
                              <div className={getChangeColor(pnl)}>{pnl > 0 ? '+' : ''}{pnl.toFixed(1)}%</div>
                            </div>
                            <div className="mt-6 text-3xl font-semibold tabular-nums">
                              {formatCurrency(currency === 'INR' ? valueINR : getHoldingValueUSD(holding))}
                            </div>
                            <div className="text-xs text-zinc-500 mt-1">
                              {holding.shares} shares • Invested: ₹{holding.investedINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* P&L Summary */}
                    <div className="mt-6 bg-zinc-950 rounded-2xl p-5 flex items-center justify-between">
                      <div className="flex items-center gap-6">
                        <div>
                          <div className="text-xs text-zinc-500">Total Invested</div>
                          <div className="text-lg font-semibold">{formatCurrency(totalInvestedINR, 'INR')}</div>
                        </div>
                        <div className="w-px h-10 bg-zinc-800"></div>
                        <div>
                          <div className="text-xs text-zinc-500">Current Value</div>
                          <div className="text-lg font-semibold">{formatCurrency(portfolioValueINR, 'INR')}</div>
                        </div>
                        <div className="w-px h-10 bg-zinc-800"></div>
                        <div>
                          <div className="text-xs text-zinc-500">Total P&L</div>
                          <div className={`text-lg font-semibold ${getChangeColor(totalPnLINR)}`}>
                            {totalPnLINR >= 0 ? '+' : ''}{formatCurrency(Math.abs(totalPnLINR), 'INR')}
                            <span className="text-sm ml-2">({totalPnLPercent >= 0 ? '+' : ''}{totalPnLPercent.toFixed(1)}%)</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════
                INVEST IN ₹ TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'invest' && (
              <motion.div
                key="invest"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-5xl mx-auto space-y-8"
              >
                <div className="text-center">
                  <div className="inline-flex items-center gap-2 px-4 py-1 bg-orange-500/10 text-orange-400 rounded-3xl text-xs mb-4">
                    <IndianRupee className="w-4 h-4" /> INVEST IN INDIAN RUPEES
                  </div>
                  <h1 className="text-6xl font-semibold tracking-tighter">Invest in ₹</h1>
                  <p className="text-zinc-400 mt-3 max-w-lg mx-auto">
                    Enter your investment amount in Indian Rupees. We'll calculate shares, convert currencies for US stocks automatically, and add to your portfolio.
                  </p>
                </div>

                <div className="grid grid-cols-12 gap-6">
                  {/* Main Investment Card */}
                  <div className="col-span-7 bg-zinc-900 rounded-3xl p-8 border border-zinc-800">
                    {/* Amount Input */}
                    <div className="mb-8">
                      <label className="text-xs text-zinc-400 uppercase tracking-widest mb-3 block">Investment Amount</label>
                      <div className="relative">
                        <div className="absolute left-5 top-1/2 -translate-y-1/2 flex items-center gap-1 text-orange-400">
                          <IndianRupee className="w-6 h-6" />
                        </div>
                        <input
                          type="text"
                          value={investAmount}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, '');
                            setInvestAmount(val);
                          }}
                          className="w-full bg-zinc-950 border-2 border-zinc-700 focus:border-orange-500 rounded-2xl py-5 pl-14 pr-6 text-3xl font-semibold tabular-nums outline-none transition-colors"
                          placeholder="100000"
                        />
                      </div>

                      {/* USD equivalent */}
                      <div className="flex items-center gap-2 mt-3 text-sm text-zinc-400">
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                        ≈ ${((parseFloat(investAmount) || 0) / USD_INR_RATE).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                      </div>

                      {/* Preset amounts */}
                      <div className="flex flex-wrap gap-2 mt-4">
                        {presetAmounts.map(amt => (
                          <button
                            key={amt}
                            onClick={() => setInvestAmount(amt.toString())}
                            className={`px-4 py-2 rounded-xl text-xs font-medium transition-all ${investAmount === amt.toString() ? 'bg-orange-500 text-white' : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-white'}`}
                          >
                            ₹{amt >= 100000 ? `${amt / 100000}L` : amt.toLocaleString('en-IN')}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Stock Selector */}
                    <div className="mb-8">
                      <label className="text-xs text-zinc-400 uppercase tracking-widest mb-3 block">Select Stock</label>
                      <div className="relative">
                        <button
                          onClick={() => setInvestDropdownOpen(!investDropdownOpen)}
                          className="w-full bg-zinc-950 border-2 border-zinc-700 hover:border-zinc-600 rounded-2xl py-4 px-6 text-left flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold ${investStockData?.exchange === 'IN' ? 'bg-orange-500/20 text-orange-400' : 'bg-blue-500/20 text-blue-400'}`}>
                              {investStock[0]}
                            </div>
                            <div>
                              <div className="font-semibold text-lg">{investStock}</div>
                              <div className="text-xs text-zinc-500">{investStockData?.name}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="font-mono">{formatPriceWithSymbol(investStockData?.price || 0, investStock)}</div>
                              <div className={`text-xs ${getChangeColor(investStockData?.change || 0)}`}>
                                {(investStockData?.change || 0) >= 0 ? '+' : ''}{investStockData?.change}%
                              </div>
                            </div>
                            <ChevronDown className={`w-5 h-5 text-zinc-400 transition-transform ${investDropdownOpen ? 'rotate-180' : ''}`} />
                          </div>
                        </button>

                        <AnimatePresence>
                          {investDropdownOpen && (
                            <motion.div
                              initial={{ opacity: 0, y: -8 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -8 }}
                              className="absolute w-full mt-2 bg-zinc-900 border border-zinc-700 rounded-2xl overflow-hidden z-30 shadow-2xl max-h-64 overflow-y-auto"
                            >
                              {stocks.map((stock) => (
                                <button
                                  key={stock.symbol}
                                  onClick={() => { setInvestStock(stock.symbol); setInvestDropdownOpen(false); }}
                                  className={`w-full px-6 py-3.5 text-left flex items-center justify-between hover:bg-zinc-800 transition-colors ${investStock === stock.symbol ? 'bg-zinc-800' : ''}`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${stock.exchange === 'IN' ? 'bg-orange-500/20 text-orange-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                      {stock.symbol[0]}
                                    </div>
                                    <div>
                                      <div className="font-medium">{stock.symbol}</div>
                                      <div className="text-xs text-zinc-500">{stock.name}</div>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-mono text-sm">{formatPriceWithSymbol(stock.price, stock.symbol)}</div>
                                    <div className="text-[10px] text-zinc-500">{stock.exchange === 'IN' ? 'NSE/BSE' : 'NASDAQ/NYSE'}</div>
                                  </div>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Calculation Breakdown */}
                    <div className="bg-zinc-950 rounded-2xl p-6 mb-6 space-y-4 border border-zinc-800">
                      <div className="text-xs text-zinc-400 uppercase tracking-widest mb-2">Investment Breakdown</div>

                      <div className="flex justify-between items-center">
                        <span className="text-zinc-400">Price per share</span>
                        <span className="font-mono">
                          {formatPriceWithSymbol(investStockData?.price || 0, investStock)}
                          {!isIndianStock(investStock) && <span className="text-zinc-500 text-xs ml-2">(₹{investCalc.pricePerShareINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })})</span>}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-zinc-400">Shares you'll get</span>
                        <span className="font-mono text-2xl font-semibold text-white">{investCalc.shares}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-zinc-400">Amount utilized</span>
                        <span className="font-mono text-emerald-400">₹{investCalc.totalCostINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-zinc-400">Remaining balance</span>
                        <span className="font-mono text-amber-400">₹{investCalc.leftover.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                      </div>

                      {!isIndianStock(investStock) && (
                        <div className="flex justify-between items-center pt-2 border-t border-zinc-800">
                          <span className="text-zinc-400">Exchange Rate</span>
                          <span className="font-mono text-xs">1 USD = ₹{USD_INR_RATE}</span>
                        </div>
                      )}
                    </div>

                    {/* Invest Button */}
                    <button
                      onClick={handleInvest}
                      disabled={investCalc.shares <= 0}
                      className="w-full py-5 text-lg font-semibold bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-white active:scale-[0.985] transition-all rounded-2xl disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-3"
                    >
                      <Wallet className="w-5 h-5" />
                      {investCalc.shares > 0
                        ? `Invest ₹${investCalc.totalCostINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })} → Buy ${investCalc.shares} ${investStock} shares`
                        : 'Enter a valid amount to invest'
                      }
                    </button>

                    {/* Success Toast */}
                    <AnimatePresence>
                      {showInvestSuccess && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          className="mt-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl p-5 flex items-center gap-3"
                        >
                          <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center">
                            <Check className="w-4 h-4 text-white" />
                          </div>
                          <div>
                            <div className="font-medium text-emerald-300">Investment Successful!</div>
                            <div className="text-xs text-zinc-400">{investCalc.shares} shares of {investStock} added to your portfolio</div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Right Side - Quick Stats */}
                  <div className="col-span-5 space-y-6">
                    {/* Quick Amount Cards */}
                    <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800">
                      <div className="text-sm font-medium mb-4 flex items-center gap-2">
                        <Calculator className="w-4 h-4 text-orange-400" /> Quick Buy Calculator
                      </div>
                      <div className="space-y-3">
                        {[5000, 10000, 50000, 100000, 500000].map(amt => {
                          const calc = calculateShares(amt, investStock);
                          return (
                            <button
                              key={amt}
                              onClick={() => setInvestAmount(amt.toString())}
                              className="w-full flex items-center justify-between bg-zinc-950 hover:bg-zinc-800 rounded-xl px-5 py-3.5 transition-colors group"
                            >
                              <div className="flex items-center gap-3">
                                <IndianRupee className="w-4 h-4 text-orange-400" />
                                <span className="font-semibold">₹{amt >= 100000 ? `${(amt / 100000).toFixed(0)}L` : amt.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="text-right">
                                <div className="text-sm font-mono">{calc.shares} shares</div>
                                <div className="text-[10px] text-zinc-500">of {investStock}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Current Portfolio Summary */}
                    <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800">
                      <div className="text-sm font-medium mb-4">Portfolio Summary</div>
                      <div className="space-y-4">
                        <div className="flex justify-between">
                          <span className="text-zinc-400 text-sm">Total Invested</span>
                          <span className="font-mono font-semibold">{formatCurrency(totalInvestedINR, 'INR')}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400 text-sm">Current Value</span>
                          <span className="font-mono font-semibold">{formatCurrency(portfolioValueINR, 'INR')}</span>
                        </div>
                        <div className="h-px bg-zinc-800"></div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400 text-sm">P&L</span>
                          <span className={`font-mono font-semibold ${getChangeColor(totalPnLINR)}`}>
                            {totalPnLINR >= 0 ? '+' : ''}{formatCurrency(Math.abs(totalPnLINR), 'INR')}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-zinc-400 text-sm">P&L %</span>
                          <span className={`font-mono font-semibold ${getChangeColor(totalPnLPercent)}`}>
                            {totalPnLPercent >= 0 ? '+' : ''}{totalPnLPercent.toFixed(2)}%
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Existing Holdings */}
                    <div className="bg-zinc-900 rounded-3xl p-6 border border-zinc-800">
                      <div className="text-sm font-medium mb-4">Your Holdings ({portfolio.length})</div>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {portfolio.map((h, i) => (
                          <div key={i} className="flex items-center justify-between bg-zinc-950 rounded-xl px-4 py-3 text-sm">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold" style={{ backgroundColor: EXCHANGE_COLORS[i % EXCHANGE_COLORS.length] + '22', color: EXCHANGE_COLORS[i % EXCHANGE_COLORS.length] }}>
                                {h.symbol[0]}
                              </div>
                              <span>{h.symbol}</span>
                            </div>
                            <span className="font-mono text-xs text-zinc-400">{h.shares} shares</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════
                PORTFOLIO TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'portfolio' && (
              <motion.div
                key="portfolio"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-5xl mx-auto"
              >
                <div className="flex justify-between items-center mb-8">
                  <h1 className="text-5xl font-semibold tracking-tighter">Portfolio Builder</h1>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setActiveTab('invest')}
                      className="px-6 py-3 bg-gradient-to-r from-orange-500 to-amber-500 rounded-3xl font-medium text-sm flex items-center gap-2"
                    >
                      <IndianRupee className="w-4 h-4" /> Invest in ₹
                    </button>
                    <div className="px-6 py-3 bg-emerald-600 rounded-3xl font-medium flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-white animate-ping"></div>
                      {formatCurrency(portfolioValue)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-6">
                  {/* Allocation */}
                  <div className="col-span-3 bg-zinc-900 rounded-3xl p-8 border border-zinc-800">
                    <div className="flex justify-between mb-8">
                      <div>
                        <div className="text-sm text-zinc-400">ALLOCATION</div>
                        <div className="text-3xl font-semibold mt-3">Portfolio Mix</div>
                      </div>
                      <PieChart width={210} height={210}>
                        <Pie
                          data={allocationData}
                          cx="50%"
                          cy="50%"
                          innerRadius={68}
                          outerRadius={98}
                          dataKey="value"
                        >
                          {allocationData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </div>

                    <div className="space-y-4">
                      {portfolio.map((holding, idx) => {
                        const valueINR = getHoldingValueINR(holding);
                        const perc = Math.round((valueINR / portfolioValueINR) * 100);
                        const pnl = ((valueINR) - holding.investedINR) / holding.investedINR * 100;

                        return (
                          <div key={idx} className="flex items-center justify-between bg-zinc-950 rounded-2xl px-6 py-4">
                            <div className="flex items-center gap-4">
                              <div className="w-8 h-8 rounded-2xl flex items-center justify-center text-xs font-bold" style={{ backgroundColor: EXCHANGE_COLORS[idx % EXCHANGE_COLORS.length] + '22', color: EXCHANGE_COLORS[idx % EXCHANGE_COLORS.length] }}>
                                {holding.symbol[0]}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  {holding.symbol}
                                  <span className={`text-[9px] px-1.5 py-0.5 rounded ${isIndianStock(holding.symbol) ? 'bg-orange-500/15 text-orange-400' : 'bg-blue-500/15 text-blue-400'}`}>
                                    {isIndianStock(holding.symbol) ? 'NSE' : 'US'}
                                  </span>
                                </div>
                                <div className="text-xs text-zinc-500">{holding.shares} shares • Invested: ₹{holding.investedINR.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="font-mono text-lg">{formatCurrency(currency === 'INR' ? valueINR : getHoldingValueUSD(holding))}</div>
                              <div className="flex items-center gap-2 text-xs">
                                <span className="text-zinc-400">{perc}%</span>
                                <span className={getChangeColor(pnl)}>{pnl >= 0 ? '+' : ''}{pnl.toFixed(1)}%</span>
                              </div>
                            </div>

                            <button
                              onClick={() => removeFromPortfolio(holding.symbol)}
                              className="text-xs text-rose-400 hover:bg-zinc-900 px-4 py-2 rounded-xl"
                            >
                              REMOVE
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Add Stocks with ₹ */}
                  <div className="col-span-2 bg-zinc-900 rounded-3xl p-8 border border-zinc-800 flex flex-col">
                    <div className="text-lg font-medium mb-2">Add Positions</div>
                    <div className="text-xs text-zinc-400 mb-5">Enter amount in ₹ to invest</div>

                    <div className="flex-1 space-y-3 overflow-auto">
                      {stocks.filter(s => !portfolio.find(p => p.symbol === s.symbol)).length === 0 && (
                        <div className="text-center text-zinc-500 text-sm py-8">All stocks added to portfolio</div>
                      )}
                      {stocks.filter(s => !portfolio.find(p => p.symbol === s.symbol)).map((stock) => (
                        <div key={stock.symbol} className="bg-zinc-950 rounded-2xl overflow-hidden">
                          <div
                            className="flex justify-between items-center px-5 py-4 hover:bg-zinc-900 cursor-pointer group"
                            onClick={() => setAddingSymbol(addingSymbol === stock.symbol ? null : stock.symbol)}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold ${stock.exchange === 'IN' ? 'bg-orange-500/20 text-orange-400' : 'bg-blue-500/20 text-blue-400'}`}>
                                {stock.symbol[0]}
                              </div>
                              <div>
                                <div className="text-sm">{stock.symbol}</div>
                                <div className="text-[10px] text-zinc-500">{formatPriceWithSymbol(stock.price, stock.symbol)}</div>
                              </div>
                            </div>
                            <div className="text-emerald-400 text-xs font-medium group-hover:underline flex items-center gap-1">
                              <Plus className="w-3 h-3" /> ADD
                            </div>
                          </div>

                          <AnimatePresence>
                            {addingSymbol === stock.symbol && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="px-5 pb-4 space-y-3">
                                  <div className="relative">
                                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-orange-400">
                                      <IndianRupee className="w-4 h-4" />
                                    </div>
                                    <input
                                      type="text"
                                      value={addAmountINR}
                                      onChange={(e) => setAddAmountINR(e.target.value.replace(/[^0-9.]/g, ''))}
                                      placeholder="Enter amount in ₹"
                                      className="w-full bg-zinc-900 border border-zinc-700 focus:border-orange-500 rounded-xl py-3 pl-9 pr-4 text-sm outline-none transition-colors"
                                      autoFocus
                                    />
                                  </div>
                                  {parseFloat(addAmountINR) > 0 && (
                                    <div className="text-xs text-zinc-400">
                                      → {calculateShares(parseFloat(addAmountINR), stock.symbol).shares} shares
                                    </div>
                                  )}
                                  <div className="flex gap-2">
                                    {[5000, 25000, 50000].map(a => (
                                      <button key={a} onClick={() => setAddAmountINR(a.toString())} className="text-[10px] bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg transition-colors">
                                        ₹{a >= 1000 ? `${a / 1000}K` : a}
                                      </button>
                                    ))}
                                  </div>
                                  <button
                                    onClick={() => handleAddWithAmount(stock.symbol)}
                                    disabled={!parseFloat(addAmountINR) || calculateShares(parseFloat(addAmountINR) || 0, stock.symbol).shares <= 0}
                                    className="w-full py-2.5 bg-orange-500 hover:bg-orange-400 text-white text-xs font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                                  >
                                    BUY {calculateShares(parseFloat(addAmountINR) || 0, stock.symbol).shares} SHARES
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>

                    <div className="mt-8 pt-6 border-t border-zinc-800 text-xs text-center text-zinc-500">
                      Enter ₹ amount to calculate shares automatically
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════
                LIVE MARKETS TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'markets' && (
              <motion.div
                key="markets"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between">
                  <h1 className="text-5xl font-semibold tracking-tighter">Live Markets</h1>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="bg-zinc-900 px-5 py-2 rounded-3xl flex items-center gap-2">
                      <div className="text-emerald-400">LIVE</div>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    </div>
                  </div>
                </div>

                <div className="bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-zinc-800 text-xs text-zinc-400">
                        <th className="py-6 px-8 text-left font-normal">STOCK</th>
                        <th className="py-6 px-8 text-left font-normal">COMPANY</th>
                        <th className="py-6 px-8 text-left font-normal">EXCHANGE</th>
                        <th className="py-6 px-8 text-right font-normal">PRICE</th>
                        <th className="py-6 px-8 text-right font-normal">PRICE (₹)</th>
                        <th className="py-6 px-8 text-right font-normal">CHG %</th>
                        <th className="py-6 px-8 text-right font-normal">VOLUME</th>
                        <th className="py-6 px-8 text-center font-normal">ACTION</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800 text-sm">
                      {stocks.map((stock, index) => (
                        <tr key={index} className="hover:bg-zinc-950 transition-colors group">
                          <td className="px-8 py-6 font-mono font-semibold">{stock.symbol}</td>
                          <td className="px-8 py-6 text-zinc-400">{stock.name}</td>
                          <td className="px-8 py-6">
                            <span className={`text-xs px-2.5 py-1 rounded-lg ${stock.exchange === 'IN' ? 'bg-orange-500/15 text-orange-400' : 'bg-blue-500/15 text-blue-400'}`}>
                              {stock.exchange === 'IN' ? 'NSE' : 'NASDAQ'}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-right font-semibold tabular-nums">{formatPriceWithSymbol(stock.price, stock.symbol)}</td>
                          <td className="px-8 py-6 text-right font-mono text-orange-300 tabular-nums">
                            ₹{getPriceInINR(stock.symbol, stock.price).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                          </td>
                          <td className={`px-8 py-6 text-right font-medium ${getChangeColor(stock.change)}`}>
                            {stock.change >= 0 ? '+' : ''}{stock.change}%
                          </td>
                          <td className="px-8 py-6 text-right text-zinc-400 font-mono text-xs">
                            {(stock.volume / 1000000).toFixed(1)}M
                          </td>
                          <td className="px-8 py-6 text-center flex gap-2 justify-center">
                            <button
                              onClick={() => {
                                setSelectedStock(stock.symbol);
                                setActiveTab('analysis');
                              }}
                              className="text-xs border border-zinc-700 group-hover:border-emerald-400 px-4 py-2 rounded-2xl transition-colors"
                            >
                              CHART
                            </button>
                            <button
                              onClick={() => {
                                setInvestStock(stock.symbol);
                                setActiveTab('invest');
                              }}
                              className="text-xs border border-zinc-700 group-hover:border-orange-400 px-4 py-2 rounded-2xl transition-colors text-orange-400"
                            >
                              ₹ BUY
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════
                HISTORICAL ANALYSIS TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'analysis' && (
              <motion.div
                key="analysis"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8 max-w-[1200px]"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-4">
                      <div className="text-6xl font-semibold tracking-tighter">{selectedStock}</div>
                      <div className="text-emerald-400 text-4xl font-light">• LIVE</div>
                      <span className={`text-xs px-2.5 py-1 rounded-lg ${isIndianStock(selectedStock) ? 'bg-orange-500/15 text-orange-400' : 'bg-blue-500/15 text-blue-400'}`}>
                        {isIndianStock(selectedStock) ? 'NSE' : 'NASDAQ'}
                      </span>
                    </div>
                    <div className="text-zinc-400">30-day historical • Daily OHLC</div>
                  </div>
                  <div className="flex gap-2 flex-wrap justify-end">
                    {stocks.map(s => (
                      <button
                        key={s.symbol}
                        onClick={() => setSelectedStock(s.symbol)}
                        className={`px-5 py-2 text-xs rounded-3xl transition-all ${selectedStock === s.symbol ? 'bg-white text-black' : 'bg-zinc-900 hover:bg-zinc-800'}`}
                      >
                        {s.symbol}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-zinc-900 rounded-3xl p-8 border border-zinc-800">
                  <ResponsiveContainer width="100%" height={420}>
                    <LineChart data={historicalData}>
                      <defs>
                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="date" stroke="#52525b" />
                      <YAxis stroke="#52525b" />
                      <Tooltip />
                      <Line type="monotone" dataKey="price" stroke="#10b981" strokeWidth={4} dot={{ fill: '#10b981', r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  <div className="bg-zinc-900 rounded-3xl p-8 border border-zinc-800">
                    <div className="uppercase text-xs mb-4 tracking-widest text-zinc-400">MOVING AVERAGES</div>
                    <div className="space-y-8">
                      <div className="flex items-center justify-between">
                        <div>50-day SMA</div>
                        <div className="font-mono text-xl">228.91</div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div>200-day SMA</div>
                        <div className="font-mono text-xl">198.22</div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-zinc-900 rounded-3xl p-8 border border-zinc-800 text-sm">
                    <div className="uppercase text-xs mb-4 tracking-widest text-zinc-400">KEY STATISTICS</div>
                    <div className="grid grid-cols-1 gap-y-5">
                      <div>52 WEEK HIGH <span className="float-right font-mono">241.80</span></div>
                      <div>52 WEEK LOW <span className="float-right font-mono">164.10</span></div>
                      <div>AVG VOLUME <span className="float-right font-mono">62.4M</span></div>
                      <div>BETA <span className="float-right font-mono">1.31</span></div>
                    </div>
                  </div>

                  {/* Quick Invest from Analysis */}
                  <div className="bg-gradient-to-br from-orange-500/10 to-amber-500/10 rounded-3xl p-8 border border-orange-500/20">
                    <div className="uppercase text-xs mb-4 tracking-widest text-orange-400">QUICK INVEST</div>
                    <div className="text-2xl font-semibold mb-2">{selectedStock}</div>
                    <div className="text-zinc-400 text-sm mb-4">
                      {formatPriceWithSymbol(stocks.find(s => s.symbol === selectedStock)?.price || 0, selectedStock)}
                      <span className="text-zinc-500 ml-2">
                        (₹{getPriceInINR(selectedStock, stocks.find(s => s.symbol === selectedStock)?.price || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })})
                      </span>
                    </div>
                    <button
                      onClick={() => { setInvestStock(selectedStock); setActiveTab('invest'); }}
                      className="w-full py-3 bg-orange-500 hover:bg-orange-400 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      <IndianRupee className="w-4 h-4" /> Invest in ₹
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════
                STRESS TESTS TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'stress' && (
              <motion.div
                key="stress"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div>
                  <h1 className="text-6xl font-semibold tracking-tighter mb-2">Stress Testing</h1>
                  <p className="max-w-md text-zinc-400">Simulate how your portfolio would perform during historical market crashes.</p>
                </div>

                <div className="flex gap-3">
                  {crashScenarios.map((scenario) => (
                    <button
                      key={scenario.id}
                      onClick={() => setSelectedScenario(scenario.id)}
                      className={`px-8 py-4 rounded-3xl transition-all flex-1 text-left border ${selectedScenario === scenario.id ? 'border-white bg-white/5' : 'border-transparent bg-zinc-900'}`}
                    >
                      <div className="font-medium">{scenario.name}</div>
                      <div className="text-rose-400 text-4xl font-light tracking-tighter mt-2">{scenario.drop}%</div>
                      <div className="text-xs text-zinc-500 mt-6">{scenario.date} — {scenario.duration}</div>
                    </button>
                  ))}
                </div>

                <div className="bg-zinc-900 rounded-3xl p-10 border border-rose-900/30">
                  <div className="text-center mb-8">
                    <div className="text-rose-400 text-sm tracking-[3px] mb-2">SIMULATED CRASH IMPACT</div>
                    <div className="text-[92px] font-semibold tabular-nums tracking-[-6px] leading-none text-rose-500">
                      {currentScenario.drop}%
                    </div>
                    <div className="text-xl text-zinc-400 -mt-2">portfolio value loss</div>
                  </div>

                  <div className="h-2.5 bg-zinc-800 rounded-3xl overflow-hidden mb-10">
                    <div
                      className="h-full bg-gradient-to-r from-rose-400 to-orange-500 rounded-r-3xl"
                      style={{ width: Math.abs(currentScenario.drop) + "%" }}
                    ></div>
                  </div>

                  <div className="grid grid-cols-3 gap-6 text-center text-sm">
                    <div>
                      <div className="text-zinc-400">CURRENT VALUE</div>
                      <div className="text-3xl font-semibold mt-3">{formatCurrency(portfolioValue)}</div>
                      <div className="text-xs text-zinc-500 mt-1">
                        {currency === 'INR' ? `≈ ${formatCurrency(portfolioValueUSD, 'USD')}` : `≈ ${formatCurrency(portfolioValueINR, 'INR')}`}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-400">STRESS VALUE</div>
                      <div className="text-3xl font-semibold mt-3 text-rose-400">
                        {formatCurrency(portfolioValue * (1 + currentScenario.drop / 100))}
                      </div>
                      <div className="text-xs text-zinc-500 mt-1">
                        Loss: {formatCurrency(Math.abs(portfolioValue * currentScenario.drop / 100))}
                      </div>
                    </div>
                    <div>
                      <div className="text-zinc-400">RECOVERY DAYS</div>
                      <div className="text-3xl font-semibold mt-3">142</div>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-center text-zinc-500 max-w-xs mx-auto">
                  These are simulated scenarios based on historical market drawdowns. Not financial advice.
                </div>
              </motion.div>
            )}

            {/* ═══════════════════════════════════════════
                AI PREDICTOR TAB
            ═══════════════════════════════════════════ */}
            {activeTab === 'predict' && (
              <motion.div
                key="predict"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="max-w-3xl mx-auto"
              >
                <div className="text-center mb-10">
                  <div className="inline-flex items-center gap-2 px-4 py-1 bg-yellow-500/10 text-yellow-400 rounded-3xl text-xs mb-4">
                    <Zap className="w-4 h-4" /> POWERED BY 5 ML MODELS
                  </div>
                  <h2 className="text-6xl font-semibold tracking-tighter">Next Day Direction Predictor</h2>
                  <p className="text-zinc-400 mt-3 max-w-xs mx-auto">Trained on 5 years of daily price action and technical indicators</p>
                </div>

                <div className="bg-zinc-900 rounded-3xl p-10 border border-zinc-700">
                  <div className="flex gap-3 mb-10 justify-center flex-wrap">
                    {stocks.map(s => (
                      <div
                        key={s.symbol}
                        onClick={() => setSelectedStock(s.symbol)}
                        className={`cursor-pointer border px-5 py-2.5 rounded-3xl transition text-sm ${selectedStock === s.symbol ? 'border-yellow-400 bg-yellow-400/10' : 'border-zinc-700 hover:border-zinc-400'}`}
                      >
                        {s.symbol}
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={handlePredict}
                    disabled={isPredicting}
                    className="w-full py-6 text-xl font-semibold bg-white text-zinc-950 hover:bg-amber-300 active:scale-[0.985] transition-all rounded-3xl disabled:opacity-70 flex items-center justify-center gap-3 mb-10"
                  >
                    {isPredicting ? (
                      <>RUNNING ENSEMBLE MODELS...</>
                    ) : (
                      <>PREDICT TOMORROW'S MOVE FOR {selectedStock}</>
                    )}
                  </button>

                  {prediction && (
                    <div className="bg-black/60 border border-yellow-300/30 rounded-3xl p-8 text-center">
                      <div className="text-xs uppercase tracking-widest text-yellow-400 mb-4">MODEL CONSENSUS</div>
                      <div className={`text-[120px] font-light tracking-[-4px] leading-none ${prediction.direction === 'UP' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {prediction.direction}
                      </div>
                      <div className="text-2xl mt-1 mb-8 font-medium text-zinc-300">with {prediction.confidence}% confidence</div>
                      <div className="inline-block bg-zinc-950 text-xs px-8 py-4 rounded-2xl">
                        Best performing model: <span className="font-semibold text-white">{prediction.bestModel}</span>
                      </div>
                      <div className="text-[10px] mt-10 text-zinc-500">PREDICTION GENERATED AT {prediction.timestamp}</div>
                    </div>
                  )}

                  {!prediction && (
                    <div className="text-center text-xs text-zinc-500 py-6">
                      Click button above to train and run the 5 models on the last 5 years of data for {selectedStock}
                    </div>
                  )}
                </div>

                <div className="mt-12 grid grid-cols-5 gap-4">
                  {models.map((model, index) => (
                    <div key={index} className="bg-zinc-900 rounded-2xl p-4 text-center">
                      <div className="text-xs text-zinc-400 mb-1">{model.name}</div>
                      <div className="text-4xl font-light text-white">{model.acc}</div>
                      <div className="text-[10px] text-zinc-500">ACCURACY</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Bar */}
        <div className="h-11 bg-black/60 border-t border-zinc-800 text-[10px] flex items-center px-8 text-zinc-500 font-mono justify-between">
          <div>YFINANCE • SIMULATED ML • TAILWIND + REACT</div>
          <div className="flex items-center gap-4">
            <span>1 USD = ₹{USD_INR_RATE}</span>
            <span>•</span>
            <span>DEMO • NOT REAL INVESTMENT ADVICE</span>
          </div>
          <div>VERCEL + RENDER READY</div>
        </div>
      </div>
    </div>
  );
};

export default CRASHTEST;
