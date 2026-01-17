
import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  ShoppingCart, 
  Wallet, 
  Users, 
  BadgeDollarSign, 
  PiggyBank, 
  Printer,
  ShieldCheck,
  LogOut,
  Settings,
  Menu,
  FileText,
  UserCheck,
  Cloud,
  CloudOff,
  RefreshCw,
  ChevronRight,
  Bell,
  BellRing,
  X
} from 'lucide-react';
import { AppView, Transaction, MarketCost, Loan, Salary, Savings, FamilyContribution, User, Language, Notification, BrandSettings, DeletionRequest, Attendance } from './types';
import { translations } from './translations';
import Dashboard from './components/Dashboard';
import TransactionManager from './components/TransactionManager';
import MarketManager from './components/MarketManager';
import LoanManager from './components/LoanManager';
import SalaryManager from './components/SalaryManager';
import SavingsManager from './components/SavingsManager';
import AdminPanel from './components/AdminPanel';
import ReportSummary from './components/ReportSummary';
import AttendanceManager from './components/AttendanceManager';
import Login from './components/Login';
import ProfileSettings from './components/ProfileSettings';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('nurtech_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Auth load error", e);
      return null;
    }
  });

  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('nurtech_lang');
    return (saved as Language) || 'bn';
  });

  const [brandSettings, setBrandSettings] = useState<BrandSettings>(() => {
    try {
      const saved = localStorage.getItem('nurtech_brand');
      return saved ? JSON.parse(saved) : {
        companyName: 'NurTech IT Solution',
        companyLogoType: 'ICON',
        themeColor: 'indigo'
      };
    } catch (e) {
      return { companyName: 'NurTech IT Solution', companyLogoType: 'ICON', themeColor: 'indigo' };
    }
  });

  const [currentView, setCurrentView] = useState<AppView>('DASHBOARD');
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState(false);

  const storageKey = (key: string) => `nurtech_${currentUser?.id || 'guest'}_${key}`;
  const t = translations[lang];

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [marketCosts, setMarketCosts] = useState<MarketCost[]>([]);
  const [familyContributions, setFamilyContributions] = useState<FamilyContribution[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loanPersons, setLoanPersons] = useState<string[]>([]);
  const [salaries, setSalaries] = useState<Salary[]>([]);
  const [savings, setSavings] = useState<Savings[]>([]);
  const [deletionRequests, setDeletionRequests] = useState<DeletionRequest[]>([]);
  const [attendanceData, setAttendanceData] = useState<Attendance[]>([]);

  useEffect(() => {
    const goOnline = () => { setIsOnline(true); triggerSync(); };
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const triggerSync = async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsSyncing(false);
  };

  useEffect(() => {
    if (!currentUser) return;
    const load = (key: string, def: any) => {
      try {
        const saved = localStorage.getItem(storageKey(key));
        return saved ? JSON.parse(saved) : def;
      } catch (e) { return def; }
    };
    setTransactions(load('transactions', []));
    setMarketCosts(load('marketCosts', []));
    setFamilyContributions(load('familyContributions', []));
    setLoans(load('loans', []));
    setLoanPersons(load('loanPersons', ['Abdur Rob', 'Md Fazlul', 'Faisal', 'Obayed']));
    setSalaries(load('salaries', []));
    setSavings(load('savings', []));
    setAttendanceData(load('attendance', []));
    
    const savedRequests = localStorage.getItem('nurtech_global_deletion_requests');
    try {
      setDeletionRequests(savedRequests ? JSON.parse(savedRequests) : []);
    } catch (e) { setDeletionRequests([]); }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || currentUser.role === 'VIEWER') return;
    localStorage.setItem(storageKey('transactions'), JSON.stringify(transactions));
    localStorage.setItem(storageKey('marketCosts'), JSON.stringify(marketCosts));
    localStorage.setItem(storageKey('familyContributions'), JSON.stringify(familyContributions));
    localStorage.setItem(storageKey('loans'), JSON.stringify(loans));
    localStorage.setItem(storageKey('loanPersons'), JSON.stringify(loanPersons));
    localStorage.setItem(storageKey('salaries'), JSON.stringify(salaries));
    localStorage.setItem(storageKey('savings'), JSON.stringify(savings));
    localStorage.setItem(storageKey('attendance'), JSON.stringify(attendanceData));
    localStorage.setItem('nurtech_global_deletion_requests', JSON.stringify(deletionRequests));
  }, [transactions, marketCosts, familyContributions, loans, loanPersons, salaries, savings, attendanceData, deletionRequests]);

  const notifications = useMemo((): Notification[] => {
    const list: Notification[] = [];
    if (!currentUser) return list;

    const totalSavings = savings.reduce((acc, curr) => curr.type === 'DEPOSIT' ? acc + curr.amount : acc - curr.amount, 0);
    if (totalSavings < 1000 && totalSavings > 0) {
      list.push({ id: 'sav-low', type: 'SAVINGS', level: 'WARNING', messageBn: translations.bn.low_savings_alert, messageEn: translations.en.low_savings_alert, timestamp: new Date().toISOString() });
    }

    if (currentUser.role === 'ADMIN') {
      deletionRequests.filter(req => req.status === 'PENDING').forEach(req => {
        list.push({
          id: `del-req-${req.id}`,
          type: 'DELETION_APPROVAL',
          level: 'REQUEST',
          messageBn: translations.bn.request_for.replace('{name}', req.personName).replace('{user}', req.requestedBy),
          messageEn: translations.en.request_for.replace('{name}', req.personName).replace('{user}', req.requestedBy),
          timestamp: req.timestamp
        });
      });
    }
    return list;
  }, [savings, deletionRequests, currentUser]);

  if (!currentUser) return <Login onLogin={setCurrentUser} lang={lang} />;

  const canAccess = (view: AppView): boolean => {
    const r = currentUser.role;
    if (r === 'ADMIN') return true;
    if (r === 'BAZAR_VIEWER') return ['DASHBOARD', 'MARKET', 'LOAN', 'REPORTS'].includes(view);
    if (r === 'EMPLOYEE') return ['DASHBOARD', 'SALARY', 'ATTENDANCE'].includes(view);
    return true;
  };

  const navItems = [
    { id: 'DASHBOARD', label: t.dashboard, icon: LayoutDashboard },
    { id: 'SALES_EXPENSE', label: t.sales_expense, icon: Wallet },
    { id: 'MARKET', label: t.market, icon: ShoppingCart },
    { id: 'LOAN', label: t.loan, icon: Users },
    { id: 'SALARY', label: t.salary, icon: BadgeDollarSign },
    { id: 'SAVINGS', label: t.savings, icon: PiggyBank },
    { id: 'REPORTS', label: t.reports, icon: FileText },
    { id: 'ATTENDANCE', label: t.attendance, icon: UserCheck },
    ...(currentUser.role === 'ADMIN' ? [{ id: 'ADMIN_PANEL', label: t.admin, icon: ShieldCheck }] : []),
  ].filter(item => canAccess(item.id as AppView));

  const handleViewChange = (view: AppView) => {
    setCurrentView(view);
    setIsMobileMenuOpen(false);
  };

  const renderView = () => {
    const props = { role: currentUser.role, lang };
    switch (currentView) {
      case 'DASHBOARD': return <Dashboard transactions={transactions} loans={loans} salaries={salaries} savings={savings} marketCosts={marketCosts} lang={lang} onNavigate={handleViewChange} />;
      case 'SALES_EXPENSE': return <TransactionManager transactions={transactions} setTransactions={setTransactions} {...props} />;
      case 'MARKET': return <MarketManager marketCosts={marketCosts} setMarketCosts={setMarketCosts} familyContributions={familyContributions} setFamilyContributions={setFamilyContributions} {...props} />;
      case 'LOAN': return <LoanManager loans={loans} setLoans={setLoans} loanPersons={loanPersons} setLoanPersons={setLoanPersons} deletionRequests={deletionRequests} setDeletionRequests={setDeletionRequests} currentUser={currentUser} {...props} />;
      case 'SALARY': return <SalaryManager salaries={salaries} setSalaries={setSalaries} {...props} />;
      case 'SAVINGS': return <SavingsManager savings={savings} setSavings={setSavings} {...props} />;
      case 'REPORTS': return <ReportSummary transactions={transactions} marketCosts={marketCosts} savings={savings} lang={lang} />;
      case 'ATTENDANCE': return <AttendanceManager attendanceData={attendanceData} setAttendanceData={setAttendanceData} currentUser={currentUser} lang={lang} />;
      case 'ADMIN_PANEL': return <AdminPanel lang={lang} />;
      case 'PROFILE': return <ProfileSettings currentUser={currentUser} lang={lang} setLang={setLang} onUpdate={setCurrentUser} brandSettings={brandSettings} setBrandSettings={setBrandSettings} />;
      default: return <Dashboard transactions={transactions} loans={loans} salaries={salaries} savings={savings} marketCosts={marketCosts} lang={lang} onNavigate={handleViewChange} />;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-screen overflow-hidden bg-slate-50 font-['Noto_Sans_Bengali']">
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex w-72 flex-col bg-white border-r border-slate-200 py-8 px-6 no-print">
        <div className="flex items-center gap-3 mb-10 cursor-pointer" onClick={() => handleViewChange('DASHBOARD')}>
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black">N</div>
          <span className="font-black text-slate-800">{brandSettings.companyName}</span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
          {navItems.map((item) => (
            <button key={item.id} onClick={() => handleViewChange(item.id as AppView)} className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl transition-all ${currentView === item.id ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
              <item.icon size={20} />
              <span className="font-bold text-sm">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between shrink-0 no-print">
          <div className="flex items-center gap-4">
             <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden p-2 text-slate-500">
                <Menu size={24} />
             </button>
             <span className="font-black text-slate-800 text-sm md:text-base">{brandSettings.companyName}</span>
          </div>
          <div className="flex items-center gap-4">
            {isOnline ? <Cloud size={18} className="text-emerald-500" /> : <CloudOff size={18} className="text-rose-500" />}
            <button onClick={() => setShowNotifications(!showNotifications)} className="relative p-2 text-slate-400">
               {notifications.length > 0 ? <BellRing size={20} className="text-amber-500" /> : <Bell size={20} />}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 no-scrollbar pb-24 lg:pb-8">
           <div className="max-w-7xl mx-auto">{renderView()}</div>
        </main>

        {/* Mobile Tab Bar */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 h-16 flex justify-around items-center px-2 z-50 no-print">
          {[
            { id: 'DASHBOARD', icon: LayoutDashboard, label: t.dashboard },
            { id: 'SALES_EXPENSE', icon: Wallet, label: t.sales_expense },
            { id: 'MARKET', icon: ShoppingCart, label: t.market },
            { id: 'LOAN', icon: Users, label: t.loan },
            { id: 'ATTENDANCE', icon: UserCheck, label: t.attendance },
          ].map((item) => (
            <button key={item.id} onClick={() => handleViewChange(item.id as AppView)} className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${currentView === item.id ? 'text-indigo-600' : 'text-slate-400'}`}>
              <item.icon size={20} />
              <span className="text-[9px] font-black uppercase">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden no-print">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
          <div className="absolute top-0 left-0 bottom-0 w-64 bg-white shadow-2xl flex flex-col p-6 animate-in slide-in-from-left">
             <div className="flex items-center justify-between mb-8">
                <span className="font-black text-slate-800">MENU</span>
                <button onClick={() => setIsMobileMenuOpen(false)}><X size={20}/></button>
             </div>
             <nav className="flex-1 space-y-1">
                {navItems.map((item) => (
                  <button key={item.id} onClick={() => handleViewChange(item.id as AppView)} className={`w-full flex items-center gap-4 px-4 py-4 rounded-xl ${currentView === item.id ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-500'}`}>
                    <item.icon size={18} />
                    <span className="text-sm">{item.label}</span>
                  </button>
                ))}
                <button onClick={() => handleViewChange('PROFILE')} className="w-full flex items-center gap-4 px-4 py-4 rounded-xl text-slate-500">
                  <Settings size={18} />
                  <span className="text-sm">{t.settings}</span>
                </button>
                <button onClick={() => { localStorage.removeItem('nurtech_auth_user'); setCurrentUser(null); }} className="w-full flex items-center gap-4 px-4 py-4 rounded-xl text-rose-500">
                  <LogOut size={18} />
                  <span className="text-sm">{t.logout}</span>
                </button>
             </nav>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
